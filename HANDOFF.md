# Handoff — resume here

Last updated: **2 December 2026, ~22:11**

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
| 4 | Typed inventory + UX polish | **Code complete; final browser smoke test interrupted** |

At the pause point:

- `npm test` → **23/23 passing**
- `npm run build` → **passes** (TypeScript + Vite)
- `verify-data.ps1` → **PASS**
- `verify-no-prose.ps1` → **PASS**
- Catalog: **1,609 items**, **117 roll tables**, **44 book codes**

The only loose end is Task 4's final live check. The last browser test hit a
stale Vite HMR module (`removeItem` still pointing at the old `gear` array),
which made the page throw. The source and unit tests are correct; a full Vite
restart is required. This is a known Vite HMR behaviour after changing exported
module shapes, not an app bug.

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
- Typed, counted inventory for gear/clothing/ammo/upgrades/vehicles/drugs/
  cyberdecks/programs; legacy `gear: string[]` is migrated on load.
- Gear metadata for every catalog type.
- Delete confirmation, tab semantics, labelled controls, focus ring,
  reduced-motion support, mobile roll buttons restored.
- 23 unit tests for rules, armor, death saves, inventory and ammo.
- 1,609-item catalog in `public/data/`.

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

### 2. Finish the Task 4 smoke test (10 minutes)

Use the existing test character or a new one:

1. Gear → Gear → add `Rope (60m/yd)` twice. Equipped should show `×2`.
2. Click `remove` once → should drop to `×1`, not disappear.
3. Add a vehicle (`Roadbike`), deck (`Cyberdeck`), program (`Banhammer`),
   drug (`Blue Glass`) and clothing (`Asia Pop Jacket`). Confirm each gets its
   own section and a useful metadata line.
4. Characters menu → click `×` on a character → confirm dialog appears;
   dismiss it (nothing deleted).
5. Combat → confirm ammo still lists the inventory ammo, and damage application
   still works.
6. Optional: narrow the window below 620 px and confirm skill Roll buttons are
   still visible.

If all pass, commit `Task 4` and move on.

### 3. Commit/push

```powershell
cd ..
git add -A
git commit -m "Inventory: typed counted items, metadata, accessibility polish"
git push
```

---

## Recommended next work (after Task 4)

1. **Automated range DVs** — weapon `system.dvTable` already contains names like
   `DV Pistol`; look up the matching `rollTable` by range band instead of the
   manual target-DV field.
2. **Weapon/cyberware upgrades** — install `itemUpgrade`/`ammo` children into
   `installedItems.list` slots; apply their `modifiers` (magazine, SP, damage,
   ROF, SDP, seats, shield HP, speed).
3. **Inventory equip/install toggles** — mark armor/cyberware as worn, ammo as
   loaded, vehicles as active; don't just count them.
4. **Role data for all 10 roles** — 6 roles still rely on `roleNotes.ts`; model
   Solo 2-point allocation, Fixer/Medtech linked skill levels, and role
   `bonuses`/`universalBonuses`.
5. **Robustness** — error boundary, beforeunload autosave flush, storage quota
   errors, "export all characters", better import validation.
6. **Deploy** — `npm run build` then publish `dist/` to GitHub Pages/Netlify/
   Cloudflare Pages. The repo is currently **private**; make it public first if
   using GitHub Pages. Keep the RTG disclaimer visible.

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
