import { describe, expect, it, vi } from "vitest";
import type { CatalogItem, Character } from "../types";
import { addItem, newCharacter, removeItem } from "./character";
import {
  attackBonus,
  cyberwareLoss,
  derivedStats,
  effectiveStatValue,
  humanityLossValue,
  rollDeathSave,
  skillTotal,
} from "./rules";

function item(partial: Partial<CatalogItem> & Pick<CatalogItem, "id" | "name" | "type">): CatalogItem {
  return { sourceCode: null, ...partial };
}

const cyberarm = item({
  id: "cyberarm",
  name: "Cyberarm",
  type: "cyberware",
  system: { humanityLoss: { static: 7, roll: "2d6" } },
});

const biosculpt = item({
  id: "biosculpt",
  name: "Extreme Biosculpt",
  type: "cyberware",
  system: { humanityLoss: { static: 0, roll: "8d6" } },
});

const brokenArm = item({
  id: "broken-arm",
  name: "Broken Arm",
  type: "criticalInjury",
  system: { deathSaveIncrease: false, location: "body" },
});

const crushedWindpipe = item({
  id: "crushed-windpipe",
  name: "Crushed Windpipe",
  type: "criticalInjury",
  system: { deathSaveIncrease: true, location: "head" },
});

const conversation = item({
  id: "conversation",
  name: "Conversation",
  type: "skill",
  system: { stat: "emp", category: "socialSkills" },
});

const handgun = item({
  id: "handgun",
  name: "Handgun",
  type: "skill",
  system: { stat: "ref", category: "rangedweaponSkills" },
});

const pistol = item({
  id: "pistol",
  name: "Pistol",
  type: "weapon",
  system: { weaponSkill: "Handgun", attackmod: 1, damage: "2d6", rof: 1 },
});

const byId = new Map<string, CatalogItem>(
  [cyberarm, biosculpt, brokenArm, crushedWindpipe, conversation, handgun, pistol].map((i) => [
    i.id,
    i,
  ]),
);

function sheet(overrides: Partial<Character> = {}): Character {
  return { ...newCharacter(), ...overrides };
}

describe("humanity", () => {
  it("uses the static average, and falls back to the dice average", () => {
    expect(humanityLossValue(cyberarm)).toBe(7);
    expect(humanityLossValue(biosculpt)).toBe(28);
    expect(humanityLossValue(item({ id: "x", name: "X", type: "cyberware" }))).toBe(0);
  });

  it("derives loss for legacy sheets without a frozen value", () => {
    const c = sheet({ humanityLoss: undefined, cyberware: ["cyberarm"] });
    const d = derivedStats(c, [cyberarm]);
    expect(d.humanityLoss).toBe(7);
    expect(d.humanityCurrent).toBe(53);
    expect(d.empCurrent).toBe(5);
  });

  it("keeping cyberware loss permanent after removal", () => {
    const added = addItem(sheet(), cyberarm, byId);
    expect(added.humanityLoss).toBe(7);

    const removed = removeItem(added, "cyberware", "cyberarm", byId);
    expect(removed.cyberware).toEqual([]);
    expect(removed.humanityLoss).toBe(7);
    expect(derivedStats(removed, []).humanityCurrent).toBe(53);
  });

  it("freezes a legacy sheet's loss on the first cyberware change", () => {
    const legacy = sheet({ humanityLoss: undefined, cyberware: ["cyberarm"] });
    expect(cyberwareLoss(legacy.cyberware, byId)).toBe(7);

    const added = addItem(legacy, biosculpt, byId);
    expect(added.humanityLoss).toBe(35);
    expect(derivedStats(added, [cyberarm, biosculpt]).humanityLoss).toBe(35);
  });

  it("does not double-charge for duplicate cyberware", () => {
    const added = addItem(addItem(sheet(), cyberarm, byId), cyberarm, byId);
    expect(added.humanityLoss).toBe(7);
    expect(added.cyberware).toEqual(["cyberarm"]);
  });
});

