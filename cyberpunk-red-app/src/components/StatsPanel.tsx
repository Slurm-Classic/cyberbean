import type { Character, DerivedStats, StatKey } from "../types";
import { STAT_KEYS, STAT_LABELS } from "../types";

interface Props {
  character: Character;
  derived: DerivedStats;
  onChange: (patch: Partial<Character>) => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function StatsPanel({ character, derived, onChange }: Props) {
  const damage = character.damage ?? 0;
  const currentHP = Math.max(0, derived.maxHP - damage);
  const woundState =
    currentHP <= 0
      ? "Mortally Wounded"
      : currentHP <= derived.seriouslyWounded
        ? "Seriously Wounded"
        : "Unharmed";

  const setStat = (key: StatKey, value: number) => {
    onChange({ stats: { ...character.stats, [key]: clamp(value, 1, 10) } });
  };

  return (
    <section className="panel">
      <h2>Stats</h2>
      <div className="stat-grid">
        {STAT_KEYS.map((key) => (
          <div className="stat" key={key}>
            <span className="stat-label">{STAT_LABELS[key]}</span>
            <div className="stepper">
              <button type="button" onClick={() => setStat(key, character.stats[key] - 1)}>
                −
              </button>
              <span className="stat-value">{character.stats[key]}</span>
              <button type="button" onClick={() => setStat(key, character.stats[key] + 1)}>
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="spaced">Condition</h2>
      <div className="derived-grid">
        <div className="derived">
          <span className="derived-label">Hit Points</span>
          <span className="derived-value">
            {currentHP} / {derived.maxHP}
          </span>
          <div className="hp-bar">
            <div
              className={`hp-fill ${currentHP <= derived.seriouslyWounded ? "low" : ""}`}
              style={{ width: `${Math.max(0, (currentHP / derived.maxHP) * 100)}%` }}
            />
          </div>
          <div className="row-buttons">
            <button type="button" onClick={() => onChange({ damage: damage + 1 })}>
              Damage
            </button>
            <button type="button" onClick={() => onChange({ damage: Math.max(0, damage - 1) })}>
              Heal
            </button>
            <input
              className="tiny-input"
              type="number"
              min={0}
              value={damage}
              onChange={(e) => onChange({ damage: Math.max(0, Number(e.target.value)) })}
              aria-label="Damage taken"
            />
          </div>
        </div>

        <div className="derived">
          <span className="derived-label">Seriously Wounded</span>
          <span className="derived-value">{derived.seriouslyWounded}</span>
          <span className="muted">{woundState}</span>
        </div>

        <div className="derived">
          <span className="derived-label">Death Save</span>
          <span className="derived-value">{derived.deathSave}</span>
          <span className="muted">roll 1d10 under BODY</span>
        </div>

        <div className="derived">
          <span className="derived-label">Humanity</span>
          <span className="derived-value">
            {derived.humanityCurrent} / {derived.humanityMax}
          </span>
          <span className="muted">
            EMP {derived.empCurrent} · loss {derived.humanityLoss}
            {derived.cyberwarePsychosis ? " · CYBERPSYCHOSIS" : ""}
          </span>
        </div>
      </div>
    </section>
  );
}
