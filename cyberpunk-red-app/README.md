# Night City Sheets

A free, static character manager for use with **Cyberpunk RED**. No account, no
server, no tracking — your sheet lives in your browser's `localStorage`.

> Night City Sheets is unofficial content provided under the Homebrew Content
> Policy of R. Talsorian Games and is not approved or endorsed by RTG. This
> content references materials that are the property of R. Talsorian Games and
> its licensees.

## What it does

- Full catalog of **1,801** items and skills from the core book **plus**
  Black Chrome, Black Chrome+, Interface RED v1–v5, Danger Gal Dossier,
  Toggle's Temple, Elflines Online, Tales of the RED, and the free DLC line.
- Every entry carries a **3-letter source code** (`COR`, `BLC`, `IR3`, `DGD`, …)
  so you can see at a glance which book it came from. Reprints show as
  `BLC +2` and expand to every printing in the detail row.
- Stat block with derived HP, Seriously Wounded, Death Save, Humanity and EMP.
- 147 skills with stat + level + total and one-click rolls (exploding 10s and
  crit-1 subtraction handled).
- Role panel with rank, structured abilities where the data has them, and a
  page reference for the rank table.
- **Per-Role themes**: switching Role repaints the whole interface with that
  Role's accent pair. Solo keeps the original yellow/cyan scheme.
- **Cyberpunk 2077 visual language**: Rajdhani/Orbitron UI faces, game-extracted
  tab and Role icons, a game-derived HUD backdrop, clipped panels, caution
  stripes, and scanlines. See [`ASSETS.md`](ASSETS.md) for provenance and the
  private-build licensing note.
- Catalog browser with type tabs, search and **filter by source book**.
- **Expansion-aware catalog**: 58 tracked sources, grouped filters, and
  `EXPANSION` / `COMPILATION` / `BONUS` / `FREE DLC` labels; 2077-era items are
  tagged separately. 1,685 items are source-tagged.
- **Typed, counted inventory** for gear, clothing, ammo, upgrades, vehicles,
  drugs, cyberdecks and programs; older `gear[]` saves migrate on load.
- Delete confirmation, labelled controls, tab semantics, visible focus rings,
  reduced-motion support.
- Weapons panel with attack bonus derived from the matching weapon skill, plus
  damage rolls.
- **Combat resolver**: apply damage to head or body through the highest armor
  SP, ablate every worn piece in that location, track shield HP, and suffer a
  Critical Injury when damaged while Mortally Wounded.
- **Weapon modes**: ROF 2/3 attacks, autofire (DV + margin, capped by the
  weapon), suppressive fire, magazines/reloads, and ammo selection with damage
  overrides and armor-piercing SP.
- **Upgrade installation**: owned item upgrades install into host slots and
  modify magazines, attack, SP, SDP, seats, speed, shield HP, and slot counts.
  Install/uninstall from the Combat or Equipped panels.
- **Inventory + ammo**: stow/equip toggles; special ammo is consumed by reload
  with loose-round carry-over and out-of-ammo feedback.
- **Role abilities**: all 10 roles have rank data; the six formerly empty roles
  get summaries, rank bands, and rank/threshold roll buttons.
- **Robustness**: error boundary, unload-safe autosave, quota warning,
  export-all backup, import validation and duplicate-ID remap.
- Deploy runbook: [`../DEPLOY.md`](../DEPLOY.md).
- **Range DVs**: enter a range once; each weapon reads its own DV table and
  autofire uses the `(Autofire)` table when present. Attacks log HIT/MISS.
- Ammo is filtered to varieties the weapon accepts; removing the last box clears
  the selection.
- Autosave, multiple characters, JSON import/export.

## Role themes

Each Role paints the interface with its own accent pair (headings, active tab,
panel edge, brand mark, skill totals, focus rings, background glow). Semantic
colors stay fixed — green = crit 10, magenta = crit 1 / wounds — so a themed
sheet still reads at a glance.

**Solo deliberately keeps the original yellow/cyan scheme.**

| Role | Accent | Secondary |
|---|---|---|
| Solo | `#fcee0a` | `#00e5ff` |
| Rockerboy | `#ff4fa3` | `#b388ff` |
| Netrunner | `#3dff7a` | `#2ee6d6` |
| Tech | `#ff9d2e` | `#7fb0ff` |
| Medtech | `#3df5d6` | `#ff8a6b` |
| Media | `#5cc8ff` | `#ff3b45` |
| Lawman | `#6a8aff` | `#ffd24a` |
| Exec | `#f2ef9a` | `#6f8dff` |
| Fixer | `#a86bff` | `#4ade80` |
| Nomad | `#dc5346` | `#6bc2ff` |

Every accent clears **4.5:1** against both the page (`#08080c`) and panel
(`#11111a`) backgrounds. To retune one, edit `src/data/roleThemes.ts` — the four
values are applied as CSS custom properties at runtime.