describe("effective EMP", () => {
  it("uses current EMP for EMP skills after humanity loss", () => {
    const c = sheet({ humanityLoss: 25, skills: { conversation: 2 } });
    const d = derivedStats(c, []);
    expect(d.empCurrent).toBe(3);
    expect(effectiveStatValue(c, "emp", d)).toBe(3);
    expect(skillTotal(c, conversation, d)).toBe(5);
    // Non-EMP stats are untouched.
    expect(effectiveStatValue(c, "ref", d)).toBe(6);
  });

  it("uses current EMP for EMP skills in the sheet's stored stat too", () => {
    const c = sheet({ humanityLoss: 59, skills: { conversation: 4 } });
    const d = derivedStats(c, []);
    expect(d.empCurrent).toBe(0);
    expect(skillTotal(c, conversation, d)).toBe(4);
  });
});

describe("wounds", () => {
  it("computes HP, Seriously Wounded, and wound penalties", () => {
    const c = sheet();
    const unharmed = derivedStats({ ...c, damage: 19 }, []);
    expect(unharmed.maxHP).toBe(40);
    expect(unharmed.seriouslyWounded).toBe(20);
    expect(unharmed.currentHP).toBe(21);
    expect(unharmed.woundState).toBe("unharmed");
    expect(unharmed.actionPenalty).toBe(0);

    const serious = derivedStats({ ...c, damage: 20 }, []);
    expect(serious.woundState).toBe("seriously");
    expect(serious.actionPenalty).toBe(-2);

    const mortal = derivedStats({ ...c, damage: 40 }, []);
    expect(mortal.currentHP).toBe(0);
    expect(mortal.woundState).toBe("mortally");
    expect(mortal.actionPenalty).toBe(-4);

    const overkill = derivedStats({ ...c, damage: 99 }, []);
    expect(overkill.currentHP).toBe(0);
    expect(overkill.woundState).toBe("mortally");
  });

  it("applies Critical Injury penalties to the Death Save target", () => {
    const c = sheet();
    const d = derivedStats(c, [], [brokenArm, crushedWindpipe]);
    expect(d.deathSave).toBe(6);
    expect(d.criticalInjuries).toBe(1);
    expect(d.deathSaveTarget).toBe(5);
  });
});

describe("death saves", () => {
  it("succeeds by rolling under the target", () => {
    vi.spyOn(Math, "random").mockReturnValue(0); // d10 = 1
    expect(rollDeathSave(6)).toMatchObject({ die: 1, success: true, autoFail: false });
    vi.restoreAllMocks();
  });

  it("always fails on a natural 10", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999); // d10 = 10
    expect(rollDeathSave(20)).toMatchObject({ die: 10, success: false, autoFail: true });
    vi.restoreAllMocks();
  });

  it("fails when the target is 0 or lower", () => {
    vi.spyOn(Math, "random").mockReturnValue(0); // d10 = 1
    expect(rollDeathSave(0)).toMatchObject({ die: 1, success: false });
    vi.restoreAllMocks();
  });
});

describe("critical injuries", () => {
  it("stores injuries on the character instead of gear", () => {
    const c = addItem(sheet(), crushedWindpipe, byId);
    expect(c.criticalInjuries).toEqual(["crushed-windpipe"]);
    expect(c.gear).toEqual([]);

    const removed = removeItem(c, "criticalInjury", "crushed-windpipe", byId);
    expect(removed.criticalInjuries).toEqual([]);
  });
});

describe("attacks", () => {
  it("derives attack bonus from the matching weapon skill", () => {
    const c = sheet({ skills: { handgun: 4 } });
    const d = derivedStats(c, []);
    const attack = attackBonus(c, pistol, [handgun], d);
    expect(attack.found).toBe(true);
    expect(attack.total).toBe(11); // REF 6 + Handgun 4 + weapon 1
  });
});
