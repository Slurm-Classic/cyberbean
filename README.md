# Cyberbean

Working repository for **Night City Sheets**, an unofficial, free, static
character manager for use with **Cyberpunk RED**.

This is a two-part project:

> **Live:** <https://slurm-classic.github.io/cyberbean/>  
> **Repo:** <https://github.com/Slurm-Classic/cyberbean> (public)  
> See [`HANDOFF.md`](HANDOFF.md) for the current state and roadmap, and
> [`AGENTS.md`](AGENTS.md) for the subagent workflow this project is built with.

| Folder | What it is |
|---|---|
| [`cyberpunk-red-app/`](cyberpunk-red-app/) | Vite + React + TypeScript character sheet. Static, no backend; saves to `localStorage`. |
| [`cyberpunk-red-data/`](cyberpunk-red-data/) | PowerShell pipeline that downloads Foundry VTT compendium YAML, strips book prose, tags source books, and emits the JSON catalog the app reads. |

## Status snapshot (4 Dec 2026)

**Working**

- Production build passes (`npm run build`), TypeScript clean, 73 unit tests pass.
- 1,684 catalog entries from the core book and official expansions / DLC.
- **Official-source only:** records come from the official Foundry modules or
  `rtalsoriangames.com` PDFs. Fandom/Studocu packs were removed on 10 Dec.
- 58 tracked sources with expansion / compilation / bonus / free DLC labels,
  grouped filters, and a 2077-era flag; 1,568 items are source-tagged.
- Character sheet: stats, derived HP / Seriously Wounded / Death Save,
  permanent Humanity, current EMP, 147 skills with rolls, role rank + themes,
  gear browser with source-book badges, weapons/armor/cyberware/gear lists,
  dice log, critical injuries and death saves.
- Combat: damage resolves through armor with ablation and shields; range DVs
  are looked up from each weapon's DV table (autofire prefers its own table);
  ROF 2/3, autofire, suppressive fire, magazines, reloads, and ammo overrides.
- **Upgrades**: install owned `itemUpgrade` children into weapons, armor,
  cyberware, gear, and vehicles; slots and compatibility are enforced, and
  magazine/attack/SP/SDP/seat/speed/shield modifiers apply to effective items.
  Situational modifiers are skipped until a toggle exists.
- **Inventory state**: stow/equip toggles for typed inventory; ammo is counted
  in boxes with loose-round tracking. Reloads consume the selected ammo and
  report out-of-ammo. Basic ammo remains unlimited in this build.
- **Role abilities**: all 10 roles now have structured rank data; Exec, Lawman,
  Media, Netrunner, Nomad, and Rockerboy use curated policy-safe rank bands and
  rank-roll modes.
- **Spells (Elflines Online)**: 40 official spells; casting rolls INT + Magic +
  1d10 against a manual range DV, pays the spell's HP cost, and supports the
  enhanced form where the data has one.
- **Cyberpets**: 8 official pets with their printed HP, Seriously Wounded,
  Death Save, armor, attributes, attacks, and skills; damage is tracked per pet
  and attacks roll 1d10 + Combat Number against a manual DV.
- **Robustness**: error boundary, unload/visibility autosave flush, storage
  quota banner, export-all backup, stricter imports, duplicate-ID remapping.
- Live at <https://slurm-classic.github.io/cyberbean/> (public repo); the
  deploy runbook is in [`DEPLOY.md`](DEPLOY.md).
- Typed, counted inventory for gear, clothing, ammo, vehicles, drugs, decks,
  programs, and upgrades; legacy `gear[]` saves migrate automatically.
- **2077-inspired visual theme**: Rajdhani/Orbitron UI faces, original
  game-inspired tab and Role icons, an original neon skyline backdrop, angular
  panels, caution stripes, and scanlines.
- Multiple characters, autosave, JSON import/export, per-Role accent themes.
- Data pipeline produces valid, compact UTF-8 JSON; prose and structural gates
  pass (unique IDs, resolved install links, clean roll tables, 44 book codes).

**Known gaps / where it stopped**

- Vehicle/deck/netrunning mechanics are partial; ACPA is still catalog-only.
- Basic ammo is unlimited; only special ammo is consumed from inventory.
- Weapon/cyberware upgrade modifiers are applied for the common numeric keys;
  exotic/situational modifiers still need a toggle.
- Spell range DVs and pet attack DVs are entered manually; those tables are not
  in the catalog.
- All ten roles have structured ability data.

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
./scripts/verify-data.ps1
```

Then copy `data/cpr/items.json` and `data/cpr/book-codes.json` into
`../cyberpunk-red-app/public/data/`.

## Licensing

App code is free to license as you like. Game content is Â© R. Talsorian Games
and used under their
[Homebrew Content Policy](https://rtalsoriangames.com/homebrew-content-policy/):
free distribution is allowed, selling is not, and book text may not be
reproduced. This project is unofficial and is not approved or endorsed by RTG.
Do not use RTG logos, art, or trade dress.

Rules data is derived from the Cyberpunk RED Core and DLC systems for Foundry
VTT, whose code is GPL-3.0.

The UI icons and backdrop are original SVG artwork created for this project;
no Cyberpunk 2077/CD Projekt Red art or textures are bundled. The Rajdhani and
Orbitron fonts are SIL Open Font License. See
[`cyberpunk-red-app/ASSETS.md`](cyberpunk-red-app/ASSETS.md).
