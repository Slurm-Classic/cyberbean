import { describe, expect, it } from "vitest";
import type { BookCode, CatalogItem } from "../types";
import { filterItems } from "./catalog";

const item: CatalogItem = {
  id: "test",
  name: "Test Rifle",
  type: "weapon",
  sourceCode: "BLC",
  sourceCodes: ["BLC", "IR3"],
};

const legend = new Map<string, BookCode>([
  [
    "BLC",
    {
      code: "BLC",
      book: "Black Chrome",
      count: 1,
      appearsIn: 1,
      sourceType: "expansion",
    },
  ],
  [
    "IR3",
    {
      code: "IR3",
      book: "Interface RED v3",
      count: 0,
      appearsIn: 1,
      sourceType: "compilation",
    },
  ],
]);

describe("catalog filters", () => {
  it("matches the primary source category", () => {
    expect(
      filterItems([item], { type: "weapon", sourceType: "expansion" }, legend),
    ).toHaveLength(1);
  });

  it("does not treat a reprint as the primary category", () => {
    expect(
      filterItems([item], { type: "weapon", sourceType: "compilation" }, legend),
    ).toHaveLength(0);
  });

  it("rejects categories the item does not touch", () => {
    expect(
      filterItems([item], { type: "weapon", sourceType: "core" }, legend),
    ).toHaveLength(0);
  });

  it("does not match unclassified items when a category is requested", () => {
    const unknown = { ...item, id: "unknown", sourceCode: null, sourceCodes: [] };
    expect(
      filterItems([unknown], { type: "weapon", sourceType: "expansion" }, legend),
    ).toHaveLength(0);
  });
});
