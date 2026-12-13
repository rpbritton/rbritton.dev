#!/usr/bin/env node
/**
 * Generates the optimized keyboard galleries from the original photo folders.
 *
 * Usage: npm run optimize:keyboards
 *
 * Source photos live in projects/split-keyboard/imgs and
 * projects/wooden-keyboard/imgs. Outputs WebP variants under static/keyboards
 * and a manifest at src/lib/data/keyboards.json.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import sharp from 'sharp';

const WIDTHS = [400, 800, 1600];
const QUALITY = { 400: 72, 800: 78, 1600: 82 };

const galleries = {
	split: {
		source: 'projects/split-keyboard/imgs',
		out: 'static/keyboards/split',
		title: 'Split Keyboard',
		description:
			'A handwired, tentable split keyboard with per-key RGB, a joystick, and two USB ports.',
		repo: 'https://github.com/rpbritton/keyboards',
		captions: [
			'The final split keyboard put together.',
			'These pieces of acrylic were laser cut and will be the sides of the keyboard.',
			'The metal plates were cut on a CNC machine.',
			'Test cuts for the plates.',
			'The controller PCB.',
			'The controller PCB after reflow soldering all the components.',
			'The controller PCB had two traces mixed up; here is the fix.',
			'Each key has an individual PCB.',
			'This tester is used for rapid development.',
			'All the LEDs, columns, and rows wired.',
			'An in-depth look at the final wiring job.',
			'A far away look at the final wiring job.',
			'Keyboard with the battery inside.',
			'Each half assembled without keycaps.',
			'Assembled with keycaps.',
			'The right half has a joystick for controlling the mouse.',
			'The left half lit up.',
			'It has per-key RGB backlighting.',
			'Each half also supports variable tenting for better ergonomics.',
			'The controller has two USB ports for daisy chaining together.',
			'Keyboards connected together.',
			'Demo of the keyboard in action.'
		],
		video: true
	},
	wooden: {
		source: 'projects/wooden-keyboard/imgs',
		out: 'static/keyboards/wooden',
		title: 'Wooden Keyboard',
		description:
			'A handwired keyboard with a case milled from padauk, white backlighting, and media knobs.',
		repo: 'https://github.com/rpbritton/keyboards',
		captions: [
			"A keyboard made from CNC'ed wood.",
			'The whole keyboard was handwired.',
			'Each key has a white LED with brightness adjustment.',
			'Very close to running out of pins on the Teensy 2.0.',
			'The wiring in all its glory.',
			'The metal backplate is insulated and has a detachable USB-C port.',
			'The keyboard has neoprene feet.',
			'There are knobs to adjust brightness, volume, and media controls.',
			'The USB-C port.',
			'The wood is padauk.',
			'The keycaps are called ninja caps since the printing is on the front.',
			'The LEDs are bright.',
			'The switches are tactile.',
			'The wood is coated and has gold screw mounts visible from the outside.'
		],
		video: false
	}
};

async function renderImage(file, outBase, width) {
	const result = await sharp(file)
		.rotate()
		.resize({ width, withoutEnlargement: true })
		.webp({ quality: QUALITY[width] })
		.toBuffer({ resolveWithObject: true });
	await writeFile(`${outBase}-${width}.webp`, result.data);
	return result.info;
}

async function main() {
	const manifest = {};

	for (const [slug, gallery] of Object.entries(galleries)) {
		await mkdir(gallery.out, { recursive: true });
		const imageCaptions = gallery.video ? gallery.captions.slice(0, -1) : gallery.captions;
		const files = imageCaptions.map((caption, index) => ({
			caption,
			index,
			name: String(index).padStart(2, '0')
		}));

		const items = [];
		for (const file of files) {
			const source = path.join(gallery.source, `${file.name}.jpg`);
			const outBase = path.join(gallery.out, file.name);
			const infos = await Promise.all(WIDTHS.map((width) => renderImage(source, outBase, width)));
			const full = infos[WIDTHS.length - 1];
			items.push({
				src: `/keyboards/${slug}/${file.name}-1600.webp`,
				srcset: WIDTHS.map(
					(width) => `/keyboards/${slug}/${file.name}-${width}.webp ${width}w`
				).join(', '),
				width: full.width,
				height: full.height,
				caption: file.caption
			});
			console.log(`${slug}/${file.name} ${full.width}x${full.height}`);
		}

		if (gallery.video) {
			const videoSource = path.join(gallery.source, 'video.m4v');
			const videoOut = path.join(gallery.out, 'demo.mp4');
			execFileSync('ffmpeg', [
				'-y',
				'-loglevel',
				'error',
				'-i',
				videoSource,
				'-vf',
				"scale='min(1280,iw)':-2",
				'-c:v',
				'libx264',
				'-crf',
				'30',
				'-preset',
				'slow',
				'-an',
				'-movflags',
				'+faststart',
				videoOut
			]);
			const posterSource = path.join(gallery.source, 'video.jpg');
			const posterBase = path.join(gallery.out, 'demo');
			const poster = await renderImage(posterSource, posterBase, 800);
			const probe = execFileSync('ffprobe', [
				'-v',
				'error',
				'-select_streams',
				'v:0',
				'-show_entries',
				'stream=width,height',
				'-of',
				'csv=p=0',
				videoOut
			])
				.toString()
				.trim()
				.split(',');
			items.push({
				video: `/keyboards/${slug}/demo.mp4`,
				poster: `/keyboards/${slug}/demo-800.webp`,
				width: Number(probe[0]) || poster.width,
				height: Number(probe[1]) || poster.height,
				caption: gallery.captions[gallery.captions.length - 1]
			});
		}

		manifest[slug] = {
			title: gallery.title,
			description: gallery.description,
			repo: gallery.repo,
			items
		};
	}

	await writeFile('src/lib/data/keyboards.json', JSON.stringify(manifest, null, '\t') + '\n');
	console.log('wrote src/lib/data/keyboards.json');
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
