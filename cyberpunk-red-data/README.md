# Cyberpunk RED data + character-sheet app

Research notes, a working **core + expansion** data pipeline, and a Vite/React
scaffold for a free character manager.

**Status**

- **1,684** catalog entries merged from two upstream repos and curated packs
- **1,568** tagged items; the remaining 116 are roll tables without a book source
- **58** tracked source records: 47 cataloged, 3 partial, 8 not cataloged yet
- **117** real roll tables (Foundry folder stubs and the empty "DV Generic"
  template are removed)
- **198** `installedItems.list` links, all resolving to catalog entries
  (26 install-tree children are promoted into the catalog)
- Book prose stripped by default, with a prose gate **and** a structural
  integrity gate to keep it out
- App scaffold in `../cyberpunk-red-app` (React + TypeScript + Vite, static)

**Provenance (10 Dec 2026).** Only official RTG material is cataloged: the
official Foundry modules plus records transcribed from `rtalsoriangames.com`
PDFs. IR4 (Studocu), IR5 (fandom), and Everyday Items (fandom) were removed;
their sections below are historical and no longer part of the catalog.

```
cyberpunk-red-data/
├─ README.md                  ← this file
├─ DATA-MODEL.md              ← TypeScript schema + rules notes
├─ scripts/
│  ├─ fetch-packs.ps1         ← downloads core + DLC YAML (~1.8 MB total)
│  ├─ convert-packs.ps1       ← merge, tag source codes, dedupe → JSON
│  ├─ verify-no-prose.ps1     ← gate: fails if book text is present
│  └─ verify-data.ps1         ← gate: IDs, install links, table links, counts
├─ data/
│  ├─ source-meta.json        ← curated taxonomy + missing official sources
│  ├─ curated/                ← stats-only additions for gaps (planned)
│  ├─ raw/core/packs/         ← 729 core YAML files (not committed)
│  ├─ raw/dlc/packs/          ← 881 expansion YAML files (not committed)
│  └─ cpr/
│     ├─ items.json           ← 1,609 normalized entries (compact JSON)
│     ├─ by-type/*.json       ← one file per type
│     ├─ roles.json           ← flat role + role-ability view
│     ├─ book-codes.json      ← code → book legend + taxonomy
│     └─ manifest.json        ← counts, provenance, coverage, gates
```

---

## Source taxonomy

`data/source-meta.json` is the curated source catalog. The converter merges it
into `book-codes.json` and `manifest.json` without changing `sourceCode` /
`sourceCodes`:

| Field | Meaning |
|---|---|
| `sourceType` | `core`, `expansion`, `compilation`, `bonus`, `dlc`, `accessory` |
| `isExpansion` | `true` only for paid standalone expansions |
| `era` | `2045` or `2077` (Edgerunners content is era-gated) |
| `status` | `cataloged`, `partial`, `not-cataloged`, `unclassified` |
| `hasItemData` | false for lore/deck/screen products with no item catalog |
| `parentCode` | bonus book → parent (`BCP` → `BLC`) |
| `line` | `interface-red`, `tales-of-the-red`, `12-days`, `elflines`, … |
| `count` / `appearsIn` | first-printing count / all-printing count |

The app groups source filters by category. Category filtering uses the
**primary** printing; the source-book filter matches any printing, so
“appeared in IR5” still works.

Missing official products are tracked rather than faked:

| Code | Product | Status |
|---|---|---|
| EMK / CWE | Edgerunners Mission Kit + Cyberware Enhancements | partial, 2077 era |
| NC45 | Night City 2045 | not cataloged (lore/NPC) |
| JSK / EZM | Jumpstart Kit / Easy Mode | not cataloged |
| DPK / NRD / TRD / GMS | Data Pack, Netrunning Deck, Trauma Deck, GM Screen | not cataloged |
| SPM | Single Player Mode | not cataloged |
| NCT | Night City Tarot | cataloged (table tagged) |

`manifest.json → sourceCoverage` is the machine-readable coverage report.

### Curated additions

`data/curated/*.json` contains stats-only records for official content the
upstream Foundry packs do not carry. **Only official RTG PDFs are accepted.**
`convert-packs.ps1` merges them, assigns stable `curated-*` IDs, and merges
reprints back into existing items.

| Pack | Records | Source |
|---|---:|---|
| YNB Your New Best Friend | 8 cyberpets | official PDF |
| ITU Invented Tech Upgrades | 18 | official PDF |
| ELM ELO: Magic Returns | 40 spells | official PDF |
| CWE Cyberware Enhancements | 9 | official PDF (2077 era) |
| EMK Edgerunners Mission Kit | 0 | metadata only |

**Removed 10 Dec 2026 for provenance:** IR4 (23 martial arts, Studocu),
IR5 (66 records, fandom), EVI (28 records, fandom). Those item types are no
longer present in the catalog; their source codes remain in the legend because
other official records cite them as reprints.

`cyberpet` and `spell` records now have mechanics (Pets and Spells tabs).
`martialArt`, `explosive`, `acpa`, `acpaFrame`, and `acpaShell` have no
official-sourced records and are not in the catalog.

---

## 1. Coverage

| Type | Count |
|---|---:|
| weapon | 295 |
| gear | 254 |
| cyberware | 231 |
| itemUpgrade | 197 |
| skill | 147 |
| rollTable (DV, lifepath, encounters, critical injuries) | 117 |
| ammo | 117 |
| clothing | 92 |
| armor | 67 |
| vehicle | 63 |
| drug | 53 |
| spell | 40 |
| criticalInjury | 32 |
| martialArt | 23 |
| cyberdeck | 18 |
| program | 15 |
| acpa | 10 |
| role | 10 |
| cyberpet | 8 |
| acpaShell | 5 |
| acpaFrame | 4 |
| explosive | 3 |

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

