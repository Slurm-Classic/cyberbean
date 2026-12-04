import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newCharacter } from "./character";
import {
  StorageError,
  listCharacters,
  loadLastCharacter,
  saveCharacter,
} from "./storage";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, String(value));
    },
    removeItem: (key: string) => data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    length: 0,
  };
}

describe("storage", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", memoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("saves, updates, and reloads a character", () => {
    const c = newCharacter();
    c.name = "Test Runner";
    saveCharacter(c);

    expect(listCharacters()).toHaveLength(1);
    expect(loadLastCharacter()?.name).toBe("Test Runner");

    c.name = "Renamed";
    saveCharacter(c);
    expect(listCharacters()).toHaveLength(1);
    expect(listCharacters()[0].name).toBe("Renamed");
  });

  it("throws a StorageError and does not update LAST_KEY on quota failure", () => {
    const c = newCharacter();
    const storage = localStorage as unknown as {
      setItem: (key: string, value: string) => void;
    };
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });

    expect(() => saveCharacter(c)).toThrow(StorageError);
    expect(localStorage.getItem("ncs.last.v1")).toBeNull();
  });
});
