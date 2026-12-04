# Handoff — resume here

Last updated: **3 December 2026, ~19:45**

Repository: <https://github.com/Slurm-Classic/cyberbean> (private, branch `main`)

This file is the fastest way back into the project. Read it first, then the
folder READMEs.

---

## Where work stopped

We planned four work items and completed them in order:

| # | Task | State |
|---|---|---|
| 1 | Rules correctness | **Done, committed, browser-tested** |
| 2 | Data pipeline repairs | **Done, committed, gates pass** |
| 3 | Combat engine | **Done, committed, browser-tested** |
| 4 | Typed inventory + UX polish | **Done, browser-tested 3 Dec** |
| 5 | Automated range DVs | **Done, browser-tested 3 Dec** |
| 6 | Cyberpunk 2077 visual theme | **Done, browser-tested 3 Dec** |
| 7 | Expansion source taxonomy + labels (Phase 1A) | **Done, browser-tested 3 Dec** |
| 8 | Expansion content pack (Phase 1B–1E) | **Merged and browser-tested 3 Dec** — 192 curated records; IR4/EVI partial, IR5 medium-confidence |
| 9 | Role icons + HUD backdrop | **Done, browser-tested 3 Dec** |
| 10 | Weapon/cyberware upgrades | **Done, browser-tested 3 Dec** — magazine/attack/SP/SDP/seat/speed modifiers |
| 11 | Inventory equip toggles + counted ammo | **Done, browser-tested 3 Dec** |
| 12 | Full role ability data (six empty roles) | **Done, browser-tested 3 Dec** — rank bands + rank/threshold rolls |

Current verification:

- `npm test` → **51/51 passing**
- `npm run build` → **passes** (TypeScript + Vite)
- `verify-data.ps1` → **PASS** (1,801 items, 117 tables, 198 install refs)
- `verify-no-prose.ps1` → **PASS**
- Catalog: **1,801 items**, **1,685 tagged**, **116 untagged**, **58 sources**
  (47 cataloged, 3 partial, 8 not cataloged), **117 roll tables**, **44 book codes**

Task 4 smoke test (3 Dec): `Rope` ×2 → remove → ×1 → remove → gone;
typed sections for clothing/ammo/programs/decks/vehicles/drugs; delete
confirmation appears and can be dismissed; combat still finds inventory ammo
and applies damage; no console errors.

Task 5 smoke test: Pistol shows `DV 15 @ 7–12 m`, SMG shows `DV 13 @ 7–12 m`;
SMG autofire uses `DV 17` from `DV SMG (Autofire)`; attacks log `HIT`/`MISS vs
DV`; suppressive fire logs its DV and target check.

Expansion taxonomy smoke test: source filters are grouped
Core/Expansion/Compilation/Bonus/Free DLC; expansion rows show an
`EXPANSION` chip; the IR5 source filter still finds reprints; 2077-era sources
are separate and not mixed into the 2045 default.

---

## What is implemented

### App (`cyberpunk-red-app`)

- Permanent Humanity loss; removing cyberware does not refund it.
- Current EMP (after Humanity loss) used for EMP skill rolls.
- Seriously Wounded −2 to Actions; Mortally Wounded −4 to Actions and −6 MOVE.
- Death Saves against `BODY − Critical Injuries`; natural 10 fails; DEAD state.
- Critical Injury tracker; each `deathSaveIncrease` injury adds +1 to Death
  Save penalties.
- Combat: head/body damage, full SP vs ranged, half SP (round up) vs melee/AP,
  armor ablation (1, or 2 for AP), shields absorb HP first, repair controls.
- ROF 2/3, autofire (2d6 × margin, capped by weapon), suppressive fire,
  magazines, reloads, ammo selection with damage overrides.
- **Automated range DVs**: range is entered once, each weapon reads its own
  `dvTable` (`DV Pistol`, `DV SMG`, …), autofire prefers the matching
  `(Autofire)` table, and attacks log HIT/MISS against the DV.
- Ammo is filtered by weapon `ammoVariety`; removing the last copy clears the
  weapon's selection. Legacy `gear[]` and `inventory[]` merge on load.
- Humanized install-location/style/usage labels; per-item remove/repair
  accessible names; arrow-key tab navigation.
- **2077 visual theme**: extracted tab icons and shape glyphs from the local
  game install, Rajdhani/Orbitron fonts, clipped panels, caution stripes,
  scanlines, HUD-style headings.
- **Role icons + backdrop**: 10 role icons mapped from the game icon atlas and
  a cropped game HUD texture as a subtle page backdrop.
  See `cyberpunk-red-app/ASSETS.md`; the game art is **private-build only**
  and must be replaced before public distribution.
- Typed, counted inventory for gear/clothing/ammo/upgrades/vehicles/drugs/
  cyberdecks/programs; legacy `gear: string[]` is migrated on load.
- Gear metadata for every catalog type.
- Delete confirmation, tab semantics, labelled controls, focus ring,
  reduced-motion support, mobile roll buttons restored.
- 23 unit tests for rules, armor, death saves, inventory and ammo.
- 1,801-item catalog in `public/data/`.

### Data (`cyberpunk-red-data`)

- Reprint sources merge instead of being dropped.
- Genuine ID collisions are kept with a stable suffix (recovered
  `Bulletproof Enclosure`; restored ELO/IR1 on `Bow` and `Vial of Poison`).
- 26 orphan install-tree children promoted into the catalog; all 198
  `installedItems.list` refs resolve.
- Foundry folder stubs and the empty `DV Generic` template removed (117 real
  tables).
