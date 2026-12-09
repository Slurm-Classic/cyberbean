# Deploying Night City Sheets

**Live:** <https://slurm-classic.github.io/cyberbean/>  
**Host:** GitHub Pages (Actions workflow), repo public.

Netlify and Cloudflare are also supported; their CLIs are not logged in on this
machine, so Pages is the current deploy path.

## Build

```powershell
cd cyberpunk-red-app
npm ci
npm test
npm run build
```

The static site is emitted to `cyberpunk-red-app/dist/`. `vite.config.ts` uses
`base: "./"`, so the build works from a subpath or a plain file host.

The app expects the generated catalog in `public/data/`:

```powershell
Copy-Item ..\cyberpunk-red-data\data\cpr\items.json .\public\data\items.json -Force
Copy-Item ..\cyberpunk-red-data\data\cpr\book-codes.json .\public\data\book-codes.json -Force
```

## Host options

### Netlify / Cloudflare Pages

- Build command: `npm run build`
- Publish directory: `cyberpunk-red-app/dist`
- Root directory: `cyberpunk-red-app`
- No environment variables required.
- Both can deploy a private repo; the site itself can stay private or public.

### GitHub Pages

- Requires a **public** repo on the free plan.
- Build command: `npm run build`
- Publish `dist/` (or use an Actions workflow).
- If publishing, finish the asset/licensing step below first.

### Custom domain

No custom domain is configured. The public URL is the GitHub Pages address at
the top of this file. If one is added later, configure it at the chosen host
(GitHub Pages, Netlify, or Cloudflare Pages) using that provider's docs; no
machine-specific credentials belong in this repository.

## Before any public deploy

1. All UI artwork is original SVG (see `cyberpunk-red-app/ASSETS.md`); no
   Cyberpunk 2077/CDPR assets are bundled.
2. Keep the RTG Homebrew Content Policy disclaimer visible in the footer.
3. Do not charge money, add paywalls, or sell access.
4. Re-run `verify-no-prose.ps1` and `verify-data.ps1` before copying data.
5. Confirm the catalog version in `manifest.json` is the one you built.

## Deploy checklist

- [ ] `npm test` passes (currently 66 tests)
- [ ] `npm run build` passes
- [ ] `verify-data.ps1` PASS
- [ ] `verify-no-prose.ps1` PASS
- [ ] Original SVG art confirmed; no extracted game assets
- [ ] RTG disclaimer visible
- [ ] Spot-check local storage save/load and JSON export/import
- [ ] Publish `dist/`, not the repo root
