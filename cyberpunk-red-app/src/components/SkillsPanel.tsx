import { useMemo, useState } from "react";
import type { CatalogItem, Character, DerivedStats, StatKey } from "../types";
import { SKILL_CATEGORIES, STAT_LABELS } from "../types";
import { effectiveStatValue } from "../lib/rules";
import { SourceBadge } from "./SourceBadge";

interface Props {
  skills: CatalogItem[];
  character: Character;
  derived: DerivedStats;
  onSetSkill: (id: string, level: number) => void;
  onRoll: (label: string, modifier: number) => void;
}

export function SkillsPanel({
  skills,
  character,
  derived,
  onSetSkill,
  onRoll,
}: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [trainedOnly, setTrainedOnly] = useState(false);

  const invested = useMemo(
    () => Object.values(character.skills).reduce((a, b) => a + b, 0),
    [character.skills],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return skills.filter((skill) => {
      const level = character.skills[skill.id] ?? 0;
      if (trainedOnly && level === 0) return false;
      if (category !== "all" && skill.system?.category !== category) return false;
      if (needle && !skill.name.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [skills, character.skills, query, category, trainedOnly]);

  const groups = useMemo(() => {
    const map = new Map<string, CatalogItem[]>();
    for (const skill of filtered) {
      const key = String(skill.system?.category ?? "other");
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(skill);
    }
    return map;
  }, [filtered]);

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Skills</h2>
        <span className="muted">{invested} points invested</span>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search skills…"
          aria-label="Search skills"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          value={category}
          aria-label="Filter skills by category"
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All categories</option>
          {SKILL_CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={trainedOnly}
            onChange={(e) => setTrainedOnly(e.target.checked)}
          />
          Trained only
        </label>
      </div>

      {filtered.length === 0 && <p className="muted">No matching skills.</p>}

      {[...groups.entries()].map(([key, list]) => (
        <div className="skill-group" key={key}>
          <h3>{SKILL_CATEGORIES.find((c) => c.key === key)?.label ?? key}</h3>
          <div className="skill-list">
            {list.map((skill) => {
              const statKey = (skill.system?.stat ?? "int") as StatKey;
              const stat = effectiveStatValue(character, statKey, derived);
              const level = character.skills[skill.id] ?? 0;
              const total = stat + level;

              return (
                <div className="skill-row" key={skill.id}>
                  <div className="skill-name">
                    {skill.name}
                    <SourceBadge item={skill} />
                  </div>
                  <span className="stat-tag">{STAT_LABELS[statKey]}</span>
                  <div className="stepper small">
                    <button
                      type="button"
                      aria-label={`Decrease ${skill.name}`}
                      onClick={() => onSetSkill(skill.id, Math.max(0, level - 1))}
                    >
                      −
                    </button>
                    <span>{level}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${skill.name}`}
                      onClick={() => onSetSkill(skill.id, Math.min(10, level + 1))}
                    >
                      +
                    </button>
                  </div>
                  <span className="skill-total">{total}</span>
                  <button
                    type="button"
                    className="roll"
                    aria-label={`Roll ${skill.name}`}
                    onClick={() => onRoll(skill.name, total)}
                  >
                    Roll
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
