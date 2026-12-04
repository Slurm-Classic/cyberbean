import { Fragment } from "react";
import type { CatalogItem, Character } from "../types";
import { ITEM_TYPE_LABELS } from "../types";
import { resolveEquipped, resolveInventory, resolveItems } from "../lib/rules";
import { InstalledItems } from "./InstalledItems";
import { SourceBadge } from "./SourceBadge";

interface Props {
  character: Character;
  byId: Map<string, CatalogItem>;
  onRemove: (
    kind: "weapon" | "armor" | "cyberware" | "inventory" | "criticalInjury",
    id: string,
  ) => void;
  onInstall: (hostId: string, upgradeId: string) => void;
  onUninstall: (hostId: string, upgradeId: string) => void;
  onToggleEquipped: (id: string) => void;
}

const TYPE_ORDER = Object.keys(ITEM_TYPE_LABELS);

export function EquippedLists({
  character,
  byId,
  onRemove,
  onInstall,
  onUninstall,
  onToggleEquipped,
}: Props) {
  const weapons = resolveEquipped(character.weapons, byId);
  const armor = resolveItems(character.armor, byId);
  const cyberware = resolveItems(character.cyberware, byId);
  const inventory = resolveInventory(character.inventory ?? [], byId);

  const groups = new Map<string, typeof inventory>();
  for (const row of inventory) {
    const list = groups.get(row.item.type) ?? [];
    list.push(row);
    groups.set(row.item.type, list);
  }

  const installedFor = (item: CatalogItem) => (
    <InstalledItems
      character={character}
      host={item}
      byId={byId}
      onInstall={onInstall}
      onUninstall={onUninstall}
    />
  );

  return (
    <section className="panel">
      <h2>Equipped</h2>

      <h3>Weapons</h3>
      {weapons.length === 0 ? (
        <p className="muted small">None.</p>
      ) : (
        <ul className="equip-list">
          {weapons.map(({ entry, item }) => (
            <Fragment key={item.id}>
              <li>
                <span>
                  {item.name}
                  {entry.qty > 1 ? ` ×${entry.qty}` : ""}
                </span>
                <SourceBadge item={item} />
                <button
                  type="button"
                  className="ghost"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onRemove("weapon", item.id)}
                >
                  remove
                </button>
              </li>
              <li className="installed-row">{installedFor(item)}</li>
            </Fragment>
          ))}
        </ul>
      )}

      <h3>Armor</h3>
      {armor.length === 0 ? (
        <p className="muted small">None.</p>
      ) : (
        <ul className="equip-list">
          {armor.map((item) => (
            <Fragment key={item.id}>
              <li>
                <span>{item.name}</span>
                <SourceBadge item={item} />
                <button
                  type="button"
                  className="ghost"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onRemove("armor", item.id)}
                >
                  remove
                </button>
              </li>
              <li className="installed-row">{installedFor(item)}</li>
            </Fragment>
          ))}
        </ul>
      )}

      <h3>Cyberware</h3>
      {cyberware.length === 0 ? (
        <p className="muted small">None.</p>
      ) : (
        <ul className="equip-list">
          {cyberware.map((item) => (
            <Fragment key={item.id}>
              <li>
                <span>{item.name}</span>
                <SourceBadge item={item} />
                <span className="muted small">HL {item.system?.humanityLoss?.static ?? 0}</span>
                <button
                  type="button"
                  className="ghost"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => onRemove("cyberware", item.id)}
                >
                  remove
                </button>
              </li>
              <li className="installed-row">{installedFor(item)}</li>
            </Fragment>
          ))}
        </ul>
      )}

      {[...groups.entries()]
        .sort((a, b) => {
          const ai = TYPE_ORDER.indexOf(a[0]);
          const bi = TYPE_ORDER.indexOf(b[0]);
          return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
        })
        .map(([type, rows]) => (
          <div key={type}>
            <h3>{ITEM_TYPE_LABELS[type] ?? type}</h3>
            <ul className="equip-list">
              {rows.map(({ entry, item }) => (
                <Fragment key={item.id}>
                  <li>
                    <span>
                      {item.name}
                      {entry.qty > 1 ? ` ×${entry.qty}` : ""}
                    </span>
                    <SourceBadge item={item} />
                    <button
                      type="button"
                      className="ghost"
                      aria-label={`${entry.equipped === false ? "Equip" : "Stow"} ${item.name}`}
                      onClick={() => onToggleEquipped(item.id)}
                    >
                      {entry.equipped === false ? "equip" : "stow"}
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => onRemove("inventory", item.id)}
                    >
                      remove
                    </button>
                  </li>
                  <li className="installed-row">{installedFor(item)}</li>
                </Fragment>
              ))}
            </ul>
          </div>
        ))}
    </section>
  );
}
