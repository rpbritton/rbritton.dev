# rbritton.dev

Personal site for Ryan Britton: a short project index, build logs for custom
keyboards, and a searchable birding photo gallery with species, place, date, and
time for every photo.

Built with SvelteKit and Tailwind CSS, prerendered to static files and deployed
to Cloudflare Pages.

## Development

```bash
npm install
npm run dev
```

Other commands:

```bash
npm run check    # Svelte and TypeScript checks
npm run lint     # Prettier check
npm run build    # static site in build/
npm run preview  # serve the production build locally
```

## Deployment

Pushes to `main` deploy through `.github/workflows/deploy.yml` using Wrangler.
Create a Cloudflare Pages project named `rbritton-dev`, then add these repository
secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

Point the `rbritton.dev` custom domain at the Pages project in the Cloudflare
dashboard. The old GitHub Pages `CNAME` file is no longer needed.

To deploy manually:

```bash
npm run build
npx wrangler pages deploy build --project-name=rbritton-dev
```

## Content

### Avatar

`scripts/sync-avatar.mjs` runs before every production build and copies the
current GitHub profile photo into `static/avatar.webp` and the icon files. It
keeps the existing files if GitHub cannot be reached, so builds work offline.

### Birding

`scripts/import-birds.mjs` imports the public Google Photos album linked at the
top of the script. For each photo it reads the species note and capture time
from the album, reads GPS coordinates from the original image's EXIF, reverse
geocodes the place through Nominatim, scales the image to 400/800/1600px WebP
variants, and writes `src/lib/data/birds.json`. Visually duplicate photos
(perceptual dHash distance <= 8) are removed automatically.

```bash
npm run import:birds          # reuse existing output, import new photos
npm run import:birds -- --force
```

Photos must be public in the shared album. The album originals are downloaded
temporarily for EXIF data but only the optimized variants are committed. New
coordinates are geocoded at most once per second and cached in the generated
manifest, so re-runs do not repeat Nominatim requests.

### Keyboards

The original camera files are not stored in this repository. To regenerate the
galleries, put the original images back in `projects/split-keyboard/imgs` and
`projects/wooden-keyboard/imgs` (the paths the script expects), then run:

```bash
npm run optimize:keyboards
```

The script writes WebP variants under `static/keyboards/` and the captions to
`src/lib/data/keyboards.json`. The legacy `projects/*/index.html` pages were
replaced by the SvelteKit routes at the same URLs.

## Notes

- The email address is assembled in the browser from character codes, so it does
  not appear in the HTML for scrapers.
- All routes are prerendered. `404.html` is the fallback for unknown paths.
