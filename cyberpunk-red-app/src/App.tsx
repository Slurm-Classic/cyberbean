import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogItem, Character, PendingDamage, RollEntry } from "./types";
import { loadCatalog, type Catalog } from "./data/catalog";
import { themeForRole } from "./data/roleThemes";
import {
  addItem,
  applyDamage,
  consumeRounds,
  newCharacter,
  reloadWithAmmo,
  removeItem,
  repairArmor,
  setWeaponAmmo,
  setWeaponLoaded,
  toggleInventoryEquipped,
} from "./lib/character";
import {
  d10,
  derivedStats,
  formatMod,
  resolveItems,
  rollDamage,
  rollDeathSave,
  skillCheck,
  uid,
  weaponLoaded,
  weaponMagazine,
} from "./lib/rules";
import { effectiveItem, installUpgrade, uninstallUpgrade } from "./lib/upgrades";
import { isRollableDamage, paySpellHp, spellDamage, spellHpCost, spellMagicModifier } from "./lib/spells";
import {
  healPet,
  petDeathSave as petDeathSaveTarget,
  setPetDamage,
  type PetAttack,
  type PetSkill,
} from "./lib/pets";
import {
  deleteCharacter,
  downloadAllCharacters,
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
import { SpellsPanel } from "./components/SpellsPanel";
import { PetsPanel } from "./components/PetsPanel";
import { StatsPanel } from "./components/StatsPanel";

type Tab = "sheet" | "skills" | "spells" | "pets" | "gear" | "combat" | "dice";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "sheet", label: "Sheet" },
  { id: "skills", label: "Skills" },
  { id: "spells", label: "Spells" },
  { id: "pets", label: "Pets" },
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
  const [pendingDamage, setPendingDamage] = useState<PendingDamage | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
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
      try {
        saveCharacter(character);
        setStorageError(null);
      } catch (error) {
        setStorageError(error instanceof Error ? error.message : String(error));
      }
      pending.current = null;
      setSaved(listCharacters());
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 800);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [character]);

  // Flush the debounced save on unload/backgrounding. localStorage is
  // synchronous, so this is safe in both beforeunload and pagehide.
  useEffect(() => {
    const flush = () => {
      const current = pending.current;
      if (!current) return;
      try {
        saveCharacter(current);
        pending.current = null;
      } catch {
        // Cannot show UI during unload; the autosave banner covers the next load.
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("beforeunload", flush);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("beforeunload", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const flushPending = () => {
    if (!pending.current) return;
    try {
      saveCharacter(pending.current);
      setStorageError(null);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : String(error));
    }
    pending.current = null;
    setSaved(listCharacters());
  };

  /** Switch the sheet to a different character and clear per-character UI state. */
  const startCharacter = (next: Character) => {
    flushPending();
    setLog([]);
    setPendingDamage(null);
    setCharacter(next);
    setTab("sheet");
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

  const armorItems = useMemo(
    () =>
      catalog && character
        ? resolveItems(character.armor, catalog.byId).map((item) =>
            effectiveItem(
              item,
              character.installedItems?.[item.id] ?? [],
              catalog.byId,
            ),
          )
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

  const roll = (label: string, modifier: number, dv?: number) => {
    const penalty = derived.actionPenalty;
    const result = skillCheck(modifier + penalty);
    const crit = result.crit;
    const extra =
      result.extra === null
        ? ""
        : ` ${crit === "success" ? "+" : "−"} ${result.extra}`;
    const outcome =
      typeof dv === "number"
        ? ` · ${result.total >= dv ? "HIT" : "MISS"} vs DV ${dv}`
        : "";
    pushRoll({
      label,
      detail: `1d10 [${result.die}] ${formatMod(modifier)}${
        penalty ? ` ${formatMod(penalty)} wound` : ""
      }${extra}${outcome}`,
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

  /**
   * Elflines Online cast: INT + Magic + 1d10 vs the spell's range DV. HP cost
   * is paid whether or not the cast succeeds ("casting costs HP directly").
   */
  const castSpell = (item: CatalogItem, enhanced: boolean, dv: number | null) => {
    const cost = spellHpCost(item, enhanced);
    const magic = character.magicSkill ?? 0;
    const base = spellMagicModifier(character, magic);
    const penalty = derived.actionPenalty;
    const result = skillCheck(base + penalty);
    const extra =
      result.extra === null ? "" : ` ${result.crit === "success" ? "+" : "−"} ${result.extra}`;
    const outcome =
      dv === null ? "" : ` · ${result.total >= dv ? "SUCCESS" : "FAIL"} vs DV ${dv}`;

    pushRoll({
      label: `${item.name}${enhanced ? " (enhanced)" : ""}`,
      detail: `1d10 [${result.die}] INT ${character.stats.int} + Magic ${magic}${
        penalty ? ` ${formatMod(penalty)} wound` : ""
      }${extra} = ${result.total}${outcome}${cost > 0 ? ` · HP -${cost}` : ""}`,
      total: result.total,
      crit: result.crit,
      kind: "check",
      die: result.die,
      extra: result.extra,
      penalty,
    });

    setCharacter((current) => (current ? paySpellHp(current, cost) : current));

    const formula = spellDamage(item, enhanced);
    if (formula && (dv === null || result.total >= dv)) {
      if (isRollableDamage(formula)) {
        const rolled = rollDamage(formula);
        pushRoll({
          label: `${item.name} damage`,
          detail: `${formula} [${rolled.rolls.join(", ")}]${
            rolled.bonus ? ` ${formatMod(rolled.bonus)}` : ""
          }`,
          total: rolled.total,
          crit: null,
          kind: "damage",
        });
      } else {
        pushRoll({
          label: `${item.name} damage`,
          detail: `${formula} — roll manually`,
          total: 0,
          crit: null,
          kind: "damage",
        });
      }
    }
  };

  /** Cyberpet attacks use the printed Combat Number: 1d10 + CN. */
  const petAttack = (item: CatalogItem, attack: PetAttack, dv: number | null) => {
    const result = skillCheck(attack.combatNumber);
    const extra =
      result.extra === null ? "" : ` ${result.crit === "success" ? "+" : "−"} ${result.extra}`;
    const outcome = dv === null ? "" : ` · ${result.total >= dv ? "HIT" : "MISS"} vs DV ${dv}`;

    pushRoll({
      label: `${item.name}: ${attack.name}`,
      detail: `1d10 [${result.die}] + CN ${attack.combatNumber}${extra} = ${result.total}${outcome}`,
      total: result.total,
      crit: result.crit,
      kind: "check",
      die: result.die,
      extra: result.extra,
      penalty: 0,
    });

    if (attack.damage && (dv === null || result.total >= dv)) {
      if (isRollableDamage(attack.damage)) {
        const rolled = rollDamage(attack.damage);
        pushRoll({
          label: `${item.name}: ${attack.name} damage`,
          detail: `${attack.damage} [${rolled.rolls.join(", ")}]${
            rolled.bonus ? ` ${formatMod(rolled.bonus)}` : ""
          }`,
          total: rolled.total,
          crit: null,
          kind: "damage",
        });
      } else {
        pushRoll({
          label: `${item.name}: ${attack.name} damage`,
          detail: `${attack.damage} — roll manually`,
          total: 0,
          crit: null,
          kind: "damage",
        });
      }
    }
  };

  /** Pet skills are already printed as totals, so the roll is 1d10 + total. */
  const petSkill = (item: CatalogItem, skill: PetSkill) => {
    const result = skillCheck(skill.total);
    const extra =
      result.extra === null ? "" : ` ${result.crit === "success" ? "+" : "−"} ${result.extra}`;
    pushRoll({
      label: `${item.name}: ${skill.name}`,
      detail: `1d10 [${result.die}] + ${skill.total}${extra} = ${result.total}`,
      total: result.total,
      crit: result.crit,
      kind: "check",
      die: result.die,
      extra: result.extra,
    });
  };

  const petDeathSave = (item: CatalogItem) => {
    const result = rollDeathSave(petDeathSaveTarget(item));
    const verdict = result.success
      ? "SURVIVE"
      : result.autoFail
        ? "NATURAL 10 — FAIL"
        : "FAIL";
    pushRoll({
      label: `${item.name}: Death Save`,
      detail: `1d10 [${result.die}] vs ${result.target} · ${verdict}`,
      total: result.die,
      crit: result.success ? "success" : "failure",
      kind: "deathSave",
      die: result.die,
    });
  };

  const damage = (
    label: string,
    formula: string,
    meta?: { isMelee?: boolean; armorPiercing?: boolean; ablationValue?: number },
  ) => {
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
    setPendingDamage({
      label,
      total: result.total,
      formula,
      isMelee: meta?.isMelee === true,
      armorPiercing: meta?.armorPiercing === true,
      ablationValue: meta?.ablationValue ?? 1,
    });
  };

  const logCombat = (label: string, detail: string, total = 0) =>
    pushRoll({ label, detail, total, crit: null, kind: "combat" });

  const rankRoll = (label: string, rank: number, mode: "rank" | "threshold") => {
    const die = d10();
    if (mode === "threshold") {
      const success = die <= rank;
      pushRoll({
        label,
        detail: `1d10 [${die}] <= rank ${rank} · ${success ? "SUCCESS" : "FAIL"}`,
        total: die,
        crit: success ? "success" : "failure",
        kind: "rank",
        die,
      });
      return;
    }
    pushRoll({
      label,
      detail: `1d10 [${die}] + rank ${rank} = ${die + rank}`,
      total: die + rank,
      crit: null,
      kind: "rank",
      die,
    });
  };

  const reload = (item: CatalogItem) => {
    const result = reloadWithAmmo(character, item, catalog.byId);
    setCharacter(result.character);
    if (result.outOfAmmo) {
      logCombat(`${item.name}: OUT OF AMMO`, `No ${result.ammoName ?? "selected"} ammo available.`);
      return;
    }
    const source = result.basic
      ? "basic ammo (unlimited)"
      : `${result.consumedRounds} rounds from ${result.consumedBoxes} box${
          result.consumedBoxes === 1 ? "" : "es"
        } of ${result.ammoName ?? "ammo"}`;
    logCombat(`${item.name}: RELOADED`, `${result.loaded} loaded · ${source}`, result.loaded);
  };

  const fire = (item: CatalogItem, modifier: number, shots: number, dv?: number) => {
    const max = weaponMagazine(item);
    const loaded = weaponLoaded(character, item);
    const available = max > 0 ? Math.min(shots, loaded) : Math.max(1, shots);

    if (available <= 0) {
      logCombat(`${item.name}: EMPTY`, `Reload before firing (0/${max}).`);
      return;
    }

    for (let i = 0; i < available; i += 1) {
      roll(
        available > 1 ? `${item.name} attack ${i + 1}/${available}` : `${item.name} attack`,
        modifier,
        dv,
      );
    }
    if (max > 0) {
      setCharacter((current) => (current ? consumeRounds(current, item, available) : current));
    }
  };

  const autofire = (item: CatalogItem, modifier: number, dv: number) => {
    const max = weaponMagazine(item);
    const loaded = weaponLoaded(character, item);
    if (max > 0 && loaded < 10) {
      logCombat(`${item.name}: NOT ENOUGH AMMO`, `Autofire needs 10 rounds (${loaded}/${max}).`);
      return;
    }

    const penalty = derived.actionPenalty;
    const result = skillCheck(modifier + penalty);
    const margin = result.total - dv;
    const cap = Math.max(1, Number(item.system?.fireModes?.autoFire ?? 1) || 1);
    const hits = margin > 0 ? Math.min(cap, margin) : 0;

    pushRoll({
      label: `${item.name} autofire`,
      detail: `1d10 [${result.die}] ${formatMod(modifier)}${
        penalty ? ` ${formatMod(penalty)} wound` : ""
      } = ${result.total} vs DV ${dv} · ${hits} hit${hits === 1 ? "" : "s"} (cap ${cap})`,
      total: result.total,
      crit: result.crit,
      kind: "combat",
      die: result.die,
      penalty,
    });

    if (max > 0) {
      setCharacter((current) => (current ? consumeRounds(current, item, 10) : current));
    }

    if (hits > 0) {
      const dmg = rollDamage("2d6");
      const total = dmg.total * hits;
      pushRoll({
        label: `${item.name} autofire damage`,
        detail: `2d6 [${dmg.rolls.join(", ")}] × ${hits} = ${total}`,
        total,
        crit: null,
        kind: "damage",
      });
      setPendingDamage({
        label: `${item.name} autofire`,
        total,
        formula: "2d6",
        isMelee: false,
        armorPiercing: false,
        ablationValue: 1,
      });
    }
  };

  const suppress = (item: CatalogItem, modifier: number, dv?: number) => {
    const max = weaponMagazine(item);
    const loaded = weaponLoaded(character, item);
    if (max > 0 && loaded < 10) {
      logCombat(`${item.name}: NOT ENOUGH AMMO`, `Suppressive fire needs 10 rounds (${loaded}/${max}).`);
      return;
    }

    const penalty = derived.actionPenalty;
    const result = skillCheck(modifier + penalty);
    const outcome =
      typeof dv === "number"
        ? ` vs DV ${dv} · ${result.total >= dv ? "HIT" : "MISS"}`
        : "";
    pushRoll({
      label: `${item.name} suppressive fire`,
      detail: `1d10 [${result.die}] ${formatMod(modifier)}${
        penalty ? ` ${formatMod(penalty)} wound` : ""
      } = ${result.total}${outcome} · targets roll WILL + Concentration vs ${result.total}`,
      total: result.total,
      crit: result.crit,
      kind: "combat",
      die: result.die,
      penalty,
    });

    if (max > 0) {
      setCharacter((current) => (current ? consumeRounds(current, item, 10) : current));
    }
  };

  const applyPendingDamage = (
    location: "head" | "body",
    isMelee: boolean,
    armorPiercing: boolean,
    ablationValue: number,
  ) => {
    if (!pendingDamage) return;

    const applied = applyDamage(character, armorItems, pendingDamage.total, location, {
      isMelee,
      armorPiercing,
      ablationValue,
    });
    let next = applied.character;
    let injuryName: string | null = null;

    // Taking damage while already Mortally Wounded causes a Critical Injury.
    if (derived.woundState === "mortally" && applied.hpLoss > 0) {
      const pool = catalog.byType.criticalInjury ?? [];
      if (pool.length > 0) {
        const injury = pool[Math.floor(Math.random() * pool.length)];
        next = addItem(next, injury, catalog.byId);
        injuryName = injury.name;
      }
    }

    setCharacter(next);
    pushRoll({
      label: `Damage taken: ${pendingDamage.label}`,
      detail: `${pendingDamage.total} dmg · ${
        applied.shieldAbsorbed > 0 ? `shield absorbed ${applied.shieldAbsorbed} · ` : ""
      }SP ${applied.sp} → ${applied.hpLoss} HP${
        applied.ablated > 0 ? ` · armor ablated ${applied.ablated}` : " · armor held"
      }`,
      total: applied.hpLoss,
      crit: null,
      kind: "combat",
    });

    if (injuryName) {
      pushRoll({
        label: `Critical Injury: ${injuryName}`,
        detail: "Suffered while Mortally Wounded. Add its Death Save penalty.",
        total: 0,
        crit: "failure",
        kind: "combat",
      });
    }

    setPendingDamage(null);
  };

  const onNew = () => {
    startCharacter(newCharacter(catalog));
  };

  const onLoad = (next: Character) => {
    startCharacter(next);
    setLastId(next.id);
  };

  const onDelete = (id: string) => {
    if (character.id === id) pending.current = null;
    else flushPending();
    try {
      deleteCharacter(id);
      setSaved(listCharacters());
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : String(error));
      return;
    }
    if (character.id === id) {
      setLog([]);
      setPendingDamage(null);
      setCharacter(newCharacter(catalog));
    }
  };

  const onImport = async (file: File) => {
    try {
      const imported = await readCharacterFile(file);
      // Do not silently overwrite an existing character with the same id.
      const duplicate = saved.some((entry) => entry.id === imported.id);
      startCharacter(duplicate ? { ...imported, id: uid() } : imported);
    } catch {
      window.alert("That file does not look like a Night City Sheets character.");
    }
  };

  const add = (item: CatalogItem) =>
    setCharacter((current) => (current ? addItem(current, item, catalog.byId) : current));

  const remove = (
    kind: "weapon" | "armor" | "cyberware" | "inventory" | "criticalInjury",
    id: string,
  ) =>
    setCharacter((current) =>
      current ? removeItem(current, kind, id, catalog.byId) : current,
    );

  return (
    <div className="app">
      {storageError && (
        <div className="storage-warning" role="alert">
          <span>{storageError}</span>
          <button type="button" onClick={() => downloadAllCharacters(saved)}>
            Download backup
          </button>
          <button type="button" className="ghost" onClick={() => setStorageError(null)}>
            dismiss
          </button>
        </div>
      )}
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">NCS</span>
          <span>
            Night City Sheets
            <span className="brand-sub">unofficial Cyberpunk RED character manager</span>
          </span>
        </div>
        <div className="topbar-actions">
          <span
            className={`save-dot ${savedFlash ? "on" : ""}`}
            title="Autosaves locally"
            aria-live="polite"
          >
            {savedFlash ? "saved" : "autosave"}
          </span>
          <CharacterMenu
            characters={saved}
            currentId={character.id}
            onNew={onNew}
            onLoad={onLoad}
            onDelete={onDelete}
            onExport={() => downloadCharacter(character)}
            onExportAll={() => {
              flushPending();
              downloadAllCharacters(saved);
            }}
            onImport={onImport}
          />
        </div>
      </header>

      <CharacterHeader character={character} roles={catalog.roles} onChange={update} />

      <nav
        className="tabs"
        role="tablist"
        aria-label="Character sections"
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          const index = TABS.findIndex((t) => t.id === tab);
          const delta = e.key === "ArrowRight" ? 1 : -1;
          const next = TABS[(index + delta + TABS.length) % TABS.length];
          setTab(next.id);
          window.setTimeout(() => document.getElementById(`tab-${next.id}`)?.focus(), 0);
        }}
      >
        {TABS.map((t) => (
          <button
            type="button"
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={tab === t.id ? `panel-${t.id}` : undefined}
            tabIndex={tab === t.id ? 0 : -1}
            className={tab === t.id ? "active" : ""}
            onClick={() => setTab(t.id)}
          >
            <span className={`tab-icon tab-icon-${t.id}`} aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </nav>

      <div className="layout">
        <main
          className="content"
          id={`panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
        >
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
                  onRankRoll={rankRoll}
                />
              </div>

              <section className="panel">
                <h2>Notes</h2>
                <textarea
                  rows={6}
                  value={character.notes}
                  placeholder="Lifepath, contacts, jobs, wounds…"
                  aria-label="Character notes"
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

          {tab === "spells" && (
            <SpellsPanel
              character={character}
              byId={catalog.byId}
              derived={derived}
              onChange={update}
              onCast={castSpell}
            />
          )}

          {tab === "pets" && (
            <PetsPanel
              character={character}
              byId={catalog.byId}
              onSetDamage={(item, next) =>
                setCharacter((current) => (current ? setPetDamage(current, item, next) : current))
              }
              onHeal={(item) =>
                setCharacter((current) => (current ? healPet(current, item) : current))
              }
              onAttack={petAttack}
              onSkill={petSkill}
              onDeathSave={petDeathSave}
            />
          )}

          {tab === "gear" && (
            <div className="gear-grid">
              <GearBrowser catalog={catalog} character={character} onAdd={add} />
              <EquippedLists
                character={character}
                byId={catalog.byId}
                onRemove={remove}
                onInstall={(hostId, upgradeId) =>
                  setCharacter((current) =>
                    current ? installUpgrade(current, hostId, upgradeId, catalog.byId) : current,
                  )
                }
                onUninstall={(hostId, upgradeId) =>
                  setCharacter((current) =>
                    current ? uninstallUpgrade(current, hostId, upgradeId) : current,
                  )
                }
                onToggleEquipped={(id) =>
                  setCharacter((current) =>
                    current ? toggleInventoryEquipped(current, id) : current,
                  )
                }
              />
            </div>
          )}

          {tab === "combat" && (
            <CombatPanel
              character={character}
              byId={catalog.byId}
              skills={catalog.skills}
              derived={derived}
              pending={pendingDamage}
              tables={catalog.byType.rollTable ?? []}
              onRoll={roll}
              onDamage={damage}
              onFire={fire}
              onAutofire={autofire}
              onSuppress={suppress}
              onReload={reload}
              onSetAmmo={(weaponId, ammoId) =>
                setCharacter((current) =>
                  current ? setWeaponAmmo(current, weaponId, ammoId) : current,
                )
              }
              onSetLoaded={(item, loaded) =>
                setCharacter((current) =>
                  current ? setWeaponLoaded(current, item, loaded) : current,
                )
              }
              onApplyDamage={applyPendingDamage}
              onCancelDamage={() => setPendingDamage(null)}
              onRepairArmor={(id) =>
                setCharacter((current) => (current ? repairArmor(current, id) : current))
              }
              onInstall={(hostId, upgradeId) =>
                setCharacter((current) =>
                  current ? installUpgrade(current, hostId, upgradeId, catalog.byId) : current,
                )
              }
              onUninstall={(hostId, upgradeId) =>
                setCharacter((current) =>
                  current ? uninstallUpgrade(current, hostId, upgradeId) : current,
                )
              }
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
