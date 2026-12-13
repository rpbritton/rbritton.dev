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

`scripts/sync-avatar.mjs` runs before every production build and in the daily
sync. It copies the current GitHub profile photo into a 460px
`static/avatar.webp` plus the circular favicon files and square Apple touch
icon, which keeps them sharp on high-density displays. It keeps the existing files if GitHub cannot be reached, so builds
work offline.

### Birding

`scripts/import-birds.mjs` imports the public Google Photos album linked at the
top of the script. For each photo it reads the species note and capture time
from the album, reads GPS coordinates from the original image's EXIF, reverse
geocodes the place through Nominatim, scales the image to 400/800/1600px WebP
variants, and writes `src/lib/data/birds.json`. Visually duplicate photos
(perceptual dHash distance <= 8) are removed automatically.

The gallery groups photos by normalized species name, so notes that differ only
by capitalization or spacing (for example “Mallard” and “mallard”) share one
species card. Each card shows the newest cover photo and a photo count; opening
it cycles through every photo of that species. Photos without a species note
remain individual “Unidentified bird” entries.

A **Grid / Map** toggle switches to a Leaflet map. Marker locations are grouped
by GPS; clicking a marker lists the photos taken there, and selecting one opens
the same lightbox.

```bash
npm run import:birds          # reuse existing output, import new photos
npm run import:birds -- --force
```

Photos must be public in the shared album. The album originals are downloaded
temporarily for EXIF data but only the optimized variants are committed. New
coordinates are geocoded at most once per second and cached in the generated
manifest, so re-runs do not repeat Nominatim requests.

### Daily sync

`.github/workflows/sync-assets.yml` runs `npm run sync:avatar` and
`npm run import:birds` every day at 06:17 UTC and can also be started manually
from the Actions tab. It commits changes to `src/lib/data/birds.json`,
`static/birds/`, and the avatar/icon files, then builds and deploys to Cloudflare
Pages. When nothing changed it exits without deploying; the manual trigger has a
`force_deploy` option for redeploying after a failed deploy.

Existing photos are reused, so a run normally only downloads and processes new
album entries. Adding a photo with an older capture date can renumber the
generated `bird-NNN` files and produce a larger diff; new photos normally append.

If `main` requires signed commits, create a passphrase-less SSH signing key and
add it to the repository:

```bash
ssh-keygen -t ed25519 -C "rbritton.dev sync" -f rbritton-sync -N ""
```

Add `rbritton-sync.pub` to GitHub under **Settings → SSH and GPG keys → New SSH
key → Signing Key**, and add the private key contents as the `SSH_SIGNING_KEY`
repository secret. Without it the sync commit is unsigned, and a branch rule
requiring signatures will reject the push. If `main` requires pull requests
instead of direct pushes, this workflow needs to be changed to open a PR.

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
