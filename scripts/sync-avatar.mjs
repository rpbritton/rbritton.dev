#!/usr/bin/env node
/**
 * Keeps the site avatar and icons in sync with the GitHub profile photo.
 * Runs automatically before a production build; keeps existing files if the
 * download fails so offline builds still work.
 */
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const AVATAR_URL = 'https://github.com/rpbritton.png?size=460';

async function main() {
	let buffer;
	for (let attempt = 0; attempt < 5; attempt++) {
		try {
			const response = await fetch(AVATAR_URL, {
				headers: { 'user-agent': 'rbritton.dev avatar sync' },
				signal: AbortSignal.timeout(20_000)
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			buffer = Buffer.from(await response.arrayBuffer());
			break;
		} catch (error) {
			if (attempt === 4) {
				console.warn(`could not refresh GitHub avatar: ${error.message}`);
				return;
			}
			await new Promise((resolve) => setTimeout(resolve, 1_000 * (attempt + 1)));
		}
	}

	const image = sharp(buffer).rotate();
	await writeFile(
		'static/avatar.webp',
		await image.clone().resize(240, 240, { fit: 'cover' }).webp({ quality: 82 }).toBuffer()
	);
	await writeFile(
		'static/apple-touch-icon.png',
		await image.clone().resize(180, 180, { fit: 'cover' }).png().toBuffer()
	);
	await writeFile(
		'static/favicon-32.png',
		await image.clone().resize(32, 32, { fit: 'cover' }).png().toBuffer()
	);
	console.log('refreshed avatar and icons from GitHub');
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
