import type { CatalogItem, Character } from "../types";

/** One printed form of an Elflines Online spell. */
export interface SpellVariant {
  range?: string;
  hpCost?: string;
  damage?: string;
  elementality?: string;
}

function rawVariant(item: CatalogItem, enhanced: boolean): Record<string, unknown> {
  const system = item.system ?? {};
  const source = enhanced ? system.enhanced : system.standard;
  return source && typeof source === "object" ? (source as Record<string, unknown>) : {};
}

function asText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

/**
 * Spells carry a `standard` form and usually an `enhanced` form. Enhanced is
 * selected by the caster when the spellstone allows it.
 */
export function spellVariant(item: CatalogItem, enhanced: boolean): SpellVariant {
  const raw = rawVariant(item, enhanced);
  return {
    range: asText(raw.range),
    hpCost: raw.hpCost === undefined || raw.hpCost === null ? undefined : String(raw.hpCost),
    damage: asText(raw.damage),
    elementality: asText(raw.elementality),
  };
}

export function hasEnhancedSpell(item: CatalogItem): boolean {
  const enhanced = item.system?.enhanced;
  return Boolean(enhanced) && typeof enhanced === "object" && Object.keys(enhanced).length > 0;
}

/**
 * "2" -> 2. The data stores the printed cost as text; anything unparseable
 * costs 0 rather than inventing a number.
 */
export function spellHpCost(item: CatalogItem, enhanced: boolean): number {
  const raw = spellVariant(item, enhanced).hpCost ?? "";
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/** "None"/"-" means no damage roll; a dice formula is returned untouched. */
export function spellDamage(item: CatalogItem, enhanced: boolean): string | null {
  const raw = spellVariant(item, enhanced).damage?.trim();
  if (!raw || /^(none|n\/a|-|—)$/i.test(raw)) return null;
  return raw;
}

/** Only simple XdY+Z formulas can be rolled automatically. */
export function isRollableDamage(formula: string | null): boolean {
  return Boolean(formula && /^\s*\d+d\d+\s*([+-]\s*\d+)?\s*$/i.test(formula));
}

/** Elflines casting: INT + Magic skill (the spell's `skill` field is "Magic (INT)"). */
export function spellMagicModifier(character: Character, magicSkill = 0): number {
  const int = Number(character.stats?.int ?? 0) || 0;
  const magic = Math.max(0, Number(magicSkill) || 0);
  return int + magic;
}

/**
 * Casting costs HP directly. This is loss, not damage: armor and shields do
 * not apply. Current HP is derived from `damage`, so adding to it is enough.
 */
export function paySpellHp(character: Character, cost: number): Character {
  const hp = Math.max(0, Math.floor(Number(cost) || 0));
  if (hp === 0) return character;
  return { ...character, damage: (character.damage ?? 0) + hp };
}

/** Catalog ids of spells the character owns, in inventory order. */
export function knownSpellIds(character: Character, byId: Map<string, CatalogItem>): string[] {
  const ids: string[] = [];
  for (const entry of character.inventory ?? []) {
    if (entry.qty <= 0) continue;
    const item = byId.get(entry.catalogId);
    if (item?.type === "spell") ids.push(item.id);
  }
  return ids;
}
