# Cyberpunk RED data + character-sheet app

Research notes, a working **core + expansion** data pipeline, and a Vite/React
scaffold for a free character manager.

**Status**

- **1,591** catalog entries merged from two upstream repos
- **44** source-book codes (COR, BLC, IR3, DGD, TGT, …) attached to every item
- Book prose stripped by default, with a CI gate to keep it out
- App scaffold in `../cyberpunk-red-app` (React + TypeScript + Vite, static)

```
cyberpunk-red-data/
├─ README.md                  ← this file
├─ DATA-MODEL.md              ← TypeScript schema + rules notes
├─ scripts/
│  ├─ fetch-packs.ps1         ← downloads core + DLC YAML (~1.8 MB total)
│  ├─ convert-packs.ps1       ← merge, tag source codes, dedupe → JSON
│  └─ verify-no-prose.ps1     ← CI gate: fails if book text is present
└─ data/
   ├─ raw/core/packs/         ← 729 core YAML files
   ├─ raw/dlc/packs/          ← 881 expansion YAML files
   └─ cpr/
      ├─ items.json           ← 1,591 normalized entries
      ├─ by-type/*.json       ← one file per type
      ├─ roles.json           ← flat role + role-ability view
      ├─ book-codes.json      ← code → book legend for UI badges
      └─ manifest.json        ← counts, provenance, timestamp
```

---

## 1. Coverage

| Type | Count |
|---|---:|
| weapon | 282 |
| cyberware | 227 |
| gear | 223 |
| skill | 147 |
| itemUpgrade | 140 |
| rollTable (DV, lifepath, encounters, critical injuries) | 126 |
| ammo | 107 |
| clothing | 92 |
| armor | 64 |
| vehicle | 63 |
| drug | 45 |
| criticalInjury | 32 |
| cyberdeck | 18 |
| program | 15 |
| role | 10 |

That is the core rulebook **plus** Black Chrome, Black Chrome+, Interface RED
v1–v5, Danger Gal Dossier, Toggle's Temple, Elflines Online (+ TCG), Tales of the
RED, Micro Chrome, and the entire free DLC line (12 Days of …mas, Hornet's
Pharmacy, Woodchipper's Garage, Midnight with the Upload, Night City Weather,
Spinning Your Wheels, and more).

---

## 2. Source codes

Every item gets:

- `sourceCode` — 3-letter code for the **original printing**
- `sourceCodes` — every printing it appears in, e.g. `["BLC","EXO","IR2"]`

So a Black Chrome item reprinted in Interface RED shows `BLC` as its badge and
`BLC · EXO · IR2` in its detail view. This is why some books have a low `count`
but a high `appearsIn`: Danger Gal Dossier mostly reprints Black Chrome gear.

| Code | Book | Originals | Appears in |
|---|---|---:|---:|
| COR | Cyberpunk RED (core) | 739 | 739 |
| BLC | Black Chrome | 199 | 199 |
| BCP | Black Chrome+ | 21 | 21 |
| IR1 | Interface RED v1 | 0 | 27 |
| IR2 | Interface RED v2 | 1 | 29 |
| IR3 | Interface RED v3 | 0 | 152 |
| IR4 | Interface RED v4 | 0 | 73 |
| IR5 | Interface RED v5 | 0 | 116 |
| DGD | Danger Gal Dossier | 2 | 36 |
| DGX | Danger Gal Dossier+ | 0 | 1 |
| TGT | Toggle's Temple | 51 | 87 |
| ELO | Elflines Online | 19 | 19 |
| ELT | Elflines Online – TCG | 30 | 30 |
| TSS | Tales of the RED – Street Stories | 16 | 16 |
| THR | Tales of the RED – Hope Reborn | 2 | 7 |
| THX | Hope Reborn+ | 2 | 2 |
| MDC | Mixing Drinks – Changing Lives | 39 | 39 |
| MWU | Midnight with the Upload | 26 | 26 |
| AGT | All About Agents | 20 | 20 |
| DRN | All About Drones | 6 | 6 |
| HRP | Hornet's Pharmacy | 20 | 20 |
| WCG | Woodchipper's Garage | 16 | 16 |
| NCW | Night City Weather | 15 | 15 |
| SYW | Spinning Your Wheels | 16 | 16 |
| GQT | Going Quiet | 17 | 17 |
| GMT | Going Metal | 15 | 15 |
| PNK | Dreaded Punknaught | 11 | 11 |
| MIC | Micro Chrome | 4 | 4 |
| EXO | Exotics of 2045 | 3 | 9 |
| SGP | Segotari Power | 6 | 9 |
| CCH | Cargo Containers & Cube Hotels | 9 | 9 |
| CCA | Corporate Conapts & Studio Apartments | 8 | 8 |
| CYC | Cyberchairs | 2 | 2 |
| CHR | Chasing the Rabbit | 3 | 3 |
| YNB | Your New Best Friend | 0 | 6 |
| ACL | Achievments & Lootboxes | 10 | 10 |
| CTR | Collecting the Random | 20 | 20 |
| VEM | 12 Days of Vehiclemas | 25 | 25 |
| GUN | 12 Days of Gunmas | 14 | 14 |
| CYM | 12 Days of Cybermas | 15 | 15 |
| GER | 12 Days of Gearmas | 13 | 13 |
| RDM | 12 Days of Redmas | 13 | 13 |
| CUT | 12 Days of Cutimas | 23 | 23 |
| MHC | Must Have Cyberware Deals | 13 | 13 |

