import type { CatalogItem, Character, InventoryEntry, StatKey } from "../types";
import { STAT_KEYS } from "../types";
import {
  ammoAmount,
  armorLocationSP,
  cyberwareLoss,
  humanityLossValue,
  resolveDamage,
  shieldHitPoints,
  uid,
  weaponLoaded,
  weaponMagazine,
  type DamageOptions,
} from "./rules";
import type { Catalog } from "../data/catalog";

export function defaultStats(value = 6): Record<StatKey, number> {
  return STAT_KEYS.reduce((acc, key) => {
    acc[key] = value;
    return acc;
  }, {} as Record<StatKey, number>);
}

/** A handful of broadly useful skills so a fresh sheet isn't empty. */
const SEED_SKILLS = [
  "Handgun",
  "Athletics",
  "Perception",
  "Stealth",
  "Brawling",
  "Conversation",
  "Education",
  "Evasion",
  "First Aid",
];

export function newCharacter(catalog?: Catalog): Character {
  const now = new Date().toISOString();
  // Default to Solo so a fresh sheet opens in the app's original palette.
  const defaultRole =
    catalog?.roles.find((role) => role.name === "Solo") ?? catalog?.roles[0];
  const character: Character = {
    id: uid(),
    name: "New Edgerunner",
    handle: "",
    roleId: defaultRole?.id ?? null,
    roleRank: 4,
    stats: defaultStats(),
    damage: 0,
    skills: {},
    cyberware: [],
    weapons: [],
    armor: [],
    inventory: [],
    humanityLoss: 0,
    criticalInjuries: [],
    dead: false,
    armorAblation: {},
    shieldDamage: {},
    weaponAmmo: {},
    weaponLoaded: {},
    installedItems: {},
    ammoRounds: {},
    eurobucks: 500,
    notes: "",
    createdAt: now,
    updatedAt: now,
  };

  if (catalog) {
    for (const name of SEED_SKILLS) {
      const skill = catalog.skills.find((s) => s.name === name);
      if (skill) character.skills[skill.id] = 2;
    }
  }

  return character;
}

export function withTimestamp(character: Character): Character {
  return { ...character, updatedAt: new Date().toISOString() };
}

export function addItem(
  character: Character,
  item: CatalogItem,
  byId?: Map<string, CatalogItem>,
): Character {
  switch (item.type) {
    case "weapon": {
      const existing = character.weapons.find((w) => w.catalogId === item.id);
      const weapons = existing
        ? character.weapons.map((w) =>
            w.catalogId === item.id ? { ...w, qty: w.qty + 1 } : w,
          )
        : [...character.weapons, { catalogId: item.id, qty: 1, equipped: true }];
      return { ...character, weapons };
    }
    case "armor":
      return character.armor.includes(item.id)
        ? character
        : { ...character, armor: [...character.armor, item.id] };
    case "cyberware": {
      if (character.cyberware.includes(item.id)) return character;
      // Freeze legacy sheets at their current loss before adding more chrome.
      const base =
        character.humanityLoss ?? (byId ? cyberwareLoss(character.cyberware, byId) : 0);
      return {
        ...character,
        cyberware: [...character.cyberware, item.id],
        humanityLoss: base + humanityLossValue(item),
      };
    }
    case "criticalInjury": {
      const injuries = character.criticalInjuries ?? [];
      return injuries.includes(item.id)
        ? character
        : { ...character, criticalInjuries: [...injuries, item.id] };
    }
    default: {
      const inventory = character.inventory ?? [];
      const index = inventory.findIndex((entry) => entry.catalogId === item.id);
      return {
        ...character,
        inventory:
          index >= 0
            ? inventory.map((entry, i) =>
                i === index ? { ...entry, qty: entry.qty + 1 } : entry,
              )
            : [...inventory, { catalogId: item.id, qty: 1, equipped: true }],
      };
    }
  }
}

