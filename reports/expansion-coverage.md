# Cyberpunk RED expansion coverage — Phase 1

**Prepared:** 3 December 2026  
**Scope:** stats-only curated candidate pack for the official content missing or
partial in the current catalog.  
**Hard constraints followed:** no edits to existing app or data files; new files
only under `cyberpunk-red-data/data/curated/` and `reports/`; official
R. Talsorian Games content only; no third-party/homebrew content; no invented
values; no book prose.

> These are **candidate** files. They are not merged into
> `data/cpr/items.json`, `data/cpr/book-codes.json`, or the app.

> **Status 10 Dec 2026:** IR4, IR5, and EVI were removed from the catalog
> because their records were sourced from Studocu/fandom rather than official
> RTG material. The sections below document that historical work and are not
> part of the current catalog (1,684 items). Only official Foundry data and
> `rtalsoriangames.com` PDFs are accepted now.

---

## 1. Summary

| Pack | Code | Expected | Included | Full stats | Partial | Confidence | Proposed status |
|---|---|---:|---:|---:|---:|---|---|
| Interface RED v4 - Cyberfists of Fury | IR4 | 23 | 23 | 17 | 6 | high for 17; medium for Drunken Fist; low for 5 | partial |
| Interface RED v5 — Solo of Fortune 2045 | IR5 | 66 | 66 | 66 | 0 | medium | cataloged |
| Your New Best Friend | YNB | 8 | 8 | 8 | 0 | high | cataloged |
| Invented Tech Upgrades | ITU | 18 | 18 | 18 | 0 | high | cataloged |
| Everyday Items | EVI | 28 | 28 | 0 | 28 | medium | partial |
| Elflines Online: Magic Returns | ELM | 40 | 40 | 40 | 0 | high | cataloged |
| Edgerunners — Cyberware Enhancements | CWE | 9 | 9 | 9 | 0 | high | cataloged |
| Edgerunners Mission Kit | EMK | not public | 0 | 0 | 0 | n/a | partial / metadata-only |
| Metadata-only sources | 8 records | 8 | 8 | 0 | 0 | n/a | not-cataloged / metadata-only |

Total item records: **192** (23 + 66 + 8 + 18 + 28 + 40 + 9).  
Plus **8** metadata-only source records in `data/curated/source-meta.json`.

### Confidence meanings

- **high** — extracted directly from an official RTG PDF whose text is available.
- **medium** — compiled from a per-item stat block and explicit book/page citation
  on the Cyberpunk Wiki, with no official PDF available for a line-by-line check.
- **low** — official item/form is confirmed, but the stats are not publicly
  available. Fields are deliberately `null` or marked partial.

---

## 2. Pack details

### 2.1 IR4 — Cyberfists of Fury

**File:** `cyberpunk-red-data/data/curated/IR4.json`  
**Official product:** <https://www.drivethrurpg.com/en/product/521632/interface-red-volume-4>  
**Stat source:** public preview text of the article (Studocu copy), plus the
official RTG table of contents and the Interface RED v4 product page.

- The article is confirmed to add **23 Martial Arts forms**, each with two
  Special Moves.
- **17 forms** have both moves complete (names, requirements, DVs, and effects).
- **Drunken Fist** has its first move complete; the resolution text of **Lucky
  Stumble** is cut off in the public preview.
- **5 forms are name-only in this pass:** Gun Fu, Jujutsu, Multiarm Melee,
  Panzerfaust, Silat.
- Exact per-form page numbers are **not** in the public preview. The article
  begins at IR4 p.73; the records therefore use `page: null` with a `pageNote`.

What is missing for the five partial forms, exactly:

1. Both Special Move names.
2. Both requirements.
3. Both DVs (or “opposed” resolution).
4. Both effects.
5. The exact page within IR4 pp.73–84.

Do not infer Panzerfaust from Cyberpunk 2020 or older editions; those are
different rules. Do not fill Jujutsu/Silat/Gun Fu/Multiarm Melee from homebrew.

