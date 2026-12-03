# Cyberbean

Working repository for **Night City Sheets**, an unofficial, free, static
character manager for use with **Cyberpunk RED**.

This is a two-part project:

| Folder | What it is |
|---|---|
| [`cyberpunk-red-app/`](cyberpunk-red-app/) | Vite + React + TypeScript character sheet. Static, no backend; saves to `localStorage`. |
| [`cyberpunk-red-data/`](cyberpunk-red-data/) | PowerShell pipeline that downloads Foundry VTT compendium YAML, strips book prose, tags source books, and emits the JSON catalog the app reads. |

## Status snapshot (2 Dec 2026)

**Working**

- Production build passes (`npm run build`), TypeScript clean.
- 1,591 catalog entries from the core book and 30+ expansions / DLC.
- Character sheet: stats, derived HP / Seriously Wounded / Death Save,
  Humanity, 147 skills with rolls, role rank + themes, gear browser with
  source-book badges, weapons/armor/cyberware/gear lists, dice log.
- Multiple characters, autosave, JSON import/export, per-Role accent themes.
- Data pipeline produces valid JSON and the current dataset has no prose
  leakage (checked manually while the CI script is repaired).

**Known gaps / where it stopped**

- Humanity loss is recomputed from currently-installed cyberware, so removing
  chrome restores Humanity; current EMP is displayed but not used for rolls.
- Wound penalties, death saves, and critical injuries are not applied.
- Combat rolls dice but does not resolve damage through armor.
- ROF 2/3, autofire, suppressive fire, magazines, ammo, and weapon upgrades
  are not wired.
- Inventory is collapsed into `gear[]`; vehicles, drugs, decks, programs,
  clothing, ammo, and upgrades have no mechanics.
- Six of ten roles have no structured ability data.
- Data pipeline: broken dedupe loses one item and some reprint codes;
  213/213 `installedItems.list` references dangle; 8 folder stubs are emitted
  as roll tables; `verify-no-prose.ps1` fails under Windows PowerShell 5.1.

See the README inside each folder for details.

## Run the app

Requires Node 18+ (20+ recommended).

```powershell
cd cyberpunk-red-app
npm install
npm run dev        # http://localhost:5173
```

Production build:

```powershell
npm run build      # type-check, then emit dist/
npm run preview
```

## Rebuild the data

`cyberpunk-red-data/data/raw/` is intentionally **not committed** (it is
upstream book content). Fetch it, then convert and verify:

```powershell
cd cyberpunk-red-data
./scripts/fetch-packs.ps1
./scripts/convert-packs.ps1
./scripts/verify-no-prose.ps1
```

Then copy `data/cpr/items.json` and `data/cpr/book-codes.json` into
`../cyberpunk-red-app/public/data/`.

## Licensing

App code is free to license as you like. Game content is © R. Talsorian Games
and used under their
[Homebrew Content Policy](https://rtalsoriangames.com/homebrew-content-policy/):
free distribution is allowed, selling is not, and book text may not be
reproduced. This project is unofficial and is not approved or endorsed by RTG.
Do not use RTG logos, art, or trade dress.

Rules data is derived from the Cyberpunk RED Core and DLC systems for Foundry
VTT, whose code is GPL-3.0.