Full machine-readable legend: `data/cpr/book-codes.json`
(`{ code, book, count, appearsIn, auto }`).

To add a book or rename a code, edit `$BookCodes` in
`scripts/convert-packs.ps1` and re-run. Unknown books get a deterministic
fallback code and are listed in `manifest.json → autoCodedBooks`.

---

## 3. Where the data comes from

There is **no official API or SRD**. RTG publishes rules data only as books and
PDFs. The most complete machine-readable source is the official-ish Foundry VTT
implementation, which stores every compendium entry as YAML:

| Repo | Contents | Size (packs only) |
|---|---|---|
| [`fvtt-cyberpunk-red-core`](https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-core) | core rulebook | 729 YAML, 0.7 MB |
| [`fvtt-cyberpunk-red-dlc`](https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-dlc) | Black Chrome, Interface RED v1–v5, Danger Gal, Toggle's Temple, Elflines, all free DLC | 881 YAML, 1.1 MB |

Both repos also ship:

- `schema/*.json` — draft-07 JSON Schema per item type (reuse for validation)
- `src/modules/datamodels/` — field definitions and enums
- `src/modules/rolls/` — skill/attack/damage roll implementation

Other useful sources (details in §7): the Roll20 sheet repos for UI/roll logic,
the official free PDFs/DLC for wording checks, and licensed platforms
(Demiplane Nexus, Fantasy Grounds, Roll20) for cross-checking values.

### Refreshing the data

```powershell
cd cyberpunk-red-data

./scripts/fetch-packs.ps1          # core + dlc → data/raw/*/packs
./scripts/convert-packs.ps1        # → data/cpr/*.json
./scripts/verify-no-prose.ps1      # must PASS before you publish
```

Manual archive URLs:

```
https://gitlab.com/api/v4/projects/22820629/repository/archive.zip?path=src/packs&sha=dev
https://gitlab.com/api/v4/projects/74606311/repository/archive.zip?path=src/packs&sha=dev
```

---

## 4. Licensing (read before publishing)

