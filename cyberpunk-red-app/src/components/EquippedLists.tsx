import type { CatalogItem, Character } from "../types";
import { resolveEquipped, resolveItems } from "../lib/rules";
import { SourceBadge } from "./SourceBadge";

interface Props {
  character: Character;
  byId: Map<string, CatalogItem>;
  onRemove: (kind: "weapon" | "armor" | "cyberware" | "gear", id: string) => void;
}

export function EquippedLists({ character, byId, onRemove }: Props) {
  const weapons = resolveEquipped(character.weapons, byId);
  const armor = resolveItems(character.armor, byId);
  const cyberware = resolveItems(character.cyberware, byId);
  const gear = resolveItems(character.gear, byId);

  return (
    <section className="panel">
      <h2>Equipped</h2>

      <h3>Weapons</h3>
      {weapons.length === 0 ? (
        <p className="muted small">None.</p>
      ) : (
        <ul className="equip-list">
          {weapons.map(({ entry, item }) => (
            <li key={item.id}>
              <span>
                {item.name}
                {entry.qty > 1 ? ` ×${entry.qty}` : ""}
              </span>
              <SourceBadge item={item} />
              <button type="button" className="ghost" onClick={() => onRemove("weapon", item.id)}>
                remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3>Armor</h3>
      {armor.length === 0 ? (
        <p className="muted small">None.</p>
      ) : (
        <ul className="equip-list">
          {armor.map((item) => (
            <li key={item.id}>
              <span>{item.name}</span>
              <SourceBadge item={item} />
              <button type="button" className="ghost" onClick={() => onRemove("armor", item.id)}>
                remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3>Cyberware</h3>
      {cyberware.length === 0 ? (
        <p className="muted small">None.</p>
      ) : (
        <ul className="equip-list">
          {cyberware.map((item) => (
            <li key={item.id}>
              <span>{item.name}</span>
              <SourceBadge item={item} />
              <span className="muted small">HL {item.system?.humanityLoss?.static ?? 0}</span>
              <button
                type="button"
                className="ghost"
                onClick={() => onRemove("cyberware", item.id)}
              >
                remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3>Gear</h3>
      {gear.length === 0 ? (
        <p className="muted small">None.</p>
      ) : (
        <ul className="equip-list">
          {gear.map((item) => (
            <li key={item.id}>
              <span>{item.name}</span>
              <SourceBadge item={item} />
              <button type="button" className="ghost" onClick={() => onRemove("gear", item.id)}>
                remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
