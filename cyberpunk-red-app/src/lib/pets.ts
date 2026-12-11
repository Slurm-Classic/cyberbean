import type { CatalogItem, Character, WoundState } from "../types";

export const PET_ATTRIBUTE_ORDER = [
  "INT",
  "REF",
  "DEX",
  "TECH",
  "COOL",
  "WILL",
  "MOVE",
  "BODY",
  "EMP",
] as const;

export interface PetAttack {
  name: string;
  combatNumber: number;
  rof?: number;
  damage: string;
}

export interface PetSkill {
  name: string;
  total: number;
}

function numberOrNull(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function petHp(item: CatalogItem): number {
  return Math.max(0, numberOrNull(item.system?.hp) ?? 0);
}

export function petSeriouslyWounded(item: CatalogItem): number {
  return Math.max(0, numberOrNull(item.system?.seriouslyWounded) ?? 0);
}

export function petDeathSave(item: CatalogItem): number {
  return Math.max(0, numberOrNull(item.system?.deathSave) ?? 0);
}

export function petLevel(item: CatalogItem): string {
  const level = item.system?.level;
  return typeof level === "string" && level.trim() ? level : "Cyberpet";
}

/** Armor can be a number, a string with a note, null, or an object with a note. */
export function petArmor(item: CatalogItem, location: "head" | "body"): string {
  const armor = item.system?.armor;
  if (!armor || typeof armor !== "object") return "—";
  const value = (armor as Record<string, unknown>)[location];
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") return String(value);
  if (typeof value === "string" && value.trim()) return value.trim();
  return "—";
}

export function petAttacks(item: CatalogItem): PetAttack[] {
  const attacks = item.system?.attacks;
  if (!Array.isArray(attacks)) return [];
  return attacks
    .filter((raw): raw is Record<string, unknown> => Boolean(raw) && typeof raw === "object")
    .map((raw) => ({
      name: typeof raw.name === "string" && raw.name.trim() ? raw.name : "Attack",
      combatNumber: numberOrNull(raw.combatNumber) ?? 0,
      rof: numberOrNull(raw.rof) ?? undefined,
      damage: typeof raw.damage === "string" ? raw.damage : "",
    }));
}

export function petSkills(item: CatalogItem): PetSkill[] {
  const skills = item.system?.skills;
  if (!skills || typeof skills !== "object") return [];
  return Object.entries(skills as Record<string, unknown>)
    .map(([name, value]) => ({ name, total: numberOrNull(value) ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function petAttributes(item: CatalogItem): Array<{ key: string; value: number }> {
  const attributes = item.system?.attributes;
  if (!attributes || typeof attributes !== "object") return [];
  return PET_ATTRIBUTE_ORDER.map((key) => ({
    key,
    value: numberOrNull((attributes as Record<string, unknown>)[key]) ?? 0,
  }));
}

export function petCurrentHp(item: CatalogItem, damage: number): number {
  const hp = petHp(item);
  const taken = Math.max(0, Math.floor(numberOrNull(damage) ?? 0));
  return Math.max(0, hp - Math.min(hp, taken));
}

export function petWoundState(item: CatalogItem, damage: number): WoundState {
  const current = petCurrentHp(item, damage);
  if (current <= 0) return "mortally";
  if (current <= petSeriouslyWounded(item)) return "seriously";
  return "unharmed";
}

/** Damage taken is clamped to the pet's HP; negative values become 0. */
export function clampPetDamage(item: CatalogItem, damage: number): number {
  const hp = petHp(item);
  const taken = Math.floor(numberOrNull(damage) ?? 0);
  return Math.max(0, Math.min(hp, taken));
}

export function setPetDamage(
  character: Character,
  item: CatalogItem,
  damage: number,
): Character {
  return {
    ...character,
    petDamage: { ...(character.petDamage ?? {}), [item.id]: clampPetDamage(item, damage) },
  };
}

export function healPet(character: Character, item: CatalogItem): Character {
  const petDamage = { ...(character.petDamage ?? {}) };
  petDamage[item.id] = 0;
  return { ...character, petDamage };
}