Cyberpunk RED is © R. Talsorian Games. There is **no OGL/SRD**. Your rights come
from the [Homebrew Content Policy](https://rtalsoriangames.com/homebrew-content-policy/),
section **"Virtual Tabletops and Apps."**

**Allowed**
- Character sheets, generators, and automation of skill checks, damage rolls,
  lifepath, encounter tables, and Night Markets.
- Auto-populating stats for weapons, armor, gear, cyberware, etc.
- Distribution through VTT/app marketplaces **as long as the content is free.**

**Not allowed**
- Reproducing book text, stat blocks, or rulesets — **summaries only**.
  Their example: `Techhair` may be summarized as *"+2 to Personal Grooming w/
  Chemskin (see CPR pg. 359)"*, but not described in full.
- Full stat blocks for monsters, NPCs, or hazards, in any form.
- Charging money, paywalls, or subscriptions. (Ads/donations are fine.)
- RTG titles/trademarks **in your app's name**. Descriptive subtitles are fine:
  *"Night City Sheets — a character manager for use with Cyberpunk RED"*.
- RTG art, logos, colors, or trade dress without permission.

**Required disclaimer** (About screen):

> Night City Sheets is unofficial content provided under the Homebrew Content
> Policy of R. Talsorian Games and is not approved or endorsed by RTG. This
> content references materials that are the property of R. Talsorian Games and
> its licensees.

**Pipeline implications**

- `convert-packs.ps1` removes `system.description` and root `description` by
  default. Use `-IncludeDescriptions` only for a private local build.
- Roll-table entries (lifepath, encounters, DV charts, critical injuries) are
  retained: the policy explicitly allows randomly generated content and tables.
- `verify-no-prose.ps1` fails the build if sentence-length prose appears outside
  roll tables. Run it in CI.
- The Foundry **code** is GPL-3.0; the **content** is RTG's. If you copy their
  JavaScript, your app inherits GPL-3.0. Reimplementing the rules is cleaner.

If you ever intend to charge, get a license from RTG first.

---

## 5. Suggested architecture

```
Foundry YAML ──fetch──► data/raw ──convert──► data/cpr/*.json
                                                    │ copy to public/
                                                    ▼
                                        React app (static, no backend)
                                                    │
                                        localStorage / IndexedDB
```

- **Catalog vs. character.** Catalog is read-only rules data; characters store
  IDs and inputs, and derive HP/skills/attacks at render time.
- **Validate on refresh.** The upstream `schema/*.json` files are draft-07;
  Ajv or `json-schema-to-zod` work.
- **Model the upgrade graph.** Weapons, cyberware, and armor accept
  `itemUpgrade`/`ammo` children (`installedItems.allowedTypes`, `slots`).
- **Keep source refs.** `sources[].book/page` lets you deep-link to a PDF the
  user owns — good UX and policy-friendly.
- **Version characters.** Store `catalogVersion` so errata/expansions don't
  silently change old sheets.

### Rules-engine reference points in the Foundry source

| Concern | File |
|---|---|
| Skill/attack/damage rolls | `src/modules/rolls/cpr-rolls.js` |
| Modifier stacking | `src/modules/rolls/cpr-modifiers.js` |
| Damage/armor interaction | `src/modules/rolls/red-dmg-guard.js` |
| Character derived stats | `src/modules/actor/cpr-character.js` |
| Role ability ranks | `schema/role.json`, `src/packs/core/roles/*.yaml` |

Core mechanics used by the scaffold:

- Skill check: `1d10 + STAT + Skill + mods`
- Natural 10: roll one extra d10 and add (explodes once)
- Natural 1: subtract one extra d10
- Max HP: `10 + 5 × ceil((BODY + WILL) / 2)`
- Seriously Wounded: `ceil(maxHP / 2)`
- Humanity: `EMP × 10` at creation; cyberware subtracts
- Death Save: roll `1d10` under BODY when mortally wounded

---

## 6. App scaffold

See `../cyberpunk-red-app`. It is a static Vite + React + TypeScript app:

- Character header (handle, role, rank, stats)
- **Per-Role accent themes** — each Role repaints the shell; Solo keeps the
  original yellow/cyan scheme
- Derived stats (HP, wound state, humanity, death save)
- Searchable skills with stat + level + total, grouped by category
- Role abilities panel
- Equipment browser with **source-code badges** and filters by book
- Weapons/armor/cyberware/gear equipped lists
- Dice roller with exploding-crit handling and a roll log
- Save/load to localStorage + JSON import/export

Run it:

```powershell
cd ../cyberpunk-red-app
npm install
npm run dev
```

---

## 7. Quick link list

| Resource | URL |
|---|---|
| RTG Homebrew Content Policy | https://rtalsoriangames.com/homebrew-content-policy/ |
| RTG free downloads / DLC | https://rtalsoriangames.com/downloadable-content/ |
| RTG errata & FAQ | https://rtalsoriangames.com/errata/ |
| Foundry core repo (data) | https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-core |
| Foundry DLC repo (expansions) | https://gitlab.com/cyberpunk-red-team/fvtt-cyberpunk-red-dlc |
| Foundry package page | https://foundryvtt.com/packages/cyberpunk-red-core |
| Roll20 sheet repo | https://github.com/Roll20/roll20-character-sheets |
| Easy Mode (free) | https://www.drivethrurpg.com/en/product/409912/cyberpunk-red-easy-mode |
| Official Nexus | https://app.demiplane.com/nexus/cyberpunkred |
| Character-creator module (UX reference) | https://foundryvtt.com/packages/cyberpunk-red-wizards |
| Companion-app importer | https://foundryvtt.com/packages/cyberpunkred-importer |

---

## 8. Attribution

```
This app uses rules data derived from the Cyberpunk RED - Core and DLC systems
for Foundry VTT (https://gitlab.com/cyberpunk-red-team), whose code is licensed
GPL-3.0.

Cyberpunk RED is © R. Talsorian Games. This is unofficial content provided
under the Homebrew Content Policy of R. Talsorian Games and is not approved or
endorsed by RTG. This content references materials that are the property of
R. Talsorian Games and its licensees.
```