### 2.2 IR5 — Solo of Fortune 2045

**File:** `cyberpunk-red-data/data/curated/IR5.json`  
**Official product:** <https://www.drivethrurpg.com/en/product/554376/interface-red-volume-5>  
**Stat source:** Cyberpunk Wiki per-item infoboxes and overview text, each with
an explicit `Interface RED #5` page citation. No official PDF was available.

Breakdown:

| Type | Count | Notes |
|---|---:|---|
| weapon | 13 | 12 guns + the Stickybomb Launcher |
| itemUpgrade | 8 | weapon attachments, not vehicle upgrades |
| ammo | 9 | 7 new + Arrowhypo and Airburst reprints |
| explosive | 3 | C9 Charge, C9 Kill Switch, Mini C9 Charge |
| gear | 3 | Authorization Handshake Port, Thermal Decoy, Multihypo |
| drug | 8 | combat chemistry / neurotoxins |
| armor | 3 | Light, Hybrid, Heavy Metalgear |
| acpaFrame | 4 | Salvaged, Sigma, Beta, Omega |
| acpaShell | 5 | Salvaged, Light, Hybrid, Metalgear, Heavy |
| acpa | 10 | complete suits with frame, shell, HP/SP/BODY, equipment |

Coverage notes:

- All 66 entries have name, type, `sourceCode: IR5`, page citation (except two
  reprints), price where the source gives one, and structured key stats.
- **Light Metalgear** is a reprint from *12 Days of REDmas*; the checked wiki
  source gives no IR5 page. Same for **Arrowhypo Ammunition** (reprint from
  *REDSD*). Both use `page: null` and a `pageNote`.
- ACPA values were cross-checked against the frame/shell pages and the suit
  pages; for example, Neo Guardian = Sigma frame + Light Metalgear shell,
  25 HP, SP16, BODY12, −1 DEX.
- Prices are market prices in eb; availability categories are copied only where
  the source states one.
- This is a **medium-confidence** pack because it relies on the wiki’s
  transcription of the paid book. A PDF pass should be done before publishing.

### 2.3 YNB — Your New Best Friend

**File:** `cyberpunk-red-data/data/curated/YNB.json`  
**Official free PDF:** <https://rtalsoriangames.com/wp-content/uploads/2024/10/RTG-CPR-DLC-YourNewBestFriendv1.1.pdf>  
**Pages:** 4–11.

All **8 cyberpets** are present with full stat blocks:

| Pet | Price | Lifestyle | Slots | Level | HP | SP |
|---|---:|---|---:|---|---:|---:|
| Datarabbit | 1,000eb | Generic Prepak | 2 | Mook | 10 | 11 |
| Forever Turtle | 2,000eb | Good Prepak | 2 | Hardened Mook | 15 | 11 |
| Neon Newt | 2,000eb | Good Prepak | 1 | Hardened Mook | 20 | — |
| Obsidian Ocelot | 4,000eb | Fresh Food | 3 | Hardened Lieutenant | 40 | 12 |
| Cyberbear | 20,000eb | Fresh Food ×2 | 3 | Mini-Boss | 55 | 13 |
| Cyberboa | 4,000eb | Fresh Food | 3 | Hardened Lieutenant | 40 | 12 |
| Cyberrat | 1,000eb | Generic Prepak | 2 | Mook | 10 | 7 |
| Cyberwolf | 4,000eb | Good Prepak | 3 | Hardened Lieutenant | 40 | 11 |

Each record includes attributes, attacks (Combat Number/ROF/damage), armor,
skill bases, abilities, and base cyberware. The 7 reprinted cyberware items on
p.12 were deliberately **not** duplicated; they belong to Black Chrome / IR2 /
IR3 / Micro Chrome and can be cataloged once there.

### 2.4 ITU — Invented Tech Upgrades

