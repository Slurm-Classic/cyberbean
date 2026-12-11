# Night City Sheets — project rules

Read [`HANDOFF.md`](HANDOFF.md) first. It has the current state, the file map, and the resume checklist.

## Subagents are mandatory, not optional

This project is worked on with subagents. The main agent plans, reviews, and integrates; subagents do the reading, running, and mechanical edits. Do not paste whole files into the main context to analyse them.

Use the project subagents in `.opencode/agents/`:

| Task | Agent | Model |
|---|---|---|
| Typecheck + tests + build | `sheet-tests` | Robot 1X (local) |
| Data gates + app/data sync | `data-gates` | Robot 1X (local) |
| Review named source files | `lib-reviewer` | Robot 1X Deep |
| CSS duplicate/cascade audit | `css-doctor` | Robot 1X Deep |
| Compress a file/log/transcript | `digest` | qwen-worker:9b (local) |

Also available: `explore` for repo questions, `general` for multi-step research, and the global `Robot 1X` / `Robot 1X Deep` agents for one-off work.

### Rules for delegating

1. **One task per subagent.** Give exact paths and the command that proves success.
2. **Ask for the final line**: `RESULT: …` or `UNVERIFIED: …`.
3. **Do not redo the task yourself.** Only re-run if the reply says `UNVERIFIED`.
4. **Batch local work.** `OLLAMA_MAX_LOADED_MODELS=2` is set, but the GPU has
   16 GB and each local model is 10–12 GB, so only one is ever actually
   resident — Ollama evicts the old model when the next one loads. Switching
   between Robot 1X and Robot 1X Deep still costs a full reload, so queue
   same-model jobs together.
5. **Escalate deliberately.** Robot 1X first; Robot 1X Deep only when the fast model got a hard reasoning/debugging problem wrong.
6. **Never delegate** product decisions, licensing calls, cross-repo design changes, or anything ambiguous.

Default prompt shape:

```text
Task: <one sentence>
Files: <exact paths, nothing else>
Do: <the command or edit>
Proof: <command that must pass>
Reply: RESULT: PASS/FAIL, then only the failing output.
```

## Project facts

- App: `cyberpunk-red-app` — Vite + React 19 + TypeScript, static, `localStorage` saves.
- Data: `cyberpunk-red-data` — PowerShell pipeline (Windows PowerShell 5.1, execution policy Restricted).
- Live: <https://slurm-classic.github.io/cyberbean/> via the Pages workflow on `main`.
- Deploy on push to `main`; the workflow runs tests and build before publishing.
- Catalog today: 1,684 items, 58 sources, 117 tables.

## Hard rules

- Official RTG Cyberpunk RED content only. No third-party or homebrew data.
- **Provenance gate:** catalog records must come from the official Foundry
  modules or an `rtalsoriangames.com` PDF. Never merge records sourced from
  fandom wikis, Studocu, Reddit, or other third-party uploads.
- No Cyberpunk 2077 / CD Projekt Red assets. All artwork is original SVG (see `cyberpunk-red-app/ASSETS.md`).
- Keep the RTG Homebrew Content Policy disclaimer in the footer. No paywalls or paid access.
- Never commit `cyberpunk-red-data/data/raw/` (upstream book text) or `cyberpunk-red-app/dist/`.
- Do not add non-ASCII literals to `.ps1` files (Windows PowerShell 5.1).
- React 19 does not apply inline `mask-image` styles; use inline SVG with `currentColor` for tinted icons.

## Definition of done

- `sheet-tests` → `RESULT: PASS`
- `data-gates` → `RESULT: PASS` (when data changed)
- Browser smoke test on `http://127.0.0.1:5174` with an empty console
- Docs updated (`HANDOFF.md` status, `DEPLOY.md` if deploy flow changed)
- Commit message says what changed and why
