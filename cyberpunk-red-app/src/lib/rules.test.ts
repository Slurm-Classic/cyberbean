import { describe, expect, it, vi } from "vitest";
import type { CatalogItem, Character } from "../types";
import {
  addItem,
  applyDamage,
  consumeRounds,
  inventoryQty,
  newCharacter,
  reloadWeapon,
  reloadWithAmmo,
  removeItem,
  toggleInventoryEquipped,
} from "./character";
import { normalizeCharacter } from "./storage";
import {
  ammoFitsWeapon,
  armorLocationSP,
  armorSummary,
  attackBonus,
  critNote,
  cyberwareLoss,
  derivedStats,
  effectiveStatValue,
  findRangeDV,
  humanityLossValue,
  resolveDamage,
  rollDeathSave,
  selectedAmmo,
  skillTotal,
  weaponDamageFormula,
  weaponLoaded,
  weaponMagazine,
  weaponRangeDV,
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

const rope = item({
  id: "rope",
  name: "Rope (60m/yd)",
  type: "gear",
  system: { amount: 1, price: { market: 20 } },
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
  system: {
    weaponSkill: "Handgun",
    attackmod: 1,
    damage: "2d6",
    rof: 2,
    isRanged: true,
    ammoVariety: ["medPistol"],
    magazine: { max: 12, value: 0 },
  },
});

const armorjack = item({
  id: "armorjack",
  name: "Armorjack",
  type: "armor",
  system: {
    isHeadLocation: true,
    isBodyLocation: true,
    headLocation: { sp: 11 },
    bodyLocation: { sp: 11 },
    isShield: false,
  },
});

const shield = item({
  id: "shield",
  name: "Bullet Proof Shield",
  type: "armor",
  system: {
    isShield: true,
    headLocation: { sp: 10 },
    bodyLocation: { sp: 10 },
    shieldHitPoints: { max: 10, value: 10 },
  },
});

const apAmmo = item({
  id: "ap-ammo",
  name: "Medium Pistol (Armor-Piercing)",
  type: "ammo",
  system: {
    type: "armorPiercing",
    variety: "medPistol",
    damage: "3d6",
    ablationValue: 2,
    amount: 10,
  },
});

const arrowAmmo = item({
  id: "arrow-ammo",
  name: "Arrow (Basic)",
  type: "ammo",
  system: { variety: "arrow", damage: "3d6" },
});

const dvPistol = item({
  id: "dv-pistol",
  name: "DV Pistol",
  type: "rollTable",
  results: [
    { range: [0, 6], description: "13", weight: 1 },
    { range: [7, 12], description: "15", weight: 1 },
    { range: [13, 25], description: "20", weight: 1 },
    { range: [26, 50], description: "25", weight: 1 },
  ],
});

const dvSmg = item({
  id: "dv-smg",
  name: "DV SMG",
  type: "rollTable",
  results: [
    { range: [0, 6], description: "15", weight: 1 },
    { range: [7, 12], description: "13", weight: 1 },
    { range: [13, 25], description: "15", weight: 1 },
  ],
});

const dvSmgAuto = item({
  id: "dv-smg-auto",
  name: "DV SMG (Autofire)",
  type: "rollTable",
  results: [
    { range: [0, 6], description: "20", weight: 1 },
    { range: [7, 12], description: "17", weight: 1 },
    { range: [13, 25], description: "20", weight: 1 },
  ],
});

const byId = new Map<string, CatalogItem>(
  [
    cyberarm,
    biosculpt,
    brokenArm,
    crushedWindpipe,
    conversation,
    handgun,
    pistol,
    armorjack,
    shield,
    apAmmo,
    arrowAmmo,
    rope,
  ].map((i) => [i.id, i]),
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
  it("stores injuries on the character instead of inventory", () => {
    const c = addItem(sheet(), crushedWindpipe, byId);
    expect(c.criticalInjuries).toEqual(["crushed-windpipe"]);
    expect(c.inventory).toEqual([]);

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

describe("damage and armor", () => {
  it("subtracts full SP for ranged attacks and ablates when penetrated", () => {
    const result = resolveDamage(14, 11);
    expect(result.sp).toBe(11);
    expect(result.hpLoss).toBe(3);
    expect(result.ablated).toBe(1);

    const held = resolveDamage(10, 11);
    expect(held.hpLoss).toBe(0);
    expect(held.ablated).toBe(0);
  });

  it("halves SP for melee and armor-piercing attacks, rounded up", () => {
    expect(resolveDamage(14, 11, { isMelee: true })).toMatchObject({
      sp: 6,
      hpLoss: 8,
      ablated: 1,
    });
    expect(resolveDamage(14, 11, { armorPiercing: true })).toMatchObject({
      sp: 6,
      hpLoss: 8,
      ablated: 1,
    });
    expect(resolveDamage(14, 11, { armorPiercing: true, ablationValue: 2 }).ablated).toBe(2);
  });

  it("tracks SP after per-piece ablation", () => {
    expect(armorLocationSP(armorjack, "body", { armorjack: 3 })).toBe(8);
    expect(armorSummary([armorjack], { armorjack: 3 })).toMatchObject({ head: 8, body: 8 });
    expect(armorSummary([armorjack])).toMatchObject({ head: 11, body: 11 });
  });

  it("applies damage to the character and ablates every piece in the location", () => {
    const c = sheet();
    const hit = applyDamage(c, [armorjack], 14, "body");
    expect(hit.hpLoss).toBe(3);
    expect(hit.character.damage).toBe(3);
    expect(hit.character.armorAblation).toEqual({ armorjack: 1 });
  });

  it("applies melee damage through half SP", () => {
    const c = sheet();
    const hit = applyDamage(c, [armorjack], 14, "body", { isMelee: true });
    expect(hit.hpLoss).toBe(8);
    expect(hit.character.damage).toBe(8);
  });

  it("uses a shield's HP before body armor", () => {
    const c = sheet({ shieldDamage: {} });
    const hit = applyDamage(c, [shield, armorjack], 14, "body");
    expect(hit.shieldAbsorbed).toBe(4);
    expect(hit.hpLoss).toBe(0);
    expect(hit.character.damage).toBe(0);
    expect(hit.character.shieldDamage).toEqual({ shield: 4 });
  });
});

describe("weapons and ammo", () => {
  it("tracks magazine, ROF, and reloads", () => {
    expect(weaponMagazine(pistol)).toBe(12);
    const c = sheet();
    expect(weaponLoaded(c, pistol)).toBe(12);

    const after = consumeRounds(c, pistol, 2);
    expect(weaponLoaded(after, pistol)).toBe(10);
    expect(weaponLoaded(reloadWeapon(after, pistol), pistol)).toBe(12);
    expect(weaponLoaded(consumeRounds(c, pistol, 99), pistol)).toBe(0);
  });

  it("uses selected ammo for damage and armor piercing", () => {
    const c = sheet({
      weaponAmmo: { pistol: "ap-ammo" },
      inventory: [{ catalogId: "ap-ammo", qty: 1 }],
    });
    const ammo = selectedAmmo(c, pistol, byId);
    expect(ammo?.name).toContain("Armor-Piercing");
    expect(weaponDamageFormula(pistol, ammo)).toBe("3d6");
    expect(weaponDamageFormula(pistol)).toBe("2d6");
  });

  it("only allows ammo that fits the weapon", () => {
    expect(ammoFitsWeapon(pistol, apAmmo)).toBe(true);
    expect(ammoFitsWeapon(pistol, arrowAmmo)).toBe(false);

    const c = sheet({
      weaponAmmo: { pistol: "arrow-ammo" },
      inventory: [{ catalogId: "arrow-ammo", qty: 1 }],
    });
    expect(selectedAmmo(c, pistol, byId)).toBeUndefined();
  });

  it("stops using ammo once the last copy is removed", () => {
    const c = sheet({
      weaponAmmo: { pistol: "ap-ammo" },
      inventory: [{ catalogId: "ap-ammo", qty: 1 }],
    });
    const removed = removeItem(c, "inventory", "ap-ammo", byId);
    expect(removed.weaponAmmo).toEqual({});
    expect(selectedAmmo(removed, pistol, byId)).toBeUndefined();
  });
});

describe("typed inventory", () => {
  it("counts duplicate gear instead of silently ignoring it", () => {
    const once = addItem(sheet(), rope, byId);
    const twice = addItem(once, rope, byId);
    expect(inventoryQty(twice, "rope")).toBe(2);
    expect(twice.inventory).toEqual([{ catalogId: "rope", qty: 2, equipped: true }]);

    const removed = removeItem(twice, "inventory", "rope", byId);
    expect(inventoryQty(removed, "rope")).toBe(1);
  });

  it("increments only the first of duplicate entries", () => {
    const dup = sheet({
      inventory: [
        { catalogId: "rope", qty: 1 },
        { catalogId: "rope", qty: 1 },
      ],
    });
    const added = addItem(dup, rope, byId);
    expect(added.inventory).toEqual([
      { catalogId: "rope", qty: 2 },
      { catalogId: "rope", qty: 1 },
    ]);
  });

  it("migrates legacy gear and keeps inventory entries", () => {
    const base = newCharacter();
    const migrated = normalizeCharacter({
      ...base,
      inventory: [{ catalogId: "a", qty: 2 }],
      gear: ["a", "b", "b"],
    } as Partial<typeof base> & { gear: string[] });

    expect(migrated.inventory).toContainEqual({ catalogId: "a", qty: 2, equipped: true });
    expect(migrated.inventory).toContainEqual({ catalogId: "b", qty: 2, equipped: true });
    expect(migrated.inventory.filter((entry) => entry.catalogId === "a")).toHaveLength(1);
  });

  it("rounds fractional quantities up to at least one", () => {
    const migrated = normalizeCharacter({
      ...newCharacter(),
      inventory: [{ catalogId: "x", qty: 0.5 }],
    } as Partial<Character>);
    expect(migrated.inventory).toEqual([{ catalogId: "x", qty: 1, equipped: true }]);
  });
});

describe("ammo accounting", () => {
  it("consumes boxes and tracks loose rounds", () => {
    const c = sheet({
      weaponAmmo: { pistol: "ap-ammo" },
      inventory: [{ catalogId: "ap-ammo", qty: 1, equipped: true }],
      weaponLoaded: { pistol: 10 },
    });
    const result = reloadWithAmmo(c, pistol, byId);
    expect(result.loaded).toBe(12);
    expect(result.consumedBoxes).toBe(1);
    expect(result.consumedRounds).toBe(2);
    expect(result.character.ammoRounds?.["ap-ammo"]).toBe(8);
    expect(inventoryQty(result.character, "ap-ammo")).toBe(0);
    expect(selectedAmmo(result.character, pistol, byId)?.id).toBe("ap-ammo");
  });

  it("loads partially when only loose rounds remain", () => {
    const c = sheet({
      weaponAmmo: { pistol: "ap-ammo" },
      ammoRounds: { "ap-ammo": 5 },
      weaponLoaded: { pistol: 0 },
    });
    const result = reloadWithAmmo(c, pistol, byId);
    expect(result.loaded).toBe(5);
    expect(result.consumedBoxes).toBe(0);
    expect(result.outOfAmmo).toBe(false);
    expect(result.character.ammoRounds?.["ap-ammo"]).toBe(0);
  });

  it("reports out of ammo instead of falling back to free basic ammo", () => {
    const c = sheet({
      weaponAmmo: { pistol: "ap-ammo" },
      weaponLoaded: { pistol: 0 },
    });
    const result = reloadWithAmmo(c, pistol, byId);
    expect(result.outOfAmmo).toBe(true);
    expect(result.loaded).toBe(0);
  });

  it("fills basic ammo without consuming inventory", () => {
    const c = sheet({ weaponLoaded: { pistol: 0 } });
    const result = reloadWithAmmo(c, pistol, byId);
    expect(result.basic).toBe(true);
    expect(result.loaded).toBe(12);
    expect(result.consumedBoxes).toBe(0);
  });

  it("keeps the selected ammo at zero stock and reports out of ammo next time", () => {
    const c = sheet({
      weaponAmmo: { pistol: "ap-ammo" },
      inventory: [{ catalogId: "ap-ammo", qty: 1, equipped: true }],
      weaponLoaded: { pistol: 0 },
    });
    const first = reloadWithAmmo(c, pistol, byId);
    expect(first.loaded).toBe(10);
    expect(first.character.ammoRounds?.["ap-ammo"]).toBe(0);
    expect(selectedAmmo(first.character, pistol, byId)?.id).toBe("ap-ammo");

    const second = reloadWithAmmo(first.character, pistol, byId);
    expect(second.outOfAmmo).toBe(true);
    expect(second.loaded).toBe(10);
  });

  it("toggles inventory equipped state", () => {
    const c = sheet({ inventory: [{ catalogId: "rope", qty: 1, equipped: true }] });
    const stowed = toggleInventoryEquipped(c, "rope");
    expect(stowed.inventory[0].equipped).toBe(false);
    expect(toggleInventoryEquipped(stowed, "rope").inventory[0].equipped).toBe(true);
  });
});

describe("range DVs", () => {
  const tables = [dvPistol, dvSmg, dvSmgAuto];

  it("looks up inclusive range bands", () => {
    expect(findRangeDV(tables, "DV Pistol", 0)).toMatchObject({ dv: 13, min: 0, max: 6 });
    expect(findRangeDV(tables, "DV Pistol", 7)).toMatchObject({ dv: 15, min: 7, max: 12 });
    expect(findRangeDV(tables, "DV Pistol", 12)).toMatchObject({ dv: 15 });
    expect(findRangeDV(tables, "DV Pistol", 25)).toMatchObject({ dv: 20 });
  });

  it("returns null outside the table", () => {
    expect(findRangeDV(tables, "DV Pistol", 51)).toBeNull();
    expect(findRangeDV(tables, "Nope", 7)).toBeNull();
  });

  it("uses the autofire table when one exists", () => {
    const smg = item({
      id: "smg",
      name: "SMG",
      type: "weapon",
      system: { dvTable: "DV SMG", damage: "2d6", rof: 1, isRanged: true },
    });
    expect(weaponRangeDV(smg, 7, tables)).toMatchObject({ dv: 13, table: "DV SMG" });
    expect(weaponRangeDV(smg, 7, tables, true)).toMatchObject({
      dv: 17,
      table: "DV SMG (Autofire)",
    });
  });

  it("falls back to the normal table when no autofire table exists", () => {
    const pistol = item({
      id: "dv-pistol-weapon",
      name: "Pistol",
      type: "weapon",
      system: { dvTable: "DV Pistol", damage: "2d6", rof: 2, isRanged: true },
    });
    expect(weaponRangeDV(pistol, 7, tables, true)).toMatchObject({ dv: 15, table: "DV Pistol" });
  });
});

describe("critNote", () => {
  it("formats explosion notes", () => {
    expect(critNote({ die: 10, extra: 4, total: 20, crit: "success" })).toBe(" + 4");
    expect(critNote({ die: 1, extra: 3, total: 4, crit: "failure" })).toBe(" − 3");
    expect(critNote({ die: 7, extra: null, total: 13, crit: null })).toBe("");
  });
});
