# Handoff — resume here

Last updated: **4 December 2026, ~03:15**
Live: <https://slurm-classic.github.io/cyberbean/>
Repo: <https://github.com/Slurm-Classic/cyberbean> (public, branch `main`)
Latest code commit: `d9c0c46` — cleanup pass (docs commits may sit on top)

This file is the fastest way back in. Read it, then [`AGENTS.md`](AGENTS.md)
(project rules) and the folder READMEs. `AGENTS.md` encodes the subagent rules;
they are not optional.

---

## 60-second version

- The app is **live and public** at the URL above, deployed by GitHub Actions
  on every push to `main` (tests + build run before publish).
- Current verification: **66/66 tests**, clean `tsc`, clean `vite build`,
  **1,801 items / 58 sources / 117 tables / 44 book codes**.
- Artwork is **original SVG**; no Cyberpunk 2077/CDPR assets are in the repo.
- The custom domain `cyber.b3-4n.xyz` is **not live**. It is blocked on
  Cloudflare/roberto auth — see [`DEPLOY.md`](DEPLOY.md).
- Work is done with **subagents**. Start with `sheet-tests`, then the specialist
  that matches the job. Do not burn main-context tokens reading whole files.
- **Next up: CSS consolidation.** A full, resumable plan is in
  [Next up — CSS consolidation](#next-up--css-consolidation-resume-here).

---

## Subagent workflow — mandatory

The main agent plans, reviews, and integrates. Subagents read, run, and do
mechanical edits. This keeps the main context small and makes verification
repeatable.

### Roster

| Agent | Model | Use it for | Mode |
|---|---|---|---|
| `sheet-tests` | Robot 1X (local) | `tsc --noEmit`, `npm test`, `npm run build` | read-only |
| `data-gates` | Robot 1X (local) | `verify-data.ps1`, `verify-no-prose.ps1`, app/data hash sync | read-only |
| `lib-reviewer` | Robot 1X Deep | review named `.ts`/`.tsx` files or a diff | read-only |
| `css-doctor` | Robot 1X Deep | duplicate selectors / cascade merge plan for `styles.css` | read-only |
| `digest` | qwen-worker:9b (local) | compress a big file, log, or transcript before it reaches main context | read-only |
| `explore` | hosted | "where is X", "how does Y work" repo questions | read-only |
| `general` | hosted | multi-step research that cannot be split | read-only-ish |
| `Robot 1X` / `Robot 1X Deep` | local | one-off work not covered above | — |

Definitions live in [`.opencode/agents/`](.opencode/agents/). Add a new agent by
dropping a Markdown file there (frontmatter: `description`, `mode: subagent`,
`model`, optional `steps`, `permissions`).

### Rules

1. **One task per subagent.** One sentence, exact paths, one proof command.
2. **Always ask for the final line**: `RESULT: …` or `UNVERIFIED: …`.
3. **Do not redo the task.** Only re-run it if the reply says `UNVERIFIED`.
4. **Batch local jobs.** `OLLAMA_MAX_LOADED_MODELS=2` is set, but the 16 GB
   GPU and 10–12 GB models mean only one is ever resident (Ollama evicts to
   make room). Queue all Robot 1X work together, then all Robot 1X Deep work.
5. **Escalate deliberately.** Robot 1X first; Deep only when 1X got a hard
   reasoning/debugging problem wrong.
6. **Never delegate** product decisions, licensing calls, ambiguous
   requirements, or repo-wide design changes.

### Prompt template

```text
Task: <one sentence>
Files: <exact paths, nothing else>
Do: <command to run or edit to make>
Proof: <command that must pass>
Reply: RESULT: PASS/FAIL, then only the failing output.
```

### Worked examples

Verify a slice before committing (one local model load):

```text
Use sheet-tests to verify the app after the role-emblem change.
```

Refresh data + confirm the app copy (same model, queue it next):

```text
Use data-gates to run the gates and compare the app's items.json hash.
```

Audit a refactor you are unsure about:

```text
Use lib-reviewer on C:\...\cyberpunk-red-app\src\lib\rules.ts and
C:\...\cyberpunk-red-app\src\lib\character.ts. Look for behaviour regressions
and duplicated helpers. Max 10 findings, SAFE/RISKY, RESULT: line.
```

Plan the CSS cleanup without editing:

```text
Use css-doctor on C:\...\cyberpunk-red-app\src\styles.css. Return a merge plan
with SAFE TO DELETE / KEEP per selector.
```

Cheap mechanical work (renames, exact-string edits, one-file changes) can go to
the global **Robot 1X** directly; it is the fastest option and keeps the main
context clean.

### Context hygiene

- Route any source larger than ~500 lines through `digest` first, then work from
  the digest. This is cheaper than reading it into the main context.
- `digest` runs on `qwen-worker:9b` (6.6 GB), which **cannot coexist** with
  Robot 1X (10.9 GB) on the 16 GB card. Use it between local subagent runs, not
  during one.
- Compaction is deliberately left on the free hosted session model
  (`deepseek-v4.1-flash-free`); a 1–3 B sidecar cannot ingest a full session
  without truncating it. `compaction.background` is `false` to avoid speculative
  summaries that are never used.

---

## Current state

| Check | Result | Last run |
|---|---|---|
| `npm test` | 66 passed / 7 files | 8 Dec |
| `npx tsc --noEmit` | clean | 4 Dec |
| `npm run build` | passes (~298 kB JS, 32 kB CSS) | 4 Dec |
| `verify-data.ps1` | PASS — 1,801 items, 117 tables, 198 install refs | 4 Dec |
| `verify-no-prose.ps1` | PASS | 4 Dec |
| Catalog | 1,801 items · 1,685 tagged · 116 untagged · 58 sources | 4 Dec |
| Live site | 200 OK, catalog loads, empty console | 4 Dec |
| Deploy | GitHub Pages workflow, green | 4 Dec |
| Context tooling | `digest` agent on qwen-worker:9b; `compaction.background=false` | 4 Dec |
| CSS slice 1 | Typography duplicates consolidated; 1,781 → 1,695 lines; 0 computed diffs | 8 Dec |
| CSS slice 2 | Standalone theme/structure overrides merged; 1,695 → 1,648 lines; 0 computed diffs | 8 Dec |
| Spells | Elflines Online casting: 40 spells, INT + Magic + 1d10, HP cost, enhanced forms, manual DV | 8 Dec |

The 4 Dec rows were produced by the `sheet-tests` and `data-gates` subagents.
Re-run those two after any change rather than verifying by hand.

---

## Architecture map

```text
cyberbean/
├─ AGENTS.md                  project rules + subagent contract
├─ HANDOFF.md                 this file
├─ DEPLOY.md                  Pages/Netlify/Cloudflare + custom-domain blocker
├─ .opencode/agents/          project subagent definitions
├─ .github/workflows/deploy.yml   tests + build + Pages deploy on push to main
├─ reports/                   curated source metadata + expansion coverage
├─ cyberpunk-red-app/
│  ├─ src/App.tsx             tab shell, character state, roll dispatch (721 lines)
│  ├─ src/components/         Sheet panels, GearBrowser, CombatPanel, menus
│  │  ├─ RoleEmblem.tsx       10 inline role emblems (currentColor)
│  │  └─ RoleIcon.tsx         thin wrapper over RoleEmblem
│  ├─ src/lib/
│  │  ├─ character.ts         mutations: add/remove, damage, reloads (499)
│  │  ├─ rules.ts             dice, derived stats, DVs, armor (430)
│  │  ├─ storage.ts           localStorage, normalize, import/export
│  │  └─ upgrades.ts          installed-item modifiers
│  ├─ src/data/               catalog loader, role themes/abilities/notes
│  ├─ src/styles.css          3-layer cascade: base → HUD theme → readability
│  ├─ public/data/            items.json + book-codes.json (committed for Pages)
│  └─ ASSETS.md               art provenance + font licences
└─ cyberpunk-red-data/
   ├─ scripts/                fetch-packs, convert-packs, verify-data, verify-no-prose
   └─ data/cpr/               generated catalog (items.json, by-type/, ...)
```

---

## Commands

### App

```powershell
cd cyberpunk-red-app
npm install
npm run dev -- --port 5174     # http://127.0.0.1:5174
npm test
npm run build                  # tsc --noEmit && vite build
```

### Data (PowerShell policy is Restricted)

```powershell
cd cyberpunk-red-data
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-data.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-no-prose.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\convert-packs.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\fetch-packs.ps1   # upstream, slow
```

Copy generated data into the app (only when the gates pass):

```powershell
Copy-Item .\data\cpr\items.json ..\cyberpunk-red-app\public\data\items.json -Force
Copy-Item .\data\cpr\book-codes.json ..\cyberpunk-red-app\public\data\book-codes.json -Force
```

### Deploy / rollback

```powershell
cd ..
git push                                   # triggers Pages deploy
gh run list --limit 3
gh run watch <run-id> --exit-status        # wait for green
```

Rollback a bad deploy by reverting the offending commit and pushing; the
workflow redeploys `main`. There is no server to roll back.

---

## Definition of done

1. `sheet-tests` → `RESULT: PASS`
2. `data-gates` → `RESULT: PASS` (only when data changed)
3. Browser smoke test at `http://127.0.0.1:5174` with an empty console
4. `HANDOFF.md` status/verification updated; `DEPLOY.md` updated if deploy changed
5. Commit message states the change and why

---

## Known tech debt (ranked)

1. **CSS cascade (resolved 8 Dec).** Slices 1 and 2 consolidated the duplicated
   typography and standalone theme/structure blocks: 1,781 → 1,648 lines, zero
   computed differences. Only shared selector groups remain, and each of those is
   a single rule — see the CSS section for the do-not-touch list.
2. **`App.tsx` size.** 721 lines, mostly handler functions. Extracting a
   `useCharacterActions()` hook would trim it; no bug justifies it yet.
3. **`items.json` tracked twice** (~1.7 MB each). A CI copy step from
   `cyberpunk-red-data/data/cpr/` would remove one copy. Changes the deploy flow.
4. **14 exported types flagged by `knip`** (`CheckResult`, `ReloadResult`, …).
   Kept as module contracts; harmless.

---

## Next up — CSS consolidation (resume here)

**Status:** **slice 1 complete 8 Dec 2026; slice 2 complete 8 Dec 2026.** All
standalone duplicate blocks are consolidated; the file is **1,648 lines** (down
from 1,781). Four shared selector groups are left intact on purpose. Nothing is
broken.

**Slice 1 result:** 17 selectors now have a single rule each; 0 computed-style
differences across Sheet / Skills / Gear / Combat / Dice vs the original CSS at
the same viewport.

**Slice 2 result:** 12 theme/structure blocks merged (`.save-dot`,
`.menu summary`, `.menu-body`, `.char-header`, `.hp-fill`, `.hp-fill.low`,
`button`, `.catalog-row:hover`, `.log-entry`, `.log-entry.success`,
`.log-entry.failure`, `.footer`); 0 computed differences. `sheet-tests` PASS.

**Goal:** one declaration per property per selector, with **no visual change** at
any breakpoint.

**File:** `cyberpunk-red-app/src/styles.css` — currently **1,648 lines**.

### Why it is messy

The file stacks three layers, each overriding the one before:

| Layer | Starts around | What it does |
|---|---:|---|
| Base components | line 1 | original component styles |
| `/* neon HUD visual language */` | ~1515 | restyles panels, values, tabs |
| `/* readability */` | ~1657 | bumps font sizes and contrast |

A value edited in an earlier layer is silently overridden later, which is how
the same selector ends up with three font sizes.

### Measured duplicates

Line numbers from commit `3a066cf`; they shift as you edit.

| Selector | Lines | What wins |
|---|---|---|
| `.stat-value` | 596, 1527, 1679 | 20px/700 → 18px/500 → **20px** |
| `.derived-value` | 663, 1532, 1560, 1675 | 20px/700 → 20px/500 → color rule → **22px** |
| `.tabs button` | 355, 1712 | **13px** |
| `.footer` | 1394, 1648, 1720 | border-color, then **12px** |
| `.stat-label` | 589, 1663 | **11px** |
| `.role-icon` | fixed in `8e39ce9` | inline SVG, do not reintroduce masks |

Second tier (declared twice): `.combat-row`, `.src`, `.catalog-row:hover`,
`.equip-list li`, `.rank-bands li`, `.weapon-actions`, `.log-total`,
`.wound-state`.

### Order of work

**Step 0 — baseline before touching anything.**

```powershell
Get-CimInstance Win32_Process |
  Where-Object { $_.CommandLine -match 'vite' } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
cd cyberpunk-red-app
npm run dev -- --port 5174
```

Capture screenshots at **1440, 1024, and 390 px** wide for all five tabs, with
roles **Solo**, **Netrunner**, and **Rockerboy** selected. Save them outside the
repo, e.g. `C:\Users\Christopher\AppData\Local\Temp\opencode\css-baseline\`.
These are the gate: the test suite does not cover CSS.

**Step 1 — map the file cheaply (do not read all 1,781 lines into main context).**

```text
Use digest on C:\Users\Christopher\Desktop\cyberbean\cyberpunk-red-app\src\styles.css.
Target 250 words: list the layer boundaries, the selectors that repeat, and any
rule that depends on source order. RESULT: digest <n> words.
```

**Step 2 — get the merge plan.**

```text
Use css-doctor on C:\Users\Christopher\Desktop\cyberbean\cyberpunk-red-app\src\styles.css.
Return SAFE TO DELETE / KEEP per duplicate selector, max 15 bullets.
RESULT: <n> selectors reviewed.
```

**Step 3 — apply in slices, one commit each:**

1. **Done 8 Dec.** Fold shadowed typography declarations into the base rules.
2. **Done 8 Dec.** Remove the readability layer; its winners now live in base.
3. **Done 8 Dec.** Remove the HUD typography overrides.
4. **Done 8 Dec.** Merged the standalone theme/structure blocks; shared selector
   groups are left intact (list below).

After **every** slice: `sheet-tests`, re-capture the same screenshots, compare,
and confirm the browser console is empty. If a screenshot changes, revert the
slice and inspect before continuing.

### Slice 2 — done 8 Dec

Merged 12 standalone theme/structure blocks, removing 47 lines. The computed
diff was 0 across all five tabs for font, colour, background, background-image,
box-shadow, padding, border colours/widths, position, and clip-path.

Intentionally left alone — these are **shared selector groups**, one rule each,
not duplicates:

- `.stat-value, .derived-value, .skill-total, .log-total, .pending-total,
  .mag-readout, .stat-base` — display font + tabular numerals
- `.stat, .derived` — clip-path
- `.stat-value, .derived-value` — text colour + shadow
- `input, select, textarea` — UI font

**Warning for future edits:** never delete a single selector out of one of these
groups. Slice 2 first failed exactly that way (removing `.stat-base` left
`.mag-readout,` dangling and attached the next rule to it). The computed diff
caught it immediately; always run the diff after a CSS edit.

### Subagent sequence (recap)

`digest` → `css-doctor` → apply → `sheet-tests` → screenshots → commit → push.

Do not run `digest` (qwen-worker:9b, 6.6 GB) and Robot 1X (10.9 GB) at the same
time; they do not both fit on the 16 GB card.

### Acceptance criteria

Slice 1 (8 Dec):

- [x] Typography properties have a single declaration per selector
- [x] Readability sizes retained: 13px body, 11px labels, 20px stats, 22px derived
- [x] 0 computed-style differences (font, colour, background, line-height,
      letter-spacing) across all five tabs, original vs consolidated
- [x] `sheet-tests` → `RESULT: PASS`
- [x] Browser console empty
- [x] `styles.css` reduced 1,781 → 1,695 lines

- [x] Live deploy spot-check after pushing: same computed values, empty console
- [ ] Screenshot comparison at 1440 / 1024 / 390 (screenshot tool was unavailable
      this session; the computed-style diff was the gate instead)

Slice 2 (8 Dec):

- [x] 12 standalone theme/structure blocks merged; no selector edited inside a
      shared group
- [x] 0 computed differences across all five tabs for font, colour, background,
      background-image, box-shadow, padding, border colours/widths, position,
      clip-path
- [x] `sheet-tests` → `RESULT: PASS`
- [x] Braces balanced (220/220) and no dangling selector commas
- [x] `styles.css` reduced 1,695 → 1,648 lines (1,781 total)
- [x] Live deploy spot-check after pushing

### Do not

- Change font sizes, colors, or spacing intentionally — this is a refactor.
- Remove `.panel h2:has(.role-icon)::before` (the `:has()` override is needed).
- Hoist `@media` rules into the base layer.
- Touch role-icon rendering; it is inline SVG now, not masks.
- Combine this with a feature change. One concern per PR-sized commit.

### Rollback

Each slice is its own commit; `git revert <sha>` and push. Pages redeploys from
`main` automatically.

---

## Roadmap

1. **Custom domain** `cyber.b3-4n.xyz` — blocked on roberto/Cloudflare auth; see
   `DEPLOY.md` for the two unblock paths.
2. **CSS consolidation** — done 8 Dec (slices 1 and 2, 1,781 → 1,648 lines,
   zero computed differences). Details and the shared-group warning are in
   [Next up — CSS consolidation](#next-up--css-consolidation-resume-here).
3. **Mechanics gaps** — spells are done (8 Dec). ACPA and cyberpets are still
   catalog-only; vehicle/deck/netrunning mechanics are partial. Spell range DVs
   are manual until the ELM table is added.
4. **Rules decisions** — Solo uses a 2-point/rank house rule (official is
   1/rank); Fixer/Medtech rolls still lack stat+skill.
5. **Expansion gaps** — IR4 cyberfists (5 missing public forms), IR5 medium
   confidence, EVI effects partial; EMK/NC45 metadata-only.

---

## Gotchas

- **Restart Vite after changing exported module shapes.** HMR can serve stale
  `character.ts`/`storage.ts` and throw `does not provide an export named …`.
- **React 19 ignores inline `mask-image` styles.** That is why role icons were
  solid squares. Use inline SVG with `currentColor` (see `RoleEmblem.tsx`).
- `data/raw/` is not committed (upstream book text). `fetch-packs.ps1` rebuilds it.
- `powershell-yaml` is required by the converter for the current user:
  `Install-Module powershell-yaml -Scope CurrentUser -Force`.
- Generated JSON is compact/one line; use `ConvertFrom-Json`, not a line diff.
- Keep `.ps1` files ASCII (Windows PowerShell 5.1).
- Save keys: characters `ncs.characters.v1`, last ID `ncs.last.v1`.
- CI warns that `actions/checkout@v4` etc. run on Node 24 while requesting
  Node 20. Harmless today; pin to newer action majors if it starts failing.

---

## Custom domain status

`b3-4n.xyz` is on Cloudflare (`treasure` / `felipe.ns.cloudflare.com`).
`cyber.b3-4n.xyz` does not exist yet. The intended host is `roberto`
(Tailscale `100.72.80.106`), which already runs a Cloudflare Tunnel and nginx.

Blockers as of 4 Dec 2026:

| Path | Blocker |
|---|---|
| roberto SSH | sshd rejects the `cyberbean_roberto` deploy key for `roberto`/`roberto1`/`christopher` |
| roberto SMB | `roberto1` / `Stabbing` → `1326` (bad credentials) |
| Cloudflare | dashboard logged out, no API token |

Fastest unblock: sign in to Cloudflare, then Pages → custom domain (auto-creates
the CNAME). Alternative: fix SMB auth, map `\\roberto\C$`, add the hostname to
the existing tunnel config + DNS route. Full detail in `DEPLOY.md`.

---

## Resume checklist

1. Confirm state: `git status`, `git log --oneline -3`.
2. Start a clean dev server (kill stale Vite first):
   ```powershell
   Get-CimInstance Win32_Process |
     Where-Object { $_.CommandLine -match 'vite' } |
     ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
   cd cyberpunk-red-app
   npm install
   npm run dev -- --port 5174
   ```
3. Ask `sheet-tests` for the baseline before changing anything.
4. Start with [Next up — CSS consolidation](#next-up--css-consolidation-resume-here);
   otherwise pick one item from **Known tech debt** or **Roadmap**. Write the
   subagent prompt; delegate the reading/running.
5. Browser-smoke the change, update this file, commit, push, watch the deploy.

---

## History (compressed)

| Phase | Result |
|---|---|
| 1–5 | Rules, data pipeline, combat engine, typed inventory, automated range DVs |
| 6 | Original visual theme (fonts, panels, scanlines) |
| 7–8 | Expansion taxonomy + 192 curated expansion records |
| 9 | Tab/role artwork; later replaced with original inline emblems |
| 10–12 | Upgrades, ammo counting, full role ability data |
| 13 | Robustness: error boundary, unload save, quota banner, export-all |
| 14 | Public release: repo public, original SVG art, larger labels, Pages live |
| 15 | Role emblems: inline SVG per Role, accent-tinted, fixed the mask bug |
| 16 | Cleanup: dead code, deduped helpers, `any` removal, 56 tests |
| 17 | CSS consolidation slices 1–2: 1,781 → 1,648 lines, zero computed diffs |
| 18 | Spells: Elflines casting tab, HP cost, Magic skill, enhanced forms, 66 tests |