**File:** `cyberpunk-red-data/data/curated/ITU.json`  
**Official free PDF:** <https://rtalsoriangames.com/wp-content/uploads/2026/03/RTG-CPR-DLC-InventedTechUpgradesv1.1.pdf>  
**Pages:** 5–9.

All **18** example upgrades (6 Techs × 3) are present with:

- Upgrade DV.
- Cost #1 and Cost #2.
- Inventing Tech.
- Thermometer category.
- A short mechanical effect.

Important price semantics: `price` in this file is **Cost #2 materials only**.
Cost #1 (materials equal to the item being upgraded) and the optional 50% labor
fee are recorded in `stats.cost1` and the price note.

### 2.5 EVI — Everyday Items

**File:** `cyberpunk-red-data/data/curated/EVI.json`  
**Official product:** <https://talsorianstore.com/collections/digital-products-pdfs/products/everyday-items-cyberpunk-red-november-2026>  
**Contents table:** <https://cyberpunk.fandom.com/wiki/Everyday_Items>

All **28 table entries** are present with name, item type, price/category, and
page (pp.3–6).

**This is deliberately partial.** The official PDF was not downloaded (the
store now gates free DLC through checkout), so the mechanical text for most
entries is **not cataloged**. Missing items include:

- Maintenance and repair rules (gun cleaning kit, armor patch kit, SpeedFill).
- Concealment/observation rules (DataTel Treasure, Kiroshi Multiscope, trode set).
- Temporary skill modifiers and special uses (bungee cord, foambag, hammock,
  portable stove, generator, newsdeck, flopscreen, holotank).
- The exact wording of any effect not visible in the contents table.

Prices/types/pages are usable now; effects should be treated as “unknown” until
the PDF is read. The publisher’s announcement says “21 new items”; the official
contents table lists 28 lines because it includes variants (generic vs.
Biotechnica cigarettes, sizes, etc.). The pack follows the table.

### 2.6 ELM — Elflines Online: Magic Returns

**File:** `cyberpunk-red-data/data/curated/ELM.json`  
**Official free PDF:** <https://rtalsoriangames.com/wp-content/uploads/2025/05/RTG-CPR-DLC-ELOMagicReturns.pdf>

All **40 spells** from the official spell table are present. Each record carries
both a **Standard** and an **Enhanced** stat block:

- Range type.
- HP Cost.
- Damage.
- Elementality.
- Controlled effect tags (not book prose).
- Standard page and, where different, enhanced page.

Additional rules captured in the records: Magic is an INT skill; casting is
INT + Magic + 1d10 vs the range DV; an elf knows at most 3 spells from a
Spellstone; Spellstones cost 10eb each or 80eb for 10 and are untradable.
The Miasmelf/Breach subsystem, the 40 dungeon prompts, and the elemental-injury
tables are **rules**, not item records, and are not itemized here.

### 2.7 CWE — Edgerunners Mission Kit: Cyberware Enhancements

**File:** `cyberpunk-red-data/data/curated/CWE.json`  
**Official free PDF:** <https://rtalsoriangames.com/wp-content/uploads/2024/08/RTG-CX-CyberwareEnhancements.pdf>  
**Pages:** 2–3. **Era: 2077.**

All **9** enhancements are present:

| Host | Enhancements |
|---|---|
| Gorilla Arms | Hydraulic Ram, Pneumatic Actuation, Tungsten Reinforcement |
| Mantis Blades | Double-Edged, Monomolecular Edge, Streamlined |
| Monowire | Barbed Line, Electroshock, Thermal-Bladed |

Rules encoded: one Enhancement per piece of cyberware; only installed cyberware;
install/uninstall by a Tech in 1 hour with no Skill Check; does not count as an
Upgrade for Maker Role Ability purposes.

**Kept separate from all 2045 packs.** Do not merge these records into IR4/IR5
or the core 2045 catalog without an era field and app-side filtering.

### 2.8 EMK — Edgerunners Mission Kit

