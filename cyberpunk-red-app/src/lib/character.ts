import type { CatalogItem, Character, StatKey } from "../types";
import { STAT_KEYS } from "../types";
import { cyberwareLoss, humanityLossValue, uid } from "./rules";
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
    gear: [],
    humanityLoss: 0,
    criticalInjuries: [],
    dead: false,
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
    default:
      return character.gear.includes(item.id)
        ? character
        : { ...character, gear: [...character.gear, item.id] };
  }
}

export function removeItem(
  character: Character,
  kind: "weapon" | "armor" | "cyberware" | "gear" | "criticalInjury",
  id: string,
  byId?: Map<string, CatalogItem>,
): Character {
  switch (kind) {
    case "weapon":
      return {
        ...character,
        weapons: character.weapons
          .map((w) => (w.catalogId === id ? { ...w, qty: w.qty - 1 } : w))
          .filter((w) => w.qty > 0),
      };
    case "armor":
      return { ...character, armor: character.armor.filter((x) => x !== id) };
    case "cyberware": {
      // Humanity loss is permanent: removing chrome freezes the loss, it does
      // not refund it.
      const base =
        character.humanityLoss ?? (byId ? cyberwareLoss(character.cyberware, byId) : 0);
      return {
        ...character,
        humanityLoss: base,
        cyberware: character.cyberware.filter((x) => x !== id),
      };
    }
    case "criticalInjury":
      return {
        ...character,
        criticalInjuries: (character.criticalInjuries ?? []).filter((x) => x !== id),
      };
    default:
      return { ...character, gear: character.gear.filter((x) => x !== id) };
  }
}
