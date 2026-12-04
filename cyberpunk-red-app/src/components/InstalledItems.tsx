import { useState } from "react";
import type { CatalogItem, Character } from "../types";
import { canInstall, hostAllowsUpgrades, hostSlots, installedIds, upgradeSize, usedSlots } from "../lib/upgrades";

interface Props {
  character: Character;
  host: CatalogItem;
  byId: Map<string, CatalogItem>;
  onInstall: (hostId: string, upgradeId: string) => void;
  onUninstall: (hostId: string, upgradeId: string) => void;
}

export function InstalledItems({
  character,
  host,
  byId,
  onInstall,
  onUninstall,
}: Props) {
  const [selected, setSelected] = useState("");
  const installed = installedIds(character, host.id)
    .map((id) => byId.get(id))
    .filter((item): item is CatalogItem => Boolean(item));

  if (!hostAllowsUpgrades(host) && installed.length === 0) return null;

  const candidates = (character.inventory ?? [])
    .filter((entry) => entry.equipped !== false)
    .map((entry) => byId.get(entry.catalogId))
    .filter((item): item is CatalogItem => {
      if (!item || item.type !== "itemUpgrade") return false;
      return canInstall(character, host, item, byId).ok;
    });

  const value = candidates.some((item) => item.id === selected)
    ? selected
    : candidates[0]?.id ?? "";
  const slots = hostSlots(host);
  const used = usedSlots(character, host, byId);

  return (
    <div className="installed-block">
      <div className="installed-head">
        <span>Installed</span>
        <span className="slot-meter">
          {slots > 0 ? `${used}/${slots} slots` : "no slot limit"}
        </span>
      </div>

      {installed.length > 0 && (
        <ul className="installed-list">
          {installed.map((item) => (
            <li key={item.id}>
              <span>
                {item.name}
                <span className="muted small"> · {upgradeSize(item)} slot</span>
              </span>
              <button
                type="button"
                className="ghost"
                aria-label={`Uninstall ${item.name}`}
                onClick={() => onUninstall(host.id, item.id)}
              >
                remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {candidates.length > 0 ? (
        <div className="installed-add">
          <select
            value={value}
            aria-label={`Upgrade for ${host.name}`}
            onChange={(e) => setSelected(e.target.value)}
          >
            {candidates.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="ghost"
            aria-label={`Install upgrade into ${host.name}`}
            onClick={() => {
              if (value) onInstall(host.id, value);
            }}
          >
            install
          </button>
        </div>
      ) : (
        <p className="muted small">No compatible upgrades owned.</p>
      )}
    </div>
  );
}
