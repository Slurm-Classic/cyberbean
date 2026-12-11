import { describe, expect, it } from "vitest";
import type { CatalogItem, Character } from "../types";
import { STAT_KEYS } from "../types";
import {
  clampPetDamage,
  healPet,
  petArmor,
  petAttacks,
  petAttributes,
  petCurrentHp,
  petDeathSave,
  petHp,
  petLevel,
  petSeriouslyWounded,
  petSkills,
  petWoundState,
  setPetDamage,
} from "./pets";

function pet(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: "pet-1",
    name: "Datarabbit",
    type: "cyberpet",
    sourceCode: "YNB",
    system: {
      level: "Mook",
      hp: 10,
      seriouslyWounded: 5,
      deathSave: 5,
      armor: { head: 11, body: 11 },
      attributes: { INT: 2, REF: 8, DEX: 8, TECH: 2, COOL: 2, WILL: 2, MOVE: 10, BODY: 3, EMP: 2 },
      attacks: [
        { name: "Teeth", combatNumber: 8, rof: 2, damage: "2d6" },
        { name: "Brawling Attack", combatNumber: 8, rof: 2, damage: "1d6" },
      ],
      skills: { Perception: 10, Evasion: 12, Athletics: 10 },
      abilities: ["EMP-protected eye storage locker."],
      cyberwareSlots: 2,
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

describe("cyberpet stats", () => {
  it("reads the canon stat block", () => {
    expect(petHp(pet())).toBe(10);
    expect(petSeriouslyWounded(pet())).toBe(5);
    expect(petDeathSave(pet())).toBe(5);
    expect(petLevel(pet())).toBe("Mook");
  });

  it("normalises armor values, including notes and nulls", () => {
    expect(petArmor(pet(), "head")).toBe("11");
    expect(
      petArmor(pet({ system: { armor: { head: "11 (Hardened Shell)", body: null } } }), "head"),
    ).toBe("11 (Hardened Shell)");
    expect(petArmor(pet({ system: { armor: { head: 11, body: null } } }), "body")).toBe("—");
  });

  it("lists attacks and skills", () => {
    const attacks = petAttacks(pet());
    expect(attacks).toHaveLength(2);
    expect(attacks[0]).toMatchObject({ name: "Teeth", combatNumber: 8, rof: 2, damage: "2d6" });
    expect(petSkills(pet()).map((s) => s.name)).toEqual(["Athletics", "Evasion", "Perception"]);
  });

  it("orders attributes canonically", () => {
    expect(petAttributes(pet()).map((a) => a.key)).toEqual([
      "INT",
      "REF",
      "DEX",
      "TECH",
      "COOL",
      "WILL",
      "MOVE",
      "BODY",
      "EMP",
    ]);
  });
});

describe("cyberpet condition", () => {
  it("derives current HP and wound state", () => {
    expect(petCurrentHp(pet(), 0)).toBe(10);
    expect(petCurrentHp(pet(), 4)).toBe(6);
    expect(petCurrentHp(pet(), 99)).toBe(0);
    expect(petWoundState(pet(), 0)).toBe("unharmed");
    expect(petWoundState(pet(), 5)).toBe("seriously");
    expect(petWoundState(pet(), 10)).toBe("mortally");
  });

  it("clamps damage to the pet's HP", () => {
    expect(clampPetDamage(pet(), -3)).toBe(0);
    expect(clampPetDamage(pet(), 99)).toBe(10);
    expect(clampPetDamage(pet(), 2.7)).toBe(2);
  });

  it("stores and clears damage per pet id", () => {
    const item = pet();
    const hurt = setPetDamage(character(), item, 4);
    expect(hurt.petDamage?.[item.id]).toBe(4);
    expect(healPet(hurt, item).petDamage?.[item.id]).toBe(0);
  });
});
