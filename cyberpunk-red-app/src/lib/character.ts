import type { CatalogItem, Character, StatKey } from "../types";
import { STAT_KEYS } from "../types";
import { uid } from "./rules";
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

export function addItem(character: Character, item: CatalogItem): Character {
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
    case "cyberware":
      return character.cyberware.includes(item.id)
        ? character
        : { ...character, cyberware: [...character.cyberware, item.id] };
    default:
      return character.gear.includes(item.id)
        ? character
        : { ...character, gear: [...character.gear, item.id] };
  }
}

export function removeItem(
  character: Character,
  kind: "weapon" | "armor" | "cyberware" | "gear",
  id: string,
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
    case "cyberware":
      return { ...character, cyberware: character.cyberware.filter((x) => x !== id) };
    default:
      return { ...character, gear: character.gear.filter((x) => x !== id) };
  }
}