export function inventoryQty(character: Character, id: string): number {
  return (character.inventory ?? [])
    .filter((entry) => entry.catalogId === id)
    .reduce((sum, entry) => sum + entry.qty, 0);
}

export function toggleInventoryEquipped(character: Character, id: string): Character {
  const inventory = character.inventory ?? [];
  const index = inventory.findIndex((entry) => entry.catalogId === id);
  if (index < 0) return character;
  return {
    ...character,
    inventory: inventory.map((entry, i) =>
      i === index ? { ...entry, equipped: entry.equipped === false } : entry,
    ),
  };
}

function cleanInstalledReferences(character: Character, id: string): Character {
  const installed = character.installedItems;
  if (!installed) return character;
  const next: Record<string, string[]> = {};
  for (const [hostId, children] of Object.entries(installed)) {
    if (hostId === id) continue;
    const filtered = children.filter((childId) => childId !== id);
    if (filtered.length > 0) next[hostId] = filtered;
  }
  return { ...character, installedItems: next };
}

export function removeInventory(
  character: Character,
  id: string,
  qty = 1,
  preserveAmmoSelection = false,
): Character {
  const inventory = character.inventory ?? [];
  const index = inventory.findIndex((entry) => entry.catalogId === id);
  const next =
    index >= 0
      ? inventory
          .map((entry, i) =>
            i === index ? { ...entry, qty: entry.qty - qty } : entry,
          )
          .filter((entry) => entry.qty > 0)
      : inventory;

  // If the last copy of this ammo is gone, clear any weapon that selected it.
  let weaponAmmo = character.weaponAmmo;
  const remaining = next
    .filter((entry) => entry.catalogId === id)
    .reduce((sum, entry) => sum + entry.qty, 0);
  if (
    !preserveAmmoSelection &&
    remaining === 0 &&
    (character.ammoRounds?.[id] ?? 0) === 0 &&
    weaponAmmo
  ) {
    const copy = { ...weaponAmmo };
    for (const [weaponId, ammoId] of Object.entries(copy)) {
      if (ammoId === id) delete copy[weaponId];
    }
    weaponAmmo = copy;
  }

  let nextCharacter: Character = { ...character, inventory: next, weaponAmmo };
  if (remaining === 0) nextCharacter = cleanInstalledReferences(nextCharacter, id);
  return nextCharacter;
}

export function removeItem(
  character: Character,
  kind: "weapon" | "armor" | "cyberware" | "inventory" | "criticalInjury",
  id: string,
  byId?: Map<string, CatalogItem>,
): Character {
  switch (kind) {
    case "weapon": {
      const weapons = character.weapons
        .map((w) => (w.catalogId === id ? { ...w, qty: w.qty - 1 } : w))
        .filter((w) => w.qty > 0);
      const weaponAmmo = { ...(character.weaponAmmo ?? {}) };
      const weaponLoaded = { ...(character.weaponLoaded ?? {}) };
      if (!weapons.some((w) => w.catalogId === id)) {
        delete weaponAmmo[id];
        delete weaponLoaded[id];
        return cleanInstalledReferences(
          { ...character, weapons, weaponAmmo, weaponLoaded },
          id,
        );
      }
      return { ...character, weapons, weaponAmmo, weaponLoaded };
    }
    case "armor": {
      const armor = character.armor.filter((x) => x !== id);
      const armorAblation = { ...(character.armorAblation ?? {}) };
      const shieldDamage = { ...(character.shieldDamage ?? {}) };
      delete armorAblation[id];
      delete shieldDamage[id];
      return cleanInstalledReferences(
        { ...character, armor, armorAblation, shieldDamage },
        id,
      );
    }
    case "cyberware": {
      // Humanity loss is permanent: removing chrome freezes the loss, it does
      // not refund it.
      const base =
        character.humanityLoss ?? (byId ? cyberwareLoss(character.cyberware, byId) : 0);
      return cleanInstalledReferences(
        {
          ...character,
          humanityLoss: base,
          cyberware: character.cyberware.filter((x) => x !== id),
        },
        id,
      );
    }
    case "criticalInjury":
      return {
        ...character,
        criticalInjuries: (character.criticalInjuries ?? []).filter((x) => x !== id),
      };
    default:
      return removeInventory(character, id);
  }
}

