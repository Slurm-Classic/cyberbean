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

### Custom domain: `cyber.b3-4n.xyz` (roberto tunnel)

**Status: blocked on Windows auth (8 Dec 2026).** DNS is on Cloudflare
(`treasure`/`felipe.ns.cloudflare.com`), and `roberto` (Tailscale
`100.72.80.106`) already runs a Cloudflare Tunnel plus nginx.

Reachability is fine; **authentication is the blocker**:

| Path | Current result |
|---|---|
| `tailscale ssh roberto` | `No ED25519 host key` — Tailscale SSH server is Linux/macOS only, and roberto is Windows |
| `ssh roberto@roberto` (deploy key) | `Permission denied (publickey,keyboard-interactive)` |
| `ssh roberto1@roberto` / `christopher@roberto` | same |
| SMB `\\roberto\C$` as `roberto1` / `Stabbing` | `1326` — bad credentials |

SMB port 445, SSH 22, and HTTP 80/443 all respond; this is not a network
problem.

#### Unblock (either one)

**A. Install the deploy key correctly on roberto** (elevated PowerShell):

```powershell
$key = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKASvX+u9OQ0ir1TStQyrHrbPNWp0MQzP1C5N3yF8ah5 cyberbean-deploy'

$userKey = "$env:USERPROFILE\.ssh\authorized_keys"
New-Item -ItemType Directory -Force (Split-Path $userKey) | Out-Null
Add-Content $userKey $key
icacls $userKey /inheritance:r /grant "$($env:USERNAME):F" /grant "SYSTEM:F"

$adminKey = 'C:\ProgramData\ssh\administrators_authorized_keys'
if (Test-Path (Split-Path $adminKey)) {
  Add-Content $adminKey $key
  icacls $adminKey /inheritance:r /grant "Administrators:F" /grant "SYSTEM:F"
}
Restart-Service sshd
```

Then from the dev machine:
`ssh -i "$env:USERPROFILE\.ssh\cyberbean_roberto" roberto@roberto hostname`

**B. Provide roberto1's SMB password** (current, not `Stabbing`) or reset it on
roberto with `net user roberto1 *`. Then map `\\roberto\C$`.

#### Runbook (once access works)

0. **Back up the tunnel config** before editing:
   `Copy-Item config.yml config.yml.bak-20261208`
1. **Discover** (as the account that owns the tunnel):
   ```powershell
   whoami
   Get-Service cloudflared
   Get-ChildItem "$env:USERPROFILE\.cloudflared"
   Get-Content "$env:USERPROFILE\.cloudflared\config.yml"
   ```
   Record the tunnel ID/name, existing ingress rules, nginx layout, and whether
   `cert.pem` exists.
2. **Publish the build** to a static root:
   ```powershell
   New-Item -ItemType Directory -Force C:\sites\cyberbean | Out-Null
   # from the dev machine:
   scp -r .\cyberpunk-red-app\dist\* roberto@roberto:C:/sites/cyberbean/
   ```
   Serve `dist/` contents, never the repo root.
3. **Serve it on a free local port** (e.g. `127.0.0.1:8088`). Preferred: an
   nginx server block:
   ```nginx
   server {
     listen 127.0.0.1:8088;
     root C:/sites/cyberbean;
     index index.html;
     location / { try_files $uri $uri/ /index.html; }
   }
   ```
   If nginx is in Docker, mount `C:\sites\cyberbean` and publish `8088`.
   Verify on roberto: `Invoke-WebRequest http://127.0.0.1:8088/`.
4. **Add tunnel ingress** (order matters; put it above the catch-all):
   ```yaml
   ingress:
     - hostname: cyber.b3-4n.xyz
       service: http://127.0.0.1:8088
     # ... existing rules stay above/below as appropriate ...
     - service: http_status:404
   ```
5. **Restart the tunnel**: `Restart-Service cloudflared`.
6. **Create DNS**:
   ```powershell
   cloudflared tunnel route dns <tunnel-name-or-id> cyber.b3-4n.xyz
   ```
   Requires `cert.pem`. If it is missing, create a proxied CNAME in the
   Cloudflare dashboard pointing at `<tunnel-id>.cfargotunnel.com` instead.
7. **Verify**:
   ```powershell
   Resolve-DnsName cyber.b3-4n.xyz
   Invoke-WebRequest https://cyber.b3-4n.xyz/
   ```
   Then load it in a browser: catalog should show 1,801 items, console empty,
   role emblems and data assets present.
8. **Record it** here and in `HANDOFF.md` (live URL + date).

#### Rollback

Restore `config.yml.bak-20261208`, `Restart-Service cloudflared`, and delete the
DNS record if needed. The current GitHub Pages deploy is unaffected.

#### Do not

- Expose SMB (445), RDP (3389), or WinRM through the tunnel.
- Serve from the repo root or `C:\Users`.
- Put Cloudflare Access in front unless the site should stop being public.
- Commit the tunnel config, `cert.pem`, or any credentials.

The site build is public-safe, so this path needs no code changes.

## Before any public deploy

1. All UI artwork is original SVG (see `cyberpunk-red-app/ASSETS.md`); no
   Cyberpunk 2077/CDPR assets are bundled.
2. Keep the RTG Homebrew Content Policy disclaimer visible in the footer.
3. Do not charge money, add paywalls, or sell access.
4. Re-run `verify-no-prose.ps1` and `verify-data.ps1` before copying data.
5. Confirm the catalog version in `manifest.json` is the one you built.

## Deploy checklist

- [ ] `npm test` passes (currently 56 tests)
- [ ] `npm run build` passes
- [ ] `verify-data.ps1` PASS
- [ ] `verify-no-prose.ps1` PASS
- [ ] Original SVG art confirmed; no extracted game assets
- [ ] RTG disclaimer visible
- [ ] Spot-check local storage save/load and JSON export/import
- [ ] Publish `dist/`, not the repo root
