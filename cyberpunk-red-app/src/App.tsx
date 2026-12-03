import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogItem, Character, RollEntry } from "./types";
import { loadCatalog, type Catalog } from "./data/catalog";
import { themeForRole } from "./data/roleThemes";
import { addItem, newCharacter, removeItem } from "./lib/character";
import {
  derivedStats,
  formatMod,
  resolveItems,
  rollDamage,
  rollDeathSave,
  skillCheck,
  uid,
} from "./lib/rules";
import {
  deleteCharacter,
  downloadCharacter,
  listCharacters,
  loadLastCharacter,
  readCharacterFile,
  saveCharacter,
  setLastId,
} from "./lib/storage";
import { CharacterHeader } from "./components/CharacterHeader";
import { CharacterMenu } from "./components/CharacterMenu";
import { CombatPanel } from "./components/CombatPanel";
import { DiceLog } from "./components/DiceLog";
import { EquippedLists } from "./components/EquippedLists";
import { GearBrowser } from "./components/GearBrowser";
import { RolePanel } from "./components/RolePanel";
import { SkillsPanel } from "./components/SkillsPanel";
import { StatsPanel } from "./components/StatsPanel";

type Tab = "sheet" | "skills" | "gear" | "combat" | "dice";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "sheet", label: "Sheet" },
  { id: "skills", label: "Skills" },
  { id: "gear", label: "Gear" },
  { id: "combat", label: "Combat" },
  { id: "dice", label: "Dice" },
];

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [character, setCharacter] = useState<Character | null>(null);
  const [saved, setSaved] = useState<Character[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("sheet");
  const [log, setLog] = useState<RollEntry[]>([]);
  const [savedFlash, setSavedFlash] = useState(false);
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;

    loadCatalog()
      .then((loaded) => {
        setCatalog(loaded);
        const last = loadLastCharacter();
        setCharacter(last ?? newCharacter(loaded));
        setSaved(listCharacters());
      })
      .catch((err: unknown) => setError(String(err)));
  }, []);

  // Autosave, debounced. `pending` lets us flush before switching characters
  // so a quick edit-then-switch never loses the last keystroke.
  const pending = useRef<Character | null>(null);

  useEffect(() => {
    if (!character) return;
    pending.current = character;
    const timer = window.setTimeout(() => {
      saveCharacter(character);
      pending.current = null;
      setSaved(listCharacters());
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 800);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [character]);

  const flushPending = () => {
    if (!pending.current) return;
    saveCharacter(pending.current);
    pending.current = null;
    setSaved(listCharacters());
  };

  const cyberware = useMemo(
    () => (catalog && character ? resolveItems(character.cyberware, catalog.byId) : []),
    [catalog, character],
  );

  const criticalInjuries = useMemo(
    () =>
      catalog && character
        ? resolveItems(character.criticalInjuries ?? [], catalog.byId)
        : [],
    [catalog, character],
  );

  // Paint the app with the current Role's palette. Solo keeps the original
  // yellow/cyan scheme; every other Role gets its own accent pair.
  const roleName = character?.roleId ? catalog?.byId.get(character.roleId)?.name : undefined;
  useEffect(() => {
    const theme = themeForRole(roleName);
    const root = document.documentElement;
    root.style.setProperty("--accent", theme.accent);
    root.style.setProperty("--accent-2", theme.accent2);
    root.style.setProperty("--glow-1", theme.glow1);
    root.style.setProperty("--glow-2", theme.glow2);
    root.dataset.role = roleName ?? "";
  }, [roleName]);

  const derived = useMemo(
    () =>
      character ? derivedStats(character, cyberware, criticalInjuries) : null,
    [character, cyberware, criticalInjuries],
  );

  if (error) {
    return (
      <div className="boot error">
        <h1>Could not start</h1>
        <p>{error}</p>
        <p className="muted">
          Run <code>./scripts/convert-packs.ps1</code> and copy the JSON into{" "}
          <code>public/data</code>.
        </p>
      </div>
    );
  }

  if (!catalog || !character || !derived) {
    return <div className="boot">Loading catalog…</div>;
  }

  const role = character.roleId ? catalog.byId.get(character.roleId) : undefined;
  // EMP skills use current EMP after Humanity loss.
  const effectiveStats = { ...character.stats, emp: derived.empCurrent };

  const update = (patch: Partial<Character>) =>
    setCharacter((current) => (current ? { ...current, ...patch } : current));

  const setSkill = (id: string, level: number) =>
    setCharacter((current) =>
      current ? { ...current, skills: { ...current.skills, [id]: level } } : current,
    );

  const pushRoll = (entry: Omit<RollEntry, "id" | "at">) =>
    setLog((entries) => [{ ...entry, id: uid(), at: Date.now() }, ...entries].slice(0, 60));

  const roll = (label: string, modifier: number) => {
    const penalty = derived.actionPenalty;
    const result = skillCheck(modifier + penalty);
    const crit = result.crit;
    const extra =
      result.extra === null
        ? ""
        : ` ${crit === "success" ? "+" : "−"} ${result.extra}`;
    pushRoll({
      label,
      detail: `1d10 [${result.die}] ${formatMod(modifier)}${
        penalty ? ` ${formatMod(penalty)} wound` : ""
      }${extra}`,
      total: result.total,
      crit,
      kind: "check",
      die: result.die,
      extra: result.extra,
      penalty,
    });
  };

  const deathSave = () => {
    const result = rollDeathSave(derived.deathSaveTarget);
    const injuryNote =
      derived.criticalInjuries > 0
        ? ` − ${derived.criticalInjuries} critical injur${derived.criticalInjuries === 1 ? "y" : "ies"}`
        : "";
    const verdict = result.success
      ? "SURVIVE"
      : result.autoFail
        ? "NATURAL 10 — FAIL"
        : "FAIL";
    pushRoll({
      label: "Death Save",
      detail: `1d10 [${result.die}] vs BODY ${derived.deathSave}${injuryNote} → target ${result.target} · ${verdict}`,
      total: result.die,
      crit: result.success ? "success" : "failure",
      kind: "deathSave",
      die: result.die,
    });
    if (!result.success) update({ dead: true });
  };

  const damage = (label: string, formula: string) => {
    const result = rollDamage(formula);
    pushRoll({
      label,
      detail: `${formula} [${result.rolls.join(", ")}]${
        result.bonus ? ` ${formatMod(result.bonus)}` : ""
      }`,
      total: result.total,
      crit: null,
      kind: "damage",
    });
  };

  const onNew = () => {
    flushPending();
    setLog([]);
    setCharacter(newCharacter(catalog));
    setTab("sheet");
  };

  const onLoad = (next: Character) => {
    flushPending();
    setLog([]);
    setCharacter(next);
    setLastId(next.id);
    setTab("sheet");
  };

  const onDelete = (id: string) => {
    if (character.id === id) pending.current = null;
    else flushPending();
    deleteCharacter(id);
    setSaved(listCharacters());
    if (character.id === id) {
      setLog([]);
      setCharacter(newCharacter(catalog));
    }
  };

  const onImport = async (file: File) => {
    try {
      const imported = await readCharacterFile(file);
      flushPending();
      setLog([]);
      setCharacter(imported);
      setTab("sheet");
    } catch {
      window.alert("That file does not look like a Night City Sheets character.");
    }
  };

  const add = (item: CatalogItem) =>
    setCharacter((current) => (current ? addItem(current, item, catalog.byId) : current));

  const remove = (
    kind: "weapon" | "armor" | "cyberware" | "gear" | "criticalInjury",
    id: string,
  ) =>
    setCharacter((current) =>
      current ? removeItem(current, kind, id, catalog.byId) : current,
    );

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">NCS</span>
          <span>
            Night City Sheets
            <span className="brand-sub">unofficial Cyberpunk RED character manager</span>
          </span>
        </div>
        <div className="topbar-actions">
          <span className={`save-dot ${savedFlash ? "on" : ""}`} title="Autosaves locally">
            {savedFlash ? "saved" : "autosave"}
          </span>
          <CharacterMenu
            characters={saved}
            currentId={character.id}
            onNew={onNew}
            onLoad={onLoad}
            onDelete={onDelete}
            onExport={() => downloadCharacter(character)}
            onImport={onImport}
          />
        </div>
      </header>

      <CharacterHeader character={character} roles={catalog.roles} onChange={update} />

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            type="button"
            key={t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="layout">
        <main className="content">
          {tab === "sheet" && (
            <>
              <div className="sheet-grid">
                <StatsPanel
                  character={character}
                  derived={derived}
                  onChange={update}
                  onDeathSave={deathSave}
                  criticalInjuries={criticalInjuries}
                  onRemoveCriticalInjury={(id) => remove("criticalInjury", id)}
                />
                <RolePanel
                  role={role}
                  rank={character.roleRank}
                  stats={effectiveStats}
                  onRankChange={(roleRank) => update({ roleRank })}
                  onRoll={roll}
                />
              </div>

              <section className="panel">
                <h2>Notes</h2>
                <textarea
                  rows={6}
                  value={character.notes}
                  placeholder="Lifepath, contacts, jobs, wounds…"
                  onChange={(e) => update({ notes: e.target.value })}
                />
              </section>
            </>
          )}

          {tab === "skills" && (
            <SkillsPanel
              skills={catalog.skills}
              character={character}
              derived={derived}
              onSetSkill={setSkill}
              onRoll={roll}
            />
          )}

          {tab === "gear" && (
            <div className="gear-grid">
              <GearBrowser catalog={catalog} character={character} onAdd={add} />
              <EquippedLists character={character} byId={catalog.byId} onRemove={remove} />
            </div>
          )}

          {tab === "combat" && (
            <CombatPanel
              character={character}
              byId={catalog.byId}
              skills={catalog.skills}
              derived={derived}
              onRoll={roll}
              onDamage={damage}
            />
          )}

          {tab === "dice" && (
            <DiceLog entries={log} onClear={() => setLog([])} />
          )}
        </main>

        {tab !== "dice" && (
          <aside className="side">
            <DiceLog entries={log} onClear={() => setLog([])} compact />
          </aside>
        )}
      </div>

      <footer className="footer">
        <p>
          Unofficial content provided under the{" "}
          <a href="https://rtalsoriangames.com/homebrew-content-policy/" target="_blank" rel="noreferrer">
            Homebrew Content Policy
          </a>{" "}
          of R. Talsorian Games. Not approved or endorsed by RTG. Cyberpunk RED is ©
          R. Talsorian Games.
        </p>
        <p className="muted small">
          Rules data derived from the Cyberpunk RED Core and DLC systems for Foundry
          VTT (GPL-3.0 code). Free fan project — no books or art included.
        </p>
      </footer>
    </div>
  );
}