Counts in this table predate the 10 Dec provenance purge; use
`data/cpr/manifest.json` for current per-book numbers.

| Code | Book | Originals | Appears in |
|---|---|---:|---:|
| COR | Cyberpunk RED | 739 | 739 |
| BLC | Black Chrome | 214 | 214 |
| IR5 | Interface RED v5 | 66 | 182 |
| TGT | Toggle's Temple | 51 | 87 |
| ELM | Elflines Online: Magic Returns | 40 | 40 |
| MDC | Mixing Drinks - Changing Lives | 39 | 39 |
| ELT | Elflines Online - TCG | 30 | 30 |
| EVI | Everyday Items | 28 | 28 |
| MWU | Midnight with the Upload | 26 | 26 |
| VEM | 12 Days of Vehiclemas | 25 | 25 |
| CUT | 12 Days of Cutimas | 25 | 25 |
| IR4 | Interface RED v4 | 23 | 96 |
| BCP | Black Chrome+ | 22 | 22 |
| HRP | Hornet's Pharmacy | 20 | 20 |
| TSS | TotR - Street Stories | 20 | 20 |
| CTR | Collecting the Random | 20 | 20 |
| AGT | All About Agents | 20 | 20 |
| ELO | Elflines Online | 19 | 21 |
| ITU | Invented Tech Upgrades | 18 | 18 |
| SYW | Spinning Your Wheels | 17 | 17 |
| GQT | Going Quiet | 17 | 17 |
| WCG | Woodchipper's Garage | 17 | 17 |
| CYM | 12 Days of Cybermas | 16 | 16 |
| NCW | Night City Weather | 15 | 15 |
| GMT | Going Metal | 15 | 15 |
| RDM | 12 Days of Redmas | 15 | 15 |
| GER | 12 Days of Gearmas | 14 | 14 |
| GUN | 12 Days of Gunmas | 14 | 14 |
| MHC | Must Have Cyberware Deals | 13 | 13 |
| PNK | Dreaded Punknaught | 11 | 11 |
| ACL | Achievments & Lootboxes | 10 | 10 |
| CWE | Cyberpunk: Edgerunners - Cyberware Enhancements | 9 | 9 |
| CCH | Cargo Containers & Cube Hotels | 9 | 9 |
| YNB | Your New Best Friend | 8 | 14 |
| CCA | Corporate Conapts & Studio Apartments | 8 | 8 |
| DRN | All About Drones | 6 | 6 |
| SGP | Segotari Power | 6 | 9 |
| MIC | Micro Chrome | 4 | 4 |
| CHR | Chasing the Rabbit | 3 | 3 |
| EXO | Exotics of 2045 | 3 | 9 |
| DGD | Danger Gal Dossier | 2 | 36 |
| THX | Hope Reborn+ | 2 | 2 |
| CYC | Cyberchairs | 2 | 2 |
| THR | TotR - Hope Reborn | 2 | 7 |
| NCT | Night City Tarot | 1 | 1 |
| IR2 | Interface RED v2 | 1 | 29 |
| DGX | Danger Gal Dossier+ | 0 | 1 |
| IR3 | Interface RED v3 | 0 | 155 |
| IR1 | Interface RED v1 | 0 | 29 |

### Partial / missing sources

| Code | Product | Type | Status |
|---|---|---|---|
| DPK | Cyberpunk RED Data Pack | accessory | not cataloged |
| EZM | Cyberpunk RED Easy Mode | accessory | not cataloged |
| GMS | Cyberpunk RED GM Screen | accessory | not cataloged |
| JSK | Cyberpunk RED Jumpstart Kit | accessory | not cataloged |
| NC45 | Night City 2045 | expansion | not cataloged |
| NRD | Netrunning Deck | accessory | not cataloged |
| SPM | Single Player Mode | accessory | not cataloged |
| TRD | Trauma Deck | accessory | not cataloged |
| EMK | Cyberpunk: Edgerunners Mission Kit | expansion | partial |
| EVI | Everyday Items | dlc | partial |
| IR4 | Interface RED v4 | compilation | partial |

EVI and IR4 still appear in the legend because other official records cite them
as reprints, but neither has cataloged primary records after the 10 Dec purge.

Full machine-readable legend: `data/cpr/book-codes.json`
(`{ code, book, count, appearsIn, sourceType, era, status, … }`).
The curated source list is `data/source-meta.json`.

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
./scripts/verify-data.ps1          # IDs, install/table links, counts must PASS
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
- Source IDs are merged across reprints; genuine ID collisions get a stable
  suffix instead of being dropped.
- Install-tree children are promoted into the catalog and
  `installedItems.list` is rewritten from instance IDs to catalog IDs.
- Roll-table results are reduced to `{ range, weight, type, description, name,
  documentId }`; Foundry bookkeeping is removed.
- JSON is written as UTF-8 **without a BOM**, and input YAML is read with
  `-Encoding UTF8`. This keeps `Kevlar®` and book titles intact under Windows
  PowerShell 5.1 as well as PowerShell 7.
- Roll-table entries (lifepath, encounters, DV charts, critical injuries) are
  retained: the policy explicitly allows randomly generated content and tables.
- `verify-no-prose.ps1` fails the build if sentence-length prose appears
  outside roll tables, and enforces a wider 600-character cap inside them.
  Run it in CI.
- `verify-data.ps1` fails on duplicate IDs, dangling install/table links,
  count mismatches, folder stubs, and replacement characters.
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