export interface AppliedDamageResult {
  character: Character;
  incoming: number;
  remaining: number;
  sp: number;
  hpLoss: number;
  ablated: number;
  shieldAbsorbed: number;
  shieldId?: string;
  location: "head" | "body";
}

/**
 * Apply damage to this character: shield first, then the highest SP for the
 * location, then HP. Ablation is applied to every worn piece in that location
 * when damage penetrates.
 */
export function applyDamage(
  character: Character,
  armor: CatalogItem[],
  amount: number,
  location: "head" | "body",
  options: DamageOptions = {},
): AppliedDamageResult {
  let next = character;
  let remaining = Math.max(0, Math.floor(amount));
  let shieldAbsorbed = 0;
  let shieldId: string | undefined;

  if (location === "body") {
    const shield = armor.find((item) => {
      if (!item.system?.isShield) return false;
      return shieldHitPoints(item, character.shieldDamage ?? {}).current > 0;
    });

    if (shield) {
      const hp = shieldHitPoints(shield, character.shieldDamage ?? {});
      const baseSP = Math.max(
        Number(shield.system?.headLocation?.sp ?? 0) || 0,
        Number(shield.system?.bodyLocation?.sp ?? 0) || 0,
      );
      const effectiveSP =
        options.isMelee || options.armorPiercing ? Math.ceil(baseSP / 2) : baseSP;
      const afterSP = Math.max(0, remaining - effectiveSP);
      const absorbed = Math.min(afterSP, hp.current);
      if (absorbed > 0) {
        shieldId = shield.id;
        shieldAbsorbed = absorbed;
        next = {
          ...next,
          shieldDamage: {
            ...(next.shieldDamage ?? {}),
            [shield.id]: (next.shieldDamage?.[shield.id] ?? 0) + absorbed,
          },
        };
      }
      remaining = afterSP - absorbed;
    }
  }

  const covers =
    location === "head"
      ? (item: CatalogItem) => !item.system?.isShield && item.system?.isHeadLocation === true
      : (item: CatalogItem) => !item.system?.isShield && item.system?.isBodyLocation === true;
  const pieces = armor.filter(covers);
  const sp = pieces.reduce(
    (max, item) => Math.max(max, armorLocationSP(item, location, next.armorAblation)),
    0,
  );
  const resolution = resolveDamage(remaining, sp, options);

  if (resolution.hpLoss > 0) {
    const ablation = { ...(next.armorAblation ?? {}) };
    for (const piece of pieces) {
      ablation[piece.id] = (ablation[piece.id] ?? 0) + resolution.ablated;
    }
    next = {
      ...next,
      armorAblation: ablation,
      damage: Math.max(0, next.damage ?? 0) + resolution.hpLoss,
    };
  }

  return {
    character: next,
    incoming: Math.max(0, Math.floor(amount)),
    remaining,
    sp,
    hpLoss: resolution.hpLoss,
    ablated: resolution.ablated,
    shieldAbsorbed,
    shieldId,
    location,
  };
}

export function repairArmor(character: Character, id?: string): Character {
  if (id) {
    return {
      ...character,
      armorAblation: { ...(character.armorAblation ?? {}), [id]: 0 },
      shieldDamage: { ...(character.shieldDamage ?? {}), [id]: 0 },
    };
  }
  return { ...character, armorAblation: {}, shieldDamage: {} };
}

export function setWeaponAmmo(
  character: Character,
  weaponId: string,
  ammoId: string | null,
): Character {
  const weaponAmmo = { ...(character.weaponAmmo ?? {}) };
  if (ammoId) weaponAmmo[weaponId] = ammoId;
  else delete weaponAmmo[weaponId];
  return { ...character, weaponAmmo };
}