## Run it

Requires Node 18+ (20+ recommended).

```powershell
cd cyberpunk-red-app
npm install
npm run dev        # http://localhost:5173
```

Production build:

```powershell
npm run build      # type-checks, then emits dist/
npm run preview    # serve dist/ locally
```

`dist/` is fully static and uses relative asset paths (`base: "./"`), so it drops
onto GitHub Pages, Netlify, Cloudflare Pages, or any plain file host. Deploy the
contents of `dist/`, not the repo root.

## Data

The app reads two files from `public/data/` at runtime:

| File | Purpose |
|---|---|
| `items.json` | 1,801 normalized catalog entries |
| `book-codes.json` | code → book legend used by the badges and filter |

Both are generated by the pipeline in [`../cyberpunk-red-data`](../cyberpunk-red-data).
To refresh:

```powershell
cd ../cyberpunk-red-data
./scripts/fetch-packs.ps1      # download core + DLC YAML
./scripts/convert-packs.ps1    # merge, tag codes, dedupe
./scripts/verify-no-prose.ps1  # must PASS before publishing
./scripts/verify-data.ps1      # IDs, install/table links, counts must PASS

Copy-Item data/cpr/items.json      ../cyberpunk-red-app/public/data/ -Force
Copy-Item data/cpr/book-codes.json ../cyberpunk-red-app/public/data/ -Force
```

Book prose is stripped by the converter, so the app ships **stats and names
only** — no reproduced rules text. Roll-table entries (lifepath, encounters, DV
charts, critical injuries) are the exception the policy allows.

## Layout

```
src/
├─ assets/
│  ├─ cp2077/               tab icons + shape glyphs from the local game install
│  └─ fonts/                Rajdhani + Orbitron (SIL OFL)
├─ App.tsx                 tab shell, state, roll dispatch
├─ types.ts                Character, CatalogItem, derived types
├─ data/
│  ├─ catalog.ts           load + index items.json, filtering
│  ├─ roleNotes.ts         one-line rank summaries for the 10 roles
│  └─ roleThemes.ts        per-Role accent palettes (Solo = original)
├─ lib/
│  ├─ rules.ts             dice, checks, derived stats, armor, attacks
│  ├─ character.ts         create/add/remove on a character
│  └─ storage.ts           localStorage + JSON import/export
└─ components/
   ├─ CharacterHeader.tsx  name, handle, role, rank, eurobucks
   ├─ CharacterMenu.tsx    new/load/delete/import/export
   ├─ StatsPanel.tsx       stats, HP, wound state, humanity
   ├─ RolePanel.tsx        role ability + rank
   ├─ SkillsPanel.tsx      searchable, grouped skill list
   ├─ GearBrowser.tsx      catalog with source filter
   ├─ EquippedLists.tsx    owned weapons/armor/cyberware + typed inventory
   ├─ CombatPanel.tsx      attacks, autofire, suppressive, ammo, damage + armor
   ├─ DiceLog.tsx          roll history
   └─ SourceBadge.tsx      3-letter book chips
```

## Rules implemented

| Rule | Formula |
|---|---|
| Skill check | `1d10 + STAT + Skill + mods` |
| Crit 10 | roll one extra d10 and add |
| Crit 1 | subtract one extra d10 |
| Max HP | `10 + 5 × ceil((BODY + WILL) / 2)` |
| Seriously Wounded | `ceil(maxHP / 2)`; −2 to all Actions |
| Mortally Wounded | 0 HP; −4 to Actions and −6 MOVE |
| Humanity | `EMP × 10 − permanent cyberware loss` |
| Current EMP | `floor(humanity / 10)`; used for EMP skill rolls |
| Death Save | roll `1d10` under `BODY − Critical Injuries`; natural 10 fails |
| Armor | full SP vs ranged; half SP (rounded up) vs melee and armor-piercing |
| Ablation | penetrated armor loses 1 SP (2 for AP); all pieces in that location |
| ROF | one attack per point of ROF; each consumes one round |
| Autofire | 10 rounds; 2d6 × margin over DV, capped by the weapon's autofire |
| Suppressive fire | 10 rounds; targets roll WILL + Concentration vs the check |
| Range DV | lookup in the weapon's `dvTable` for the entered range band |
| Upgrades | owned item upgrades consume host slots; numeric/override modifiers apply to effective items |

## Licensing

Code in this repo is yours to license as you like. Game content is
© R. Talsorian Games and used under their
[Homebrew Content Policy](https://rtalsoriangames.com/homebrew-content-policy/):
free distribution is allowed, selling is not, and book text may not be
reproduced. Keep the disclaimer above visible in the app footer. Do not use RTG
logos, art, or trade dress.

Rules data is derived from the Cyberpunk RED Core and DLC systems for Foundry
VTT, whose code is GPL-3.0.
