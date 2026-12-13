#!/usr/bin/env node
/**
 * Imports a public Google Photos album into the birding gallery.
 *
 * Usage: npm run import:birds [-- --force]
 *
 * For each photo this script:
 * - reads the species note and capture time from the public album metadata
 * - downloads the original to read GPS coordinates from EXIF
 * - reverse geocodes the coordinates into a short place name
 * - writes 400/800/1600px WebP variants and src/lib/data/birds.json
 * - removes visually duplicate photos (perceptual dHash, distance <= 8)
 *
 * Existing variants and metadata are reused unless --force is passed. Only
 * uncached coordinates are sent to Nominatim, at most once per second.
 */
import { access, mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import dns from 'node:dns';
import path from 'node:path';
import exifr from 'exifr';
import sharp from 'sharp';

dns.setDefaultResultOrder('ipv4first');

const ALBUM_URL = 'https://photos.app.goo.gl/5oHwkzrsSBLZwG3W6';
const OUT_DIR = 'static/birds';
const DATA_FILE = 'src/lib/data/birds.json';
const WIDTHS = [400, 800, 1600];
const DOWNLOAD_SUFFIX = '=d';
const FETCH_CONCURRENCY = 3;
const DEDUPE_DISTANCE = 8;
const NOMINATIM_INTERVAL = 1100;
const force = process.argv.includes('--force');

let lastGeocode = 0;

async function exists(file) {
	try {
		await access(file);
		return true;
	} catch {
		return false;
	}
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchText(url, tries = 5) {
	let lastError;
	for (let attempt = 0; attempt < tries; attempt++) {
		try {
			const response = await fetch(url, {
				headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) birding-gallery-import' },
				signal: AbortSignal.timeout(30_000),
				redirect: 'follow'
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return await response.text();
		} catch (error) {
			lastError = error;
			await sleep(1_000 * (attempt + 1));
		}
	}
	throw lastError;
}

async function fetchBuffer(url, tries = 5) {
	let lastError;
	for (let attempt = 0; attempt < tries; attempt++) {
		try {
			const response = await fetch(url, {
				headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) birding-gallery-import' },
				signal: AbortSignal.timeout(120_000),
				redirect: 'follow'
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			return Buffer.from(await response.arrayBuffer());
		} catch (error) {
			lastError = error;
			await sleep(1_000 * (attempt + 1));
		}
	}
	throw lastError;
}

/** Pull an AF_initDataCallback JSON payload out of a Google Photos page. */
function extractData(html, key) {
	const marker = `key: '${key}'`;
	const keyIndex = html.indexOf(marker);
	if (keyIndex === -1) throw new Error(`missing ${key} in Google Photos response`);
	const dataIndex = html.indexOf('data:', keyIndex);
	let end = html.indexOf(', sideChannel:', dataIndex);
	if (end === -1) end = html.indexOf(',errorHasStatus', dataIndex);
	if (end === -1) throw new Error(`unterminated ${key} payload`);
	return JSON.parse(html.slice(dataIndex + 5, end));
}

async function readAlbum() {
	const html = await fetchText(ALBUM_URL);
	const redirect = html.match(/https:\/\/photos\.google\.com\/share\/[^"'\\]+/);
	if (!redirect) throw new Error('could not find the shared album URL');
	const shareBase = redirect[0].split('?')[0];
	const keyMatch = redirect[0].match(/[?&]key=([^&"']+)/);
	const data = extractData(html, 'ds:1');
	const photos = data[1].map((item) => ({ id: item[0], timestamp: item[2] }));
	const albumInfo = data[3];
	const title = albumInfo?.[1] ?? 'birds';
	const expected = albumInfo?.[21] ?? photos.length;
	if (photos.length !== expected) {
		console.warn(`album reports ${expected} photos but only ${photos.length} were listed`);
	}
	return { shareBase, key: keyMatch?.[1] ?? '', title, photos };
}

async function readPhoto(album, photo) {
	const html = await fetchText(`${album.shareBase}/photo/${photo.id}?key=${album.key}`);
	const data = extractData(html, 'ds:1');
	const item = data[0];
	const info = data[4] ?? {};
	return {
		id: photo.id,
		timestamp: item?.[2] ?? photo.timestamp,
		timezoneOffset: item?.[4] ?? 0,
		originalUrl: data[1],
		species: String(info['11'] ?? '').trim()
	};
}

async function mapLimit(items, limit, worker) {
	const results = new Array(items.length);
	let next = 0;
	async function run() {
		while (next < items.length) {
			const index = next++;
			results[index] = await worker(items[index], index);
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
	return results;
}

function baseName(index) {
	return `bird-${String(index + 1).padStart(3, '0')}`;
}

function photoDate(timestamp, offset = 0) {
	const local = new Date(timestamp + offset);
	return {
		takenAt: local.toISOString(),
		date: local.toISOString().slice(0, 10),
		time: local.toISOString().slice(11, 16)
	};
}

function srcsetFor(name, sizes) {
	return sizes
		.map((size, i) => ({ url: `/birds/${name}-${WIDTHS[i]}.webp`, width: size.width }))
		.filter((entry, i, all) => !all.slice(i + 1).some((later) => later.width === entry.width))
		.map((entry) => `${entry.url} ${entry.width}w`)
		.join(', ');
}

async function dHash(file) {
	const { data } = await sharp(file)
		.resize(9, 8, { fit: 'fill' })
		.grayscale()
		.raw()
		.toBuffer({ resolveWithObject: true });
	let hash = 0n;
	for (let y = 0; y < 8; y++) {
		for (let x = 0; x < 8; x++) {
			hash = (hash << 1n) | (data[y * 9 + x] > data[y * 9 + x + 1] ? 1n : 0n);
		}
	}
	return hash.toString(16).padStart(16, '0');
}

function hamming(a, b) {
	let value = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
	let distance = 0;
	while (value) {
		distance += Number(value & 1n);
		value >>= 1n;
	}
	return distance;
}

function placeLabel(result, lat, lon) {
	const fallback = `${Math.abs(lat).toFixed(3)}°${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(3)}°${lon < 0 ? 'W' : 'E'}`;
	const address = result?.address ?? {};
	const city =
		address.city ||
		address.town ||
		address.village ||
		address.hamlet ||
		address.suburb ||
		address.municipality;
	const county = address.county;
	const region = address.state || address.region;
	const country = String(address.country ?? '')
		.replace(' / Aotearoa', '')
		.replace('United States of America', 'United States');
	const code = String(address.country_code ?? '').toLowerCase();

	if (code === 'us') {
		return [city || county, region].filter(Boolean).join(', ') || country || fallback;
	}
	if (city) return [city, country].filter(Boolean).join(', ');
	if (county) return [county, country].filter(Boolean).join(', ');
	if (region) return [region, country].filter(Boolean).join(', ');
	return result?.display_name?.split(',').slice(0, 2).join(', ') || fallback;
}

async function reverseGeocode(lat, lon, cache) {
	const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
	if (cache.has(key)) return cache.get(key);

	const wait = NOMINATIM_INTERVAL - (Date.now() - lastGeocode);
	if (wait > 0) await sleep(wait);
	lastGeocode = Date.now();

	const fallback = placeLabel(null, lat, lon);
	for (let attempt = 0; attempt < 4; attempt++) {
		try {
			const response = await fetch(
				`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&lat=${lat}&lon=${lon}`,
				{
					headers: {
						'user-agent': 'rbritton.dev birding gallery (https://rbritton.dev)',
						'accept-language': 'en'
					},
					signal: AbortSignal.timeout(30_000)
				}
			);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const label = placeLabel(await response.json(), lat, lon);
			cache.set(key, label);
			return label;
		} catch (error) {
			if (attempt === 3) console.warn(`could not geocode ${key}: ${error.message}`);
			else await sleep(2_000 * (attempt + 1));
		}
	}
	// Do not cache failures; the next import gets another chance.
	return fallback;
}

function readPrevious(data) {
	return new Map((data?.photos ?? []).map((photo) => [photo.id, photo]));
}

async function render(photo, index, previous, geocodeCache) {
	const name = baseName(index);
	const outputs = WIDTHS.map((width) => path.join(OUT_DIR, `${name}-${width}.webp`));
	const complete =
		!force &&
		(await Promise.all(outputs.map(exists))).every(Boolean) &&
		previous?.takenAt &&
		previous?.location !== undefined &&
		previous?.latitude !== undefined;

	if (complete) {
		const sizes = await Promise.all(outputs.map((file) => sharp(file).metadata()));
		const full = sizes[sizes.length - 1];
		let location = previous.location;
		if (typeof previous.latitude === 'number' && location.includes('°')) {
			location = await reverseGeocode(previous.latitude, previous.longitude, geocodeCache);
		}
		return {
			id: photo.id,
			src: `/birds/${name}-1600.webp`,
			srcset: srcsetFor(name, sizes),
			width: full.width,
			height: full.height,
			species: photo.species || previous.species || '',
			location,
			latitude: previous.latitude,
			longitude: previous.longitude,
			takenAt: previous.takenAt,
			date: previous.date,
			time: previous.time,
			timestamp: photo.timestamp,
			hash: await dHash(outputs[0])
		};
	}

	const buffer = await fetchBuffer(photo.originalUrl.split('=')[0] + DOWNLOAD_SUFFIX);
	let gps = null;
	try {
		gps = await exifr.gps(buffer);
	} catch {
		/* not every photo has GPS metadata */
	}
	const location = gps ? await reverseGeocode(gps.latitude, gps.longitude, geocodeCache) : '';
	const { takenAt, date, time } = photoDate(photo.timestamp, photo.timezoneOffset);

	const base = sharp(buffer).rotate();
	const meta = await base.metadata();
	const ratio = meta.width && meta.height ? meta.height / meta.width : 0.75;

	const sizes = [];
	for (const width of WIDTHS) {
		const height = Math.round(width * ratio);
		const result = await base
			.clone()
			.resize({ width, height, fit: 'inside', withoutEnlargement: true })
			.webp({ quality: width <= 400 ? 72 : width <= 800 ? 78 : 82 })
			.toBuffer({ resolveWithObject: true });
		await writeFile(path.join(OUT_DIR, `${name}-${width}.webp`), result.data);
		sizes.push(result.info);
	}

	const fullInfo = sizes[sizes.length - 1];
	console.log(
		`  ${name} ${fullInfo.width}x${fullInfo.height} ${photo.species || '(no note)'}${location ? ` — ${location}` : ''}`
	);

	return {
		id: photo.id,
		src: `/birds/${name}-1600.webp`,
		srcset: srcsetFor(name, sizes),
		width: fullInfo.width,
		height: fullInfo.height,
		species: photo.species,
		location,
		latitude: gps?.latitude ?? null,
		longitude: gps?.longitude ?? null,
		takenAt,
		date,
		time,
		timestamp: photo.timestamp,
		hash: await dHash(outputs[0])
	};
}

async function main() {
	await mkdir(OUT_DIR, { recursive: true });
	await mkdir(path.dirname(DATA_FILE), { recursive: true });

	const album = await readAlbum();
	const seen = new Set();
	const listed = album.photos
		.filter((photo) => {
			if (seen.has(photo.id)) return false;
			seen.add(photo.id);
			return true;
		})
		.sort((a, b) => a.timestamp - b.timestamp);
	console.log(`album "${album.title}": ${listed.length} photos`);

	const details = await mapLimit(listed, FETCH_CONCURRENCY, (photo, index) => {
		process.stdout.write(`fetching ${index + 1}/${listed.length}\r`);
		return readPhoto(album, photo);
	});
	details.sort((a, b) => a.timestamp - b.timestamp);

	let previousData = null;
	try {
		previousData = JSON.parse(await readFile(DATA_FILE, 'utf8'));
	} catch {
		/* first import */
	}
	const previous = readPrevious(previousData);
	const geocodeCache = new Map();

	const rendered = [];
	for (let index = 0; index < details.length; index++) {
		rendered.push(
			await render(details[index], index, previous.get(details[index].id), geocodeCache)
		);
	}

	const ranked = [...rendered].sort(
		(a, b) => b.width * b.height - a.width * a.height || b.timestamp - a.timestamp
	);
	const kept = [];
	const duplicates = [];
	for (const photo of ranked) {
		if (kept.some((other) => hamming(other.hash, photo.hash) <= DEDUPE_DISTANCE)) {
			duplicates.push(photo);
		} else {
			kept.push(photo);
		}
	}
	for (const duplicate of duplicates) {
		const name = path.basename(duplicate.src).replace(/-1600\.webp$/, '');
		for (const width of WIDTHS) {
			await unlink(path.join(OUT_DIR, `${name}-${width}.webp`)).catch(() => {});
		}
	}
	if (duplicates.length) console.log(`removed ${duplicates.length} duplicate photos`);

	kept.sort((a, b) => b.timestamp - a.timestamp);
	const photos = kept.map(({ hash, timestamp, ...photo }) => photo);

	const expected = new Set(
		photos.flatMap((photo) =>
			WIDTHS.map((width) => photo.src.replace('-1600', `-${width}`).split('/').pop())
		)
	);
	for (const file of await readdir(OUT_DIR)) {
		if (file.startsWith('bird-') && !expected.has(file)) {
			await unlink(path.join(OUT_DIR, file)).catch(() => {});
		}
	}

	await writeFile(
		DATA_FILE,
		JSON.stringify(
			{
				album: ALBUM_URL,
				albumPhotoCount: listed.length,
				photoCount: photos.length,
				duplicatesRemoved: duplicates.length,
				photos
			},
			null,
			'\t'
		) + '\n'
	);
	console.log(
		`wrote ${photos.length} photos to ${DATA_FILE}${duplicates.length ? ` (${duplicates.length} duplicates removed)` : ''}`
	);
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