**File:** `cyberpunk-red-data/data/curated/EMK.json`  
**Official page:** <https://rtalsoriangames.com/cyberpunk-edgerunners-mission-kit/>

The core Mission Kit is a paid boxed set and its 2077 item stat blocks are not
publicly cataloged. This file is therefore **metadata-only**:

- `items: []`.
- `coverage.missing`: all core EMK item stat blocks; 2077 weapons/cyberware not
  covered by CWE.
- The free **CWE** DLC is cataloged separately in `CWE.json`.

Do not treat `EMK.json` as a complete 2077 catalog.

---

## 3. Metadata-only source proposals

**Candidate file:** `cyberpunk-red-data/data/curated/source-meta.json`  
The existing `data/source-meta.json` already contains provisional records for
these codes; it was **not edited**. The candidate file proposes status updates
and `collects` values.

| Code | Title | sourceType | Era | Status | hasItemData | parentCode | line | collects |
|---|---|---|---|---|---|---|---:|---|
| NC45 | Night City 2045 | expansion | 2045 | metadata-only | false | — | sourcebook | — |
| JSK | Cyberpunk RED Jumpstart Kit | accessory | 2045 | not-cataloged | true | — | starter | — |
| DPK | Cyberpunk RED Data Pack | accessory | 2045 | metadata-only | false | — | accessory | — |
| NRD | Netrunning Deck | accessory | 2045 | metadata-only | false | — | accessory | — |
| TRD | Trauma Deck | accessory | 2045 | metadata-only | false | — | accessory | — |
| EZM | Cyberpunk RED Easy Mode | accessory | 2045 | metadata-only | false | — | starter | — |
| SPM | Single Player Mode | accessory | 2045 | metadata-only | false | — | rules | — |
| GMS | Cyberpunk RED GM Screen | accessory | 2045 | metadata-only | false | — | accessory | — |

Notes:

- **NC45** is a 312-page district sourcebook (April/June 2026). It is lore,
  gangs, NPCs, maps, and locations; no gear catalog is proposed here.
- **JSK** has starter rules and pregens, but its simplified gear is not the same
  as core RED. It is left not-cataloged to avoid mixing incompatible stats.
- **DPK** is maps, encounter tables, character sheets, and screamsheets.
- **NRD** is 16 Program / 30 Black ICE / 3 Demon / 11 Floor cards; these are
  duplicates of core program/Black ICE data, not new item records.
- **TRD** is Critical Injury/Wound State cards.
- **EZM** is a free streamlined intro with five pregens.
- **SPM** is the GM-less/solo rules book (106 pages).
- **GMS** is the GM screen reference panels.

The candidate also proposes status changes for the content packs:

| Code | Candidate status | Why |
|---|---|---|
| IR4 | partial | 17 full forms, 5 missing, Drunken Fist one move truncated |
| IR5 | cataloged | 66/66 items, medium-confidence secondary source |
| YNB | cataloged | 8/8 from official PDF |
| ITU | cataloged | 18/18 from official PDF |
| EVI | partial | 28/28 prices/types, effects missing |
| ELM | cataloged | 40/40 spells from official PDF |
| EMK | partial | core kit not cataloged; only CWE |
| CWE | cataloged | 9/9 from official PDF |

Proposed `collects` for the compilation packs:

- **IR4** collects `HRP`, `BCP`, `ACL`, `PNK`, `CCA`, `GER` (plus non-coded
  Stickball and Halloween Screamsheets content).
- **IR5** collects `CHR`, `AGT`, `TGT`, `YNB`, `RDM` (plus non-coded Breaking
  Your Stuff, Did Someone Say Murder?, and Screamsheet Generator content).

**Book-code candidate:** `data/curated/book-codes-additions.json` proposes
`IR4` / `IR5` / `YNB` count updates and new codes for `ITU`, `EVI`, `ELM`,
`EMK`, `CWE`, `NC45`, `JSK`, `DPK`, `NRD`, `TRD`, `EZM`, `SPM`, `GMS`.
`data/cpr/book-codes.json` was not edited; the existing file still shows
`IR4`/`IR5`/`YNB` with `count: 0`.