- Roll-table bookkeeping stripped; document links resolved or dropped.
- Role ability `skill`/`bonuses` flattened to names.
- Ammo `damage`/`ammoType` aliases; Excellent weapon attackmod fixed;
  Extreme Biosculpt Humanity static fixed to 28.
- UTF-8 without BOM on write, `-Encoding UTF8` on read.
- `verify-data.ps1` added; `verify-no-prose.ps1` fixed for PowerShell 5.1 and
  now scans roll tables with a 600-character cap.
- JSON catalogs are compact (items.json ~1.6 MB).

---

## Resume checklist

### 1. Restart the dev server from scratch

HMR can serve a stale module after schema changes. Stop old Vite processes and
start a clean one:

```powershell
Get-CimInstance Win32_Process |
  Where-Object { $_.CommandLine -match 'vite' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }

cd cyberpunk-red-app
npm install
npm run dev -- --port 5174
```

Open `http://127.0.0.1:5174` in a **fresh** tab and check the console is empty.

### 2. Start the next roadmap item

Task 4 and Task 5 are complete. Pick up at **weapon/cyberware upgrades** or
**inventory equip/install toggles** from the list below.

### 3. Commit/push when a slice is done

```powershell
cd ..
git add -A
git commit -m "Range DVs: resolve DV tables by range and autofire mode"
git push
```

---

## Expansion gaps to fill

Merged from `data/curated/`:

- **IR4** — 23 Cyberfists forms (5 still missing public special-move data; partial)
- **IR5** — 66 Solo of Fortune 2045 records (medium confidence; paid PDF pass still recommended)
- **YNB** — 8 cyberpets (official PDF)
- **ITU** — 18 Invented Tech Upgrades (official PDF)
- **EVI** — 28 Everyday Items price/type/page (effects still partial)
- **ELM** — 40 Elflines spells (official PDF)
- **CWE** — 9 Edgerunners Cyberware Enhancements (2077 era)

Still metadata-only / not cataloged:

- **EMK** — core Mission Kit item stats not public
- **NC45** — Night City 2045 (lore/NPC source; no player item catalog)
- Jumpstart Kit, Data Pack, Netrunning Deck, Trauma Deck, Easy Mode, Single Player Mode, GM Screen

New catalog types (`cyberpet`, `spell`, `martialArt`, `explosive`, `acpa`,
`acpaFrame`, `acpaShell`) are currently **catalog-only**; mechanics/installation
come in later phases. IR4/IR5 entries carry confidence metadata.

Task 6 upgrade smoke test: installed `Extended Magazine (Medium Pistol)` into
a Medium Pistol; magazine changed 12→18, slot meter 0/3→1/3; uninstall returned
it to 12 and 0/3.

Task 7 ammo smoke test: one AP box loaded 10/12, selection stayed at
`0 boxes · 0 loose`, the next reload logged OUT OF AMMO, and Rope stow/equip
toggled correctly.

Task 8 role smoke test: Lawman shows Backup tiers and a threshold `Call` roll;
Rockerboy shows Charismatic Impact bands and a `Rank + 1d10` roll; Nomad shows
Moto as passive. Rank-band rows highlight the current rank.

## Recommended next work

1. **Robustness** — error boundary, beforeunload autosave flush, storage quota
   errors, "export all characters", better import validation.
2. **Deploy** — `npm run build` then publish `dist/` to GitHub Pages/Netlify/
   Cloudflare Pages. The repo is currently **private**; make it public first if
   using GitHub Pages. Keep the RTG disclaimer visible and swap the private
   CP2077 art first.
3. **Polish** — vehicle/deck/netrunning mechanics, basic ammo counting option,
   situational upgrade toggles, and ACPA/spell/cyberpet mechanics.
4. **Rules follow-up** — decide whether Solo uses the official 1 point/rank or
   the current 2-point house rule; add stat+skill to Fixer/Medtech rolls.

---

## Commands

### App

```powershell
cd cyberpunk-red-app
npm install
npm run dev
npm test
npm run build
```

### Data

PowerShell execution policy is `Restricted` on this machine. Use a per-process
bypass:

```powershell
cd cyberpunk-red-data
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\convert-packs.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-data.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-no-prose.ps1
```

To refresh from upstream:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\fetch-packs.ps1
```

Then copy the app data:

```powershell
Copy-Item .\data\cpr\items.json ..\cyberpunk-red-app\public\data\items.json -Force
Copy-Item .\data\cpr\book-codes.json ..\cyberpunk-red-app\public\data\book-codes.json -Force
```

---

## Gotchas

- **Always restart Vite after changing exported module shapes.** HMR can keep a
  stale `character.ts`/`storage.ts` while components update, producing errors
  like `does not provide an export named 'applyDamage'` or `reading 'filter' of
  undefined`. A full restart + reload fixes it.
- `data/raw/` is **not committed** (upstream book text). `fetch-packs.ps1`
  recreates it.
- `powershell-yaml` is required by the converter. It is installed for the
  current user; if it is missing:
  `Install-Module powershell-yaml -Scope CurrentUser -Force`.
- The data pipeline writes compact JSON. `items.json` is one line; use
  `ConvertFrom-Json` or a formatter, not a line diff.
- Book titles use ASCII hyphens in data (`Mixing Drinks - Changing Lives`) so
  Windows PowerShell 5.1 scripts stay safe. Don't reintroduce non-ASCII literals
  in `.ps1` files.
- Character data lives in `localStorage` under `ncs.characters.v1`; the last ID
  is `ncs.last.v1`.
- The GitHub repo is private. Nothing is deployed yet.
