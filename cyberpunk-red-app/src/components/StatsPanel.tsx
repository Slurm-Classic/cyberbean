import type { CatalogItem, Character, DerivedStats, StatKey } from "../types";
import { STAT_KEYS, STAT_LABELS } from "../types";
import { formatMod, woundLabel } from "../lib/rules";
import { SourceBadge } from "./SourceBadge";

interface Props {
  character: Character;
  derived: DerivedStats;
  onChange: (patch: Partial<Character>) => void;
  onDeathSave: () => void;
  criticalInjuries: CatalogItem[];
  onRemoveCriticalInjury: (id: string) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function StatsPanel({
  character,
  derived,
  onChange,
  onDeathSave,
  criticalInjuries,
  onRemoveCriticalInjury,
}: Props) {
  const damage = Math.max(0, character.damage ?? 0);

  const setStat = (key: StatKey, value: number) => {
    onChange({ stats: { ...character.stats, [key]: clamp(value, 1, 10) } });
  };

  const setDamage = (next: number) => {
    const value = Math.max(0, next);
    onChange({
      damage: value,
      // Getting back above 0 HP clears the "dead" flag for play-testing.
      ...(value < derived.maxHP ? { dead: false } : {}),
    });
  };

  return (
    <section className="panel">
      {character.dead && (
        <div className="dead-banner" role="alert">
          <strong>DEAD</strong>
          <span>Death Save failed.</span>
          <button
            type="button"
            className="ghost"
            onClick={() => onChange({ dead: false, damage: 0 })}
          >
            Revive (reset HP)
          </button>
        </div>
      )}

      <h2>Stats</h2>
      <div className="stat-grid">
        {STAT_KEYS.map((key) => (
          <div className="stat" key={key}>
            <span className="stat-label">{STAT_LABELS[key]}</span>
            <div className="stepper">
              <button
                type="button"
                aria-label={`Decrease ${STAT_LABELS[key]}`}
                onClick={() => setStat(key, character.stats[key] - 1)}
              >
                −
              </button>
              <span className="stat-value">
                {key === "emp" ? derived.empCurrent : character.stats[key]}
              </span>
              <button
                type="button"
                aria-label={`Increase ${STAT_LABELS[key]}`}
                onClick={() => setStat(key, character.stats[key] + 1)}
              >
                +
              </button>
            </div>
            {key === "emp" && derived.empCurrent !== character.stats[key] && (
              <span className="stat-base">base {character.stats[key]}</span>
            )}
          </div>
        ))}
      </div>

      <h2 className="spaced">Condition</h2>
      <div className="derived-grid">
        <div className="derived">
          <span className="derived-label">Hit Points</span>
          <span className="derived-value">
            {derived.currentHP} / {derived.maxHP}
          </span>
          <div className="hp-bar">
            <div
              className={`hp-fill ${derived.currentHP <= derived.seriouslyWounded ? "low" : ""}`}
              style={{
                width: `${Math.max(0, (derived.currentHP / derived.maxHP) * 100)}%`,
              }}
            />
          </div>
          <div className="row-buttons">
            <button type="button" onClick={() => setDamage(damage + 1)}>
              Damage
            </button>
            <button type="button" onClick={() => setDamage(damage - 1)}>
              Heal
            </button>
            <input
              className="tiny-input"
              type="number"
              min={0}
              value={damage}
              onChange={(e) => setDamage(Number(e.target.value))}
              aria-label="Damage taken"
            />
          </div>
        </div>

        <div className="derived">
          <span className="derived-label">Seriously Wounded</span>
          <span className="derived-value">{derived.seriouslyWounded}</span>
          <span className={`wound-state ${derived.woundState}`}>{woundLabel(derived.woundState)}</span>
          <span className="muted small">
            {derived.actionPenalty === 0
              ? "No wound penalty"
              : `${formatMod(derived.actionPenalty)} to all Actions${
                  derived.woundState === "mortally" ? " · −6 MOVE" : ""
                }`}
          </span>
        </div>

        <div className="derived">
          <span className="derived-label">Death Save</span>
          <span className="derived-value">{derived.deathSaveTarget}</span>
          <span className="muted small">
            roll 1d10 under BODY {derived.deathSave}
            {derived.criticalInjuries > 0
              ? ` − ${derived.criticalInjuries} critical injur${
                  derived.criticalInjuries === 1 ? "y" : "ies"
                }`
              : ""}
          </span>
          {derived.woundState === "mortally" && !character.dead && (
            <div className="row-buttons">
              <button type="button" onClick={onDeathSave}>
                Roll Death Save
              </button>
            </div>
          )}
        </div>

        <div className="derived">
          <span className="derived-label">Humanity</span>
          <span className="derived-value">
            {derived.humanityCurrent} / {derived.humanityMax}
          </span>
          <span className="muted small">
            EMP {derived.empCurrent} · permanent loss {derived.humanityLoss}
            {derived.cyberwarePsychosis ? " · CYBERPSYCHOSIS" : ""}
          </span>
        </div>
      </div>

      <h3>Critical Injuries</h3>
      {criticalInjuries.length === 0 ? (
        <p className="muted small">
          None. Add one from Gear → Critical Injuries.
        </p>
      ) : (
        <ul className="equip-list">
          {criticalInjuries.map((injury) => {
            const location = String(injury.system?.location ?? "");
            const deathSave = injury.system?.deathSaveIncrease === true;
            return (
              <li key={injury.id}>
                <span>
                  {injury.name}
                  {location ? <span className="muted small"> · {location}</span> : null}
                </span>
                <SourceBadge item={injury} />
                {deathSave && <span className="badge-danger">+1 Death Save</span>}
                <button
                  type="button"
                  className="ghost"
                  onClick={() => onRemoveCriticalInjury(injury.id)}
                >
                  remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