---

## 4. Verification and confidence

### What was verified directly

- YNB: official v1.1 PDF, 12 pages, full stat blocks on pp.4–11.
- ITU: official v1.1 PDF, 9 pages, all 18 upgrades on pp.5–9.
- ELM: official PDF, 42 pages, 40 spells with Standard/Enhanced blocks.
- CWE: official PDF, 3 pages, all 9 enhancements on pp.2–3.
- EVI: official contents table (28 rows) and publisher announcement.
- IR4: official 23-form list, product page, and public article preview for 18
  forms (17 complete plus Drunken Fist partial).
- IR5: official 66-item contents list and per-item wiki stat blocks with
  explicit IR5 page citations.
- Metadata sources: official product pages and wiki publication data.

### What was not verified

- IR4’s five missing forms and Drunken Fist’s Lucky Stumble resolution.
- Exact IR4 per-form page numbers.
- IR5 values against the paid PDF (secondary source only).
- EVI mechanical effect text.
- EMK core 2077 item stats.

### Subagents

No subagent/spawn tool was available in this runtime, so the work was done as a
single delivery manager. Independent verification was performed by cross-checking
two or more sources where possible (official PDF + official product page, or
wiki stat block + explicit page citation). No second agent edited any file.

---

## 5. Blockers and recommended next actions

1. **Obtain the paid IR4 PDF.** Fill Gun Fu, Jujutsu, Multiarm Melee, Panzerfaust,
   and Silat; complete Drunken Fist’s Lucky Stumble; add exact page numbers.
2. **Obtain the paid IR5 PDF.** Re-verify all 66 stat blocks and add the missing
   page citations for Light Metalgear and Arrowhypo Ammunition.
3. **Obtain the Everyday Items PDF** (free via TalsorianStore checkout). Add the
   mechanical effects that are currently marked partial.
4. **Obtain the Edgerunners Mission Kit** if 2077-era core items are in scope.
   Otherwise keep `EMK.json` metadata-only and use `CWE.json` for the 9
   enhancements.
5. **Decide the app-side mapping.** The candidate files use `martialArt`,
   `cyberpet`, `spell`, `acpa`, `acpaFrame`, `acpaShell`, and
   `cyberwareEnhancement` types that the current app does not yet render. Do not
   merge into `items.json` until the app schema and filters support them.
6. **Reconcile source-meta.** The candidate `source-meta.json` includes
   `curatedPack` and `notes` fields; decide whether to adopt those fields and the
   proposed statuses in the pipeline.

---

## 6. Files delivered

| Path | Purpose |
|---|---|
| `cyberpunk-red-data/data/curated/IR4.json` | 23 martial arts forms (17 full, 6 partial) |
| `cyberpunk-red-data/data/curated/IR5.json` | 66 Solo of Fortune 2045 items |
| `cyberpunk-red-data/data/curated/YNB.json` | 8 cyberpets |
| `cyberpunk-red-data/data/curated/ITU.json` | 18 Invented Tech Upgrades |
| `cyberpunk-red-data/data/curated/EVI.json` | 28 Everyday Items (price/type/page) |
| `cyberpunk-red-data/data/curated/ELM.json` | 40 spells with Standard/Enhanced blocks |
| `cyberpunk-red-data/data/curated/CWE.json` | 9 Cyberware Enhancements (2077) |
| `cyberpunk-red-data/data/curated/EMK.json` | Metadata-only Mission Kit record |
| `cyberpunk-red-data/data/curated/source-meta.json` | 16 proposed source-meta records |
| `cyberpunk-red-data/data/curated/book-codes-additions.json` | 16 proposed book-code additions/updates |
| `reports/expansion-coverage.md` | This report |

No existing app or data file was edited. The curated files are candidates and
should be reviewed before any merge.
