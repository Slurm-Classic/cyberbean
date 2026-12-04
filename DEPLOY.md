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

### Custom domain: `cyber.b3-4n.xyz`

**Status: pending (paused 4 Dec 2026).** The DNS zone is on Cloudflare
(`treasure`/`felipe.ns.cloudflare.com`) and the intended host is the
`roberto` machine, which already runs a Cloudflare Tunnel. Neither path is
currently authorized from the dev machine:

| Path | Blocker |
|---|---|
| `roberto` SSH | Windows sshd rejects the `cyberbean_roberto` key for `roberto`, `roberto1`, and `christopher` |
| `roberto` SMB | `roberto1` / `Stabbing` returns `1326` (bad credentials) |
| Cloudflare dashboard | Logged out; no API token configured |

To finish later, do **one** of:

1. Fix SMB auth, then `net use \\roberto\C$ /user:<admin>` and add a
   `cyber.b3-4n.xyz` ingress rule to the existing tunnel config plus a DNS
   route; or
2. Sign in to Cloudflare and use **Pages → custom domain**, which auto-creates
   the `cyber` CNAME.

The site build is already public-safe, so either route can be switched on
without code changes.

## Before any public deploy

1. All UI artwork is original SVG (see `cyberpunk-red-app/ASSETS.md`); no
   Cyberpunk 2077/CDPR assets are bundled.
2. Keep the RTG Homebrew Content Policy disclaimer visible in the footer.
3. Do not charge money, add paywalls, or sell access.
4. Re-run `verify-no-prose.ps1` and `verify-data.ps1` before copying data.
5. Confirm the catalog version in `manifest.json` is the one you built.

## Deploy checklist

- [ ] `npm test` passes (currently 53 tests)
- [ ] `npm run build` passes
- [ ] `verify-data.ps1` PASS
- [ ] `verify-no-prose.ps1` PASS
- [ ] Original SVG art confirmed; no extracted game assets
- [ ] RTG disclaimer visible
- [ ] Spot-check local storage save/load and JSON export/import
- [ ] Publish `dist/`, not the repo root
