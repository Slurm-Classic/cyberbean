import { describe, expect, it } from "vitest";
import { ROLE_ABILITY_OVERRIDES, roleAbilityOverrides } from "./roleAbilities";

const SIX = ["Exec", "Lawman", "Media", "Netrunner", "Nomad", "Rockerboy"];

describe("role ability overrides", () => {
  it("covers the six empty roles", () => {
    for (const role of SIX) {
      expect(roleAbilityOverrides(role).length).toBeGreaterThan(0);
    }
  });

  it("covers ranks 1–10 without gaps", () => {
    for (const role of SIX) {
      for (const ability of ROLE_ABILITY_OVERRIDES[role]) {
        const covered = new Set<number>();
        for (const band of ability.ranks) {
          for (let rank = band.min; rank <= band.max; rank += 1) covered.add(rank);
        }
        expect([...covered].sort((a, b) => a - b)).toEqual([
          1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
        ]);
      }
    }
  });

  it("uses a valid roll mode for every ability", () => {
    const modes = new Set(["none", "rank", "threshold", "passive"]);
    for (const role of SIX) {
      for (const ability of ROLE_ABILITY_OVERRIDES[role]) {
        expect(modes.has(ability.rollMode)).toBe(true);
        if (!ability.hasRoll) expect(ability.rollMode).not.toBe("rank");
      }
    }
  });

  it("keeps summaries short and policy-safe", () => {
    for (const role of SIX) {
      for (const ability of ROLE_ABILITY_OVERRIDES[role]) {
        expect(ability.summary.length).toBeLessThan(160);
      }
    }
  });

  it("does not override the four roles with catalog abilities", () => {
    for (const role of ["Solo", "Fixer", "Medtech", "Tech"]) {
      expect(roleAbilityOverrides(role)).toEqual([]);
    }
  });
});