export function setWeaponLoaded(
  character: Character,
  item: CatalogItem,
  loaded: number,
): Character {
  const max = weaponMagazine(item);
  return {
    ...character,
    weaponLoaded: {
      ...(character.weaponLoaded ?? {}),
      [item.id]: Math.max(0, Math.min(max, Math.floor(loaded))),
    },
  };
}

export function reloadWeapon(character: Character, item: CatalogItem): Character {
  const max = weaponMagazine(item);
  return {
    ...character,
    weaponLoaded: { ...(character.weaponLoaded ?? {}), [item.id]: max },
  };
}

export interface ReloadResult {
  character: Character;
  loaded: number;
  needed: number;
  consumedBoxes: number;
  consumedRounds: number;
  ammoName?: string;
  outOfAmmo: boolean;
  basic: boolean;
}

/**
 * Reload from the selected ammo: loose rounds first, then whole boxes.
 * Basic ammo (no selected ammo) remains unlimited in this build.
 */
export function reloadWithAmmo(
  character: Character,
  item: CatalogItem,
  byId: Map<string, CatalogItem>,
): ReloadResult {
  const max = weaponMagazine(item);
  const current = weaponLoaded(character, item);
  const needed = Math.max(0, max - current);
  if (needed === 0) {
    return {
      character,
      loaded: current,
      needed,
      consumedBoxes: 0,
      consumedRounds: 0,
      outOfAmmo: false,
      basic: false,
    };
  }

  const selectedId = character.weaponAmmo?.[item.id];
  if (!selectedId) {
    return {
      character: { ...character, weaponLoaded: { ...(character.weaponLoaded ?? {}), [item.id]: max } },
      loaded: max,
      needed,
      consumedBoxes: 0,
      consumedRounds: 0,
      outOfAmmo: false,
      basic: true,
    };
  }

  const ammo = byId.get(selectedId);
  if (!ammo) {
    return {
      character,
      loaded: current,
      needed,
      consumedBoxes: 0,
      consumedRounds: 0,
      outOfAmmo: true,
      basic: false,
    };
  }

  let loose = Math.max(0, character.ammoRounds?.[ammo.id] ?? 0);
  let boxes = (character.inventory ?? [])
    .filter((entry) => entry.catalogId === ammo.id)
    .reduce((sum, entry) => sum + entry.qty, 0);
  const perBox = ammoAmount(ammo);
  let taken = 0;
  let consumedBoxes = 0;

  const fromLoose = Math.min(needed, loose);
  loose -= fromLoose;
  taken += fromLoose;

  while (taken < needed && boxes > 0) {
    boxes -= 1;
    consumedBoxes += 1;
    loose += perBox;
    const batch = Math.min(needed - taken, loose);
    loose -= batch;
    taken += batch;
  }

  if (taken === 0) {
    return {
      character,
      loaded: current,
      needed,
      consumedBoxes: 0,
      consumedRounds: 0,
      ammoName: ammo.name,
      outOfAmmo: true,
      basic: false,
    };
  }

  let next: Character = {
    ...character,
    ammoRounds: { ...(character.ammoRounds ?? {}), [ammo.id]: loose },
  };
  if (consumedBoxes > 0) {
    next = removeInventory(next, ammo.id, consumedBoxes, true);
  }
  next = {
    ...next,
    weaponLoaded: { ...(next.weaponLoaded ?? {}), [item.id]: current + taken },
  };

  return {
    character: next,
    loaded: current + taken,
    needed,
    consumedBoxes,
    consumedRounds: taken,
    ammoName: ammo.name,
    outOfAmmo: false,
    basic: false,
  };
}

export function consumeRounds(character: Character, item: CatalogItem, count: number): Character {
  const max = weaponMagazine(item);
  if (max <= 0) return character;
  const loaded = weaponLoaded(character, item);
  return {
    ...character,
    weaponLoaded: {
      ...(character.weaponLoaded ?? {}),
      [item.id]: Math.max(0, loaded - Math.max(0, Math.floor(count))),
    },
  };
}
