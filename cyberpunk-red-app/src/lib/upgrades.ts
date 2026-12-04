import type { CatalogItem, Character } from "../types";

type SystemMap = Record<string, unknown>;

interface ModifierValue {
  type?: string;
  value?: unknown;
  isSituational?: boolean;
}

export function hostSlots(host: CatalogItem): number {
  return Math.max(0, Number(host.system?.installedItems?.slots ?? 0) || 0);
}

export function hostAllowsUpgrades(host: CatalogItem): boolean {
  return host.system?.installedItems?.allowed === true;
}

/**
 * Upgrades with size 0 are treated as one slot to avoid unlimited stacking.
 * Hosts with slots 0 and `allowed: true` are treated as non-slotted/unlimited.
 */
export function upgradeSize(item: CatalogItem): number {
  return Math.max(1, Number(item.system?.size ?? 1) || 1);
}

export function installedIds(character: Character, hostId: string): string[] {
  return character.installedItems?.[hostId] ?? [];
}

export function usedSlots(
  character: Character,
  host: CatalogItem,
  byId: Map<string, CatalogItem>,
): number {
  return installedIds(character, host.id).reduce((sum, id) => {
    const child = byId.get(id);
    return sum + (child ? upgradeSize(child) : 0);
  }, 0);
}

export interface InstallCheck {
  ok: boolean;
  reason?: string;
}

export function canInstall(
  character: Character,
  host: CatalogItem,
  upgrade: CatalogItem,
  byId: Map<string, CatalogItem>,
): InstallCheck {
  if (host.id === upgrade.id) return { ok: false, reason: "Cannot install an item into itself." };
  if (!hostAllowsUpgrades(host)) return { ok: false, reason: "Host accepts no installed items." };

  const allowedTypes = (host.system?.installedItems?.allowedTypes ?? []) as string[];
  if (allowedTypes.length > 0 && !allowedTypes.includes(upgrade.type)) {
    return { ok: false, reason: `Host accepts: ${allowedTypes.join(", ")}.` };
  }

  if (installedIds(character, host.id).includes(upgrade.id)) {
    return { ok: false, reason: "Already installed." };
  }

  const owned = (character.inventory ?? []).some(
    (entry) => entry.catalogId === upgrade.id && entry.qty > 0 && entry.equipped !== false,
  );
  if (!owned) return { ok: false, reason: "Not in inventory." };

  const slots = hostSlots(host);
  if (slots > 0) {
    const used = usedSlots(character, host, byId);
    if (used + upgradeSize(upgrade) > slots) {
      return { ok: false, reason: `No free slots (${used}/${slots}).` };
    }
  }

  return { ok: true };
}

export function installUpgrade(
  character: Character,
  hostId: string,
  upgradeId: string,
  byId: Map<string, CatalogItem>,
): Character {
  const host = byId.get(hostId);
  const upgrade = byId.get(upgradeId);
  if (!host || !upgrade || !canInstall(character, host, upgrade, byId).ok) {
    return character;
  }

  const installedItems = { ...(character.installedItems ?? {}) };
  installedItems[hostId] = [...(installedItems[hostId] ?? []), upgradeId];
  return { ...character, installedItems };
}

export function uninstallUpgrade(
  character: Character,
  hostId: string,
  upgradeId: string,
): Character {
  const installedItems = { ...(character.installedItems ?? {}) };
  const next = (installedItems[hostId] ?? []).filter((id) => id !== upgradeId);
  if (next.length > 0) installedItems[hostId] = next;
  else delete installedItems[hostId];
  return { ...character, installedItems };
}

function cloneSystem(system: SystemMap | undefined): SystemMap {
  const source = system ?? {};
  const copy: SystemMap = { ...source };
  for (const key of [
    "magazine",
    "headLocation",
    "bodyLocation",
    "shieldHitPoints",
    "installedItems",
  ]) {
    if (source[key] && typeof source[key] === "object") {
      copy[key] = { ...(source[key] as SystemMap) };
    }
  }
  return copy;
}

function numeric(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function applyNumeric(
  target: SystemMap,
  path: string[],
  value: unknown,
  mode: "modifier" | "override",
) {
  let node: SystemMap = target;
  for (const key of path.slice(0, -1)) {
    if (!node[key] || typeof node[key] !== "object") node[key] = {};
    node = node[key] as SystemMap;
  }
  const key = path[path.length - 1];
  if (mode === "override") {
    node[key] = value;
    return;
  }
  const n = numeric(value);
  if (n === null) return;
  const current = numeric(node[key]) ?? 0;
  node[key] = current + n;
}

/**
 * Applies installed upgrade modifiers to a copy of the host. Situational
 * modifiers are skipped until the UI has a situational toggle.
 */
export function effectiveItem(
  host: CatalogItem,
  installed: string[],
  byId: Map<string, CatalogItem>,
): CatalogItem {
  const system = cloneSystem(host.system);
  for (const id of installed) {
    const child = byId.get(id);
    const modifiers = child?.system?.modifiers;
    if (!modifiers || typeof modifiers !== "object") continue;

    for (const [key, raw] of Object.entries(modifiers as Record<string, ModifierValue>)) {
      if (!raw || typeof raw !== "object") continue;
      if (raw.isSituational === true) continue;
      if (raw.value === null || raw.value === undefined) continue;
      const mode = raw.type === "override" ? "override" : "modifier";

      switch (key) {
        case "magazine":
          applyNumeric(system, ["magazine", "max"], raw.value, mode);
          break;
        case "attackmod":
          applyNumeric(system, ["attackmod"], raw.value, mode);
          break;
        case "rof":
          applyNumeric(system, ["rof"], raw.value, mode);
          break;
        case "sdp":
          applyNumeric(system, ["sdp"], raw.value, mode);
          break;
        case "seats":
          applyNumeric(system, ["seats"], raw.value, mode);
          break;
        case "speedCombat":
          applyNumeric(system, ["speedCombat"], raw.value, mode);
          break;
        case "shieldHp":
          applyNumeric(system, ["shieldHitPoints", "max"], raw.value, mode);
          break;
        case "headSp":
          applyNumeric(system, ["headLocation", "sp"], raw.value, mode);
          break;
        case "bodySp":
          applyNumeric(system, ["bodyLocation", "sp"], raw.value, mode);
          break;
        case "slots":
          applyNumeric(system, ["installedItems", "slots"], raw.value, mode);
          break;
        case "damage":
          if (mode === "override" || typeof raw.value === "string") {
            system.damage = raw.value;
          } else {
            const n = numeric(raw.value);
            const current = numeric(system.damage);
            if (n !== null && current !== null) system.damage = current + n;
          }
          break;
        default:
          // Unknown modifier keys are preserved for future rules.
          break;
      }
    }
  }

  const installedItems = (system.installedItems ?? {}) as SystemMap;
  system.installedItems = {
    ...installedItems,
    list: installed,
    usedSlots: installed.reduce((sum, id) => {
      const child = byId.get(id);
      return sum + (child ? upgradeSize(child) : 0);
    }, 0),
    slots: Number(installedItems.slots ?? 0) || 0,
  };

  return { ...host, system };
}
