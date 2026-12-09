import { describe, expect, it } from "vitest";
import type { CatalogItem, Character } from "../types";
import { STAT_KEYS } from "../types";
import {
  hasEnhancedSpell,
  isRollableDamage,
  knownSpellIds,
  paySpellHp,
  spellDamage,
  spellHpCost,
  spellMagicModifier,
  spellVariant,
} from "./spells";

function spell(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: "spell-1",
    name: "Blessing of Arvish",
    type: "spell",
    sourceCode: "ELM",
    system: {
      skill: "Magic (INT)",
      standard: { range: "Touch", hpCost: "2", damage: "None", elementality: "None" },
      enhanced: { range: "Word", hpCost: "3", damage: "3d6", elementality: "Fire" },
    },
    ...overrides,
  };
}

function character(overrides: Partial<Character> = {}): Character {
  const stats = {} as Character["stats"];
  for (const key of STAT_KEYS) stats[key] = 6;
  return {
    id: "c1",
    name: "Test",
    handle: "",
    roleId: null,
    roleRank: 4,
    stats,
    damage: 0,
    skills: {},
    cyberware: [],
    weapons: [],
    armor: [],
    inventory: [],
    eurobucks: 0,
    notes: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("spellVariant", () => {
  it("reads the standard form by default", () => {
    expect(spellVariant(spell(), false)).toEqual({
      range: "Touch",
      hpCost: "2",
      damage: "None",
      elementality: "None",
    });
  });

  it("reads the enhanced form when requested", () => {
    const variant = spellVariant(spell(), true);
    expect(variant.range).toBe("Word");
    expect(variant.hpCost).toBe("3");
    expect(variant.damage).toBe("3d6");
    expect(variant.elementality).toBe("Fire");
  });

  it("falls back to an empty variant when a form is missing", () => {
    const item = spell({ system: { standard: { range: "Touch", hpCost: "2" } } });
    expect(hasEnhancedSpell(item)).toBe(false);
    expect(spellVariant(item, true)).toEqual({
      range: undefined,
      hpCost: undefined,
      damage: undefined,
      elementality: undefined,
    });
  });
});

describe("spell cost and damage", () => {
  it("parses printed HP costs", () => {
    expect(spellHpCost(spell(), false)).toBe(2);
    expect(spellHpCost(spell(), true)).toBe(3);
  });

  it("treats missing or odd costs as zero rather than inventing a number", () => {
    const item = spell({ system: { standard: { hpCost: "half" } } });
    expect(spellHpCost(item, false)).toBe(0);
  });

  it("returns null for non-damaging forms", () => {
    expect(spellDamage(spell(), false)).toBeNull();
    expect(spellDamage(spell(), true)).toBe("3d6");
  });

  it("only auto-rolls simple dice formulas", () => {
    expect(isRollableDamage("3d6")).toBe(true);
    expect(isRollableDamage("4d6+2")).toBe(true);
    expect(isRollableDamage("None")).toBe(false);
    expect(isRollableDamage("3d6 (4d6 if corrupted)")).toBe(false);
    expect(isRollableDamage("Barrage 4 (see page 7)")).toBe(false);
    expect(isRollableDamage(null)).toBe(false);
  });
});

describe("casting maths", () => {
  it("uses INT plus the Magic skill", () => {
    expect(spellMagicModifier(character(), 3)).toBe(9);
    expect(spellMagicModifier(character({ stats: { ...character().stats, int: 8 } }), 2)).toBe(10);
  });

  it("never subtracts for a negative Magic value", () => {
    expect(spellMagicModifier(character(), -5)).toBe(6);
  });

  it("adds HP cost as damage and ignores zero", () => {
    const base = character();
    expect(paySpellHp(base, 0)).toBe(base);
    expect(paySpellHp(base, 3).damage).toBe(3);
    expect(paySpellHp(character({ damage: 5 }), 3).damage).toBe(8);
  });
});

describe("knownSpellIds", () => {
  it("returns only owned spell entries", () => {
    const item = spell();
    const byId = new Map<string, CatalogItem>([[item.id, item]]);
    const c = character({
      inventory: [
        { catalogId: "spell-1", qty: 1 },
        { catalogId: "weapon-1", qty: 1 },
        { catalogId: "spell-1", qty: 0 },
      ],
    });
    expect(knownSpellIds(c, byId)).toEqual(["spell-1"]);
  });
});
