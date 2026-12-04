import { describe, expect, it } from "vitest";
import type { CatalogItem } from "../types";
import { newCharacter, removeItem } from "./character";
import {
  canInstall,
  effectiveItem,
  hostSlots,
  installUpgrade,
  installedIds,
  uninstallUpgrade,
  usedSlots,
} from "./upgrades";

function item(
  partial: Partial<CatalogItem> & Pick<CatalogItem, "id" | "name" | "type">,
): CatalogItem {
  return { sourceCode: null, ...partial };
}

const pistol = item({
  id: "pistol",
  name: "Pistol",
  type: "weapon",
  system: {
    damage: "2d6",
    rof: 2,
    magazine: { max: 12, value: 0 },
    attackmod: 0,
    installedItems: {
      allowed: true,
      allowedTypes: ["itemUpgrade"],
      slots: 3,
      usedSlots: 0,
      list: [],
    },
  },
});

const extendedMag = item({
  id: "extended-mag",
  name: "Extended Magazine",
  type: "itemUpgrade",
  system: {
    size: 1,
    modifiers: {
      magazine: { type: "modifier", value: 6 },
      attackmod: { type: "modifier", value: 1 },
    },
  },
});

const scope = item({
  id: "scope",
  name: "Scope",
  type: "itemUpgrade",
  system: {
    size: 2,
    modifiers: {
      attackmod: { type: "modifier", value: 1, isSituational: true },
      damage: { type: "override", value: "3d6" },
    },
  },
});

const ammo = item({
  id: "ammo",
  name: "Ammo",
  type: "ammo",
  system: { damage: "2d6" },
});

const byId = new Map<string, CatalogItem>(
  [pistol, extendedMag, scope, ammo].map((i) => [i.id, i]),
);

describe("upgrades", () => {
  it("checks slots, type, ownership, and duplicates", () => {
    const c = { ...newCharacter(), inventory: [{ catalogId: "extended-mag", qty: 1 }] };
    expect(hostSlots(pistol)).toBe(3);
    expect(canInstall(c, pistol, extendedMag, byId).ok).toBe(true);
    expect(canInstall(c, pistol, ammo, byId).ok).toBe(false);
    expect(canInstall(newCharacter(), pistol, extendedMag, byId).ok).toBe(false);

    const installed = installUpgrade(c, "pistol", "extended-mag", byId);
    expect(installedIds(installed, "pistol")).toEqual(["extended-mag"]);
    expect(usedSlots(installed, pistol, byId)).toBe(1);
    expect(canInstall(installed, pistol, extendedMag, byId).ok).toBe(false);
  });

  it("applies numeric and override modifiers to the effective item", () => {
    const c = {
      ...newCharacter(),
      inventory: [
        { catalogId: "extended-mag", qty: 1 },
        { catalogId: "scope", qty: 1 },
      ],
    };
    const installed = installUpgrade(
      installUpgrade(c, "pistol", "extended-mag", byId),
      "pistol",
      "scope",
      byId,
    );

    const effective = effectiveItem(pistol, installedIds(installed, "pistol"), byId);
    expect(effective.system?.magazine.max).toBe(18);
    // Situational attack +1 is ignored; override damage still applies.
    expect(effective.system?.attackmod).toBe(1);
    expect(effective.system?.damage).toBe("3d6");
    expect(effective.system?.installedItems.usedSlots).toBe(3);
    // Original catalog is not mutated.
    expect(pistol.system?.magazine.max).toBe(12);
  });

  it("rejects over-capacity installs", () => {
    const c = { ...newCharacter(), inventory: [{ catalogId: "scope", qty: 2 }] };
    const installed = installUpgrade(c, "pistol", "scope", byId);
    expect(canInstall(installed, pistol, scope, byId).ok).toBe(false);
  });

  it("uninstalls and cleans references when the child is removed", () => {
    const c = {
      ...newCharacter(),
      inventory: [{ catalogId: "extended-mag", qty: 1 }],
    };
    const installed = installUpgrade(c, "pistol", "extended-mag", byId);
    expect(installedIds(uninstallUpgrade(installed, "pistol", "extended-mag"), "pistol")).toEqual(
      [],
    );

    const removed = removeItem(installed, "inventory", "extended-mag", byId);
    expect(installedIds(removed, "pistol")).toEqual([]);
  });
});
