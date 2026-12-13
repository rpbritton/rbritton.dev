# rbritton.dev

Personal site for Ryan Britton: a short project index and build logs for custom
keyboards.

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

### Avatar sync

`.github/workflows/sync-avatar.yml` runs `npm run sync:avatar` every day at
06:17 UTC and can also be started manually from the Actions tab. It commits
changes to the avatar and icon files, then builds and deploys to Cloudflare
Pages. When nothing changed it exits without deploying; the manual trigger has a
`force_deploy` option for redeploying after a failed deploy.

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
