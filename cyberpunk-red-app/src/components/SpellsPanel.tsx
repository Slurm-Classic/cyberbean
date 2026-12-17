import { useState } from "react";
import type { CatalogItem, Character, DerivedStats } from "../types";
import { resolveInventory } from "../lib/rules";
import { hasEnhancedSpell, spellDamage, spellHpCost, spellVariant } from "../lib/spells";
import { SourceBadge } from "./SourceBadge";

interface Props {
  character: Character;
  byId: Map<string, CatalogItem>;
  derived: DerivedStats;
  onChange: (patch: Partial<Character>) => void;
  onCast: (item: CatalogItem, enhanced: boolean, dv: number | null) => void;
}

function effectTags(item: CatalogItem): string[] {
  const tags = item.system?.effectTags;
  return Array.isArray(tags) ? tags.filter((tag): tag is string => typeof tag === "string") : [];
}

export function SpellsPanel({ character, byId, derived, onChange, onCast }: Props) {
  const [dv, setDv] = useState("");

  const spells = resolveInventory(character.inventory ?? [], byId)
    .map((row) => row.item)
    .filter((item) => item.type === "spell");

  const parsedDv = dv.trim() === "" ? null : Math.floor(Number(dv));
  const dvValue = parsedDv !== null && Number.isFinite(parsedDv) ? Math.max(0, parsedDv) : null;

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Spells</h2>
        <span className="muted small">
          HP {derived.currentHP} / {derived.maxHP}
        </span>
      </div>

      <p className="muted small">
        Elflines Online casting costs HP directly and uses INT + Magic + 1d10 against the spell's
        range DV. An elf knows at most 3 spells from a Spellstone.
      </p>

      <div className="panel-toolbar">
        <label className="inline-field">
          Magic (INT)
          <input
            type="number"
            min={0}
            max={10}
            value={character.magicSkill ?? 0}
            onChange={(e) =>
              onChange({ magicSkill: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })
            }
            aria-label="Magic skill level"
          />
        </label>

        <label className="inline-field">
          Range DV
          <input
            type="number"
            min={0}
            placeholder="manual"
            value={dv}
            onChange={(e) => setDv(e.target.value)}
            aria-label="Spell range DV"
          />
        </label>

        <span className="muted small">
          {spells.length} spell{spells.length === 1 ? "" : "s"} known
        </span>
      </div>

      {spells.length === 0 ? (
        <p className="muted">No spells known. Add them from Gear → Spells.</p>
      ) : (
        <ul className="spell-list">
          {spells.map((item) => {
            const standard = spellVariant(item, false);
            const enhanced = spellVariant(item, true);
            const standardCost = spellHpCost(item, false);
            const enhancedCost = spellHpCost(item, true);
            const standardDamage = spellDamage(item, false);
            const enhancedDamage = spellDamage(item, true);
            const canEnhance = hasEnhancedSpell(item);
            return (
              <li className="spell" key={item.id}>
                <div className="spell-head">
                  <span className="spell-name">{item.name}</span>
                  <SourceBadge item={item} />
                </div>

                <div className="spell-stats">
                  <span>HP {standardCost}</span>
                  <span>{standard.range ?? "—"}</span>
                  <span>
                    {standardDamage ? `DMG ${standardDamage}` : "No damage"}
                  </span>
                  {standard.elementality && standard.elementality !== "None" ? (
                    <span>{standard.elementality}</span>
                  ) : null}
                  {effectTags(item).map((tag) => (
                    <span className="spell-tag" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>

                {canEnhance ? (
                  <p className="muted small">
                    Enhanced: HP {enhancedCost} · {enhanced.range ?? "—"} ·{" "}
                    {enhancedDamage ?? "No damage"}
                    {enhanced.elementality && enhanced.elementality !== "None"
                      ? ` · ${enhanced.elementality}`
                      : ""}
                  </p>
                ) : null}

                <div className="spell-actions">
                  <button
                    type="button"
                    disabled={character.dead === true}
                    onClick={() => onCast(item, false, dvValue)}
                  >
                    Cast{standardCost > 0 ? ` (${standardCost} HP)` : ""}
                  </button>
                  {canEnhance ? (
                    <button
                      type="button"
                      className="ghost"
                      disabled={character.dead === true}
                      onClick={() => onCast(item, true, dvValue)}
                    >
                      Cast enhanced{enhancedCost > 0 ? ` (${enhancedCost} HP)` : ""}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
