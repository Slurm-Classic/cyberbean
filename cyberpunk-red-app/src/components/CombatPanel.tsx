import type { CatalogItem, Character, DerivedStats } from "../types";
import {
  armorSummary,
  attackBonus,
  formatMod,
  resolveEquipped,
  resolveItems,
} from "../lib/rules";
import { SourceBadge } from "./SourceBadge";

interface Props {
  character: Character;
  byId: Map<string, CatalogItem>;
  skills: CatalogItem[];
  derived: DerivedStats;
  onRoll: (label: string, modifier: number) => void;
  onDamage: (label: string, formula: string) => void;
}

export function CombatPanel({
  character,
  byId,
  skills,
  derived,
  onRoll,
  onDamage,
}: Props) {
  const weapons = resolveEquipped(character.weapons, byId);
  const armor = resolveItems(character.armor, byId);
  const sp = armorSummary(armor);

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <h2>Weapons</h2>
          <span className="muted">
            SP {sp.head} head / {sp.body} body
          </span>
        </div>

        {weapons.length === 0 && (
          <p className="muted">Add weapons from the Catalog tab.</p>
        )}

        <div className="combat-list">
          {weapons.map(({ entry, item }) => {
            const attack = attackBonus(character, item, skills, derived);
            const damage = String(item.system?.damage ?? "1d6");
            const rof = item.system?.rof ?? 1;

            return (
              <div className="combat-row" key={item.id}>
                <div className="combat-main">
                  <div className="catalog-name">
                    {item.name}
                    {entry.qty > 1 && <span className="qty">×{entry.qty}</span>}
                    <SourceBadge item={item} />
                  </div>
                  <div className="muted small">
                    {damage} damage · ROF {rof} · {attack.skillName || "no skill"}:
                    {" "}
                    {attack.found
                      ? `${formatMod(attack.stat)} stat ${formatMod(attack.skill)} skill${
                          attack.weaponMod ? ` ${formatMod(attack.weaponMod)} weapon` : ""
                        } = ${formatMod(attack.total)}`
                      : "skill not found"}
                  </div>
                </div>
                <div className="row-buttons">
                  <button
                    type="button"
                    onClick={() => onRoll(`${item.name} attack`, attack.total)}
                  >
                    Attack
                  </button>
                  <button
                    type="button"
                    onClick={() => onDamage(`${item.name} damage`, damage)}
                  >
                    Damage
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel">
        <h2>Armor</h2>
        {armor.length === 0 && <p className="muted">No armor equipped.</p>}
        <ul className="equip-list">
          {armor.map((item) => (
            <li key={item.id}>
              <span>{item.name}</span>
              <SourceBadge item={item} />
              <span className="muted small">
                SP {item.system?.headLocation?.sp ?? 0}/{item.system?.bodyLocation?.sp ?? 0}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
