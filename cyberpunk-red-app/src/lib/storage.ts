import type { Character } from "../types";
import { STAT_KEYS } from "../types";
import { uid } from "./rules";

const INDEX_KEY = "ncs.characters.v1";
const LAST_KEY = "ncs.last.v1";

/**
 * Fills in fields an older or hand-edited file may be missing. Without this a
 * partial import crashes the first render (e.g. `resolveItems(undefined)`).
 */
export function normalizeCharacter(input: Partial<Character>): Character {
  const now = new Date().toISOString();
  const stats = { ...(input.stats ?? {}) } as Character["stats"];
  for (const key of STAT_KEYS) {
    if (!Number.isFinite(stats[key])) stats[key] = 6;
  }

  const skills: Character["skills"] = {};
  for (const [id, level] of Object.entries(input.skills ?? {})) {
    const n = Number(level);
    if (id && Number.isFinite(n) && n > 0) skills[id] = n;
  }

  return {
    id: input.id || uid(),
    name: input.name ?? "",
    handle: input.handle ?? "",
    roleId: input.roleId ?? null,
    roleRank: Number.isFinite(input.roleRank) ? Number(input.roleRank) : 4,
    stats,
    damage: Number.isFinite(input.damage) ? Math.max(0, Number(input.damage)) : 0,
    magicSkill: Number.isFinite(input.magicSkill)
      ? Math.max(0, Math.min(10, Number(input.magicSkill)))
      : 0,
    skills,
    cyberware: Array.isArray(input.cyberware) ? input.cyberware.filter(Boolean) : [],
    weapons: Array.isArray(input.weapons)
      ? input.weapons
          .filter((w) => w && typeof w.catalogId === "string")
          .map((w) => ({
            catalogId: w.catalogId,
            qty: Number.isFinite(w.qty) ? Math.max(1, Number(w.qty)) : 1,
            equipped: w.equipped !== false,
          }))
      : [],
    armor: Array.isArray(input.armor) ? input.armor.filter(Boolean) : [],
    inventory: normalizeInventory(
      input.inventory,
      (input as Partial<Character> & { gear?: unknown }).gear,
    ),
    // Leave undefined for legacy sheets: derivedStats will compute the loss
    // from installed cyberware and the first inventory change freezes it.
    humanityLoss: Number.isFinite(input.humanityLoss)
      ? Math.max(0, Number(input.humanityLoss))
      : undefined,
    criticalInjuries: Array.isArray(input.criticalInjuries)
      ? input.criticalInjuries.filter(Boolean)
      : [],
    dead: input.dead === true,
    armorAblation: normalizeNumberMap(input.armorAblation),
    shieldDamage: normalizeNumberMap(input.shieldDamage),
    weaponAmmo: normalizeStringMap(input.weaponAmmo),
    weaponLoaded: normalizeNumberMap(input.weaponLoaded),
    installedItems: normalizeStringArrayMap(input.installedItems),
    petDamage: normalizeNumberMap(input.petDamage),
    ammoRounds: normalizeNumberMap(input.ammoRounds),
    eurobucks: Number.isFinite(input.eurobucks) ? Math.max(0, Number(input.eurobucks)) : 0,
    notes: input.notes ?? "",
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now,
  };
}

function normalizeNumberMap(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const n = Number(raw);
    if (key && Number.isFinite(n)) out[key] = Math.max(0, n);
  }
  return out;
}

function normalizeStringMap(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (key && typeof raw === "string" && raw) out[key] = raw;
  }
  return out;
}

function normalizeStringArrayMap(value: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!key || !Array.isArray(raw)) continue;
    const list = [...new Set(raw.filter((id): id is string => typeof id === "string" && Boolean(id)))];
    if (list.length > 0) out[key] = list;
  }
  return out;
}

/** Migrates the old `gear: string[]` shape into counted inventory entries. */
function normalizeInventory(value: unknown, legacyGear: unknown): Character["inventory"] {
  const entries = new Map<string, { qty: number; equipped: boolean }>();

  if (Array.isArray(value)) {
    for (const raw of value) {
      if (!raw || typeof raw !== "object") continue;
      const entry = raw as { catalogId?: unknown; qty?: unknown; equipped?: unknown };
      const id = entry.catalogId;
      const qty = Number(entry.qty);
      if (typeof id !== "string" || !id) continue;
      const add = Number.isFinite(qty) && qty > 0 ? Math.max(1, Math.floor(qty)) : 1;
      const equipped = entry.equipped !== false;
      const existing = entries.get(id);
      entries.set(id, {
        qty: (existing?.qty ?? 0) + add,
        equipped: existing ? existing.equipped || equipped : equipped,
      });
    }
  }

  // Merge legacy `gear: string[]` entries that are not already in inventory.
  // Inventory wins on duplicates; gear-only ids are added with their old count.
  if (Array.isArray(legacyGear)) {
    const legacy = new Map<string, number>();
    for (const raw of legacyGear) {
      if (typeof raw !== "string" || !raw) continue;
      legacy.set(raw, (legacy.get(raw) ?? 0) + 1);
    }
    for (const [id, qty] of legacy.entries()) {
      if (!entries.has(id)) entries.set(id, { qty, equipped: true });
    }
  }

  return [...entries.entries()].map(([catalogId, entry]) => ({
    catalogId,
    qty: entry.qty,
    equipped: entry.equipped,
  }));
}

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

function readAll(): Character[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((c) => normalizeCharacter(c as Partial<Character>));
  } catch {
    return [];
  }
}

function writeAll(list: Character[]): void {
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(list));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new StorageError(
      `Could not save to localStorage (${detail}). Export a backup and free some browser storage.`,
    );
  }
}

export function listCharacters(): Character[] {
  return readAll().sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
}

export function saveCharacter(character: Character): Character {
  const saved: Character = normalizeCharacter(character);
  saved.updatedAt = new Date().toISOString();
  const list = readAll();
  const index = list.findIndex((c) => c.id === saved.id);
  if (index >= 0) list[index] = saved;
  else list.push(saved);
  writeAll(list);
  localStorage.setItem(LAST_KEY, saved.id);
  return saved;
}

export function deleteCharacter(id: string): void {
  writeAll(readAll().filter((c) => c.id !== id));
  if (localStorage.getItem(LAST_KEY) === id) localStorage.removeItem(LAST_KEY);
}

export function setLastId(id: string): void {
  localStorage.setItem(LAST_KEY, id);
}

export function loadLastCharacter(): Character | null {
  const id = localStorage.getItem(LAST_KEY);
  if (!id) return null;
  return readAll().find((c) => c.id === id) ?? null;
}

export function downloadCharacter(character: Character): void {
  const blob = new Blob([JSON.stringify(character, null, 2)], {
    type: "application/json",
  });
  downloadBlob(blob, `${slug(character.name || "character")}.json`);
}

export function downloadAllCharacters(characters?: Character[]): void {
  const list = characters ?? listCharacters();
  const bundle = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    characters: list,
  };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: "application/json",
  });
  downloadBlob(blob, `night-city-sheets-backup-${new Date().toISOString().slice(0, 10)}.json`);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function looksLikeCharacter(value: unknown): value is Partial<Character> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.name === "string" ||
    typeof candidate.roleId === "string" ||
    (candidate.stats !== null && typeof candidate.stats === "object") ||
    (candidate.skills !== null && typeof candidate.skills === "object")
  );
}

export function readCharacterFile(file: File): Promise<Character> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (!looksLikeCharacter(parsed)) {
          throw new Error("Not a character file");
        }
        // Normalize so older/partial files can't crash the first render.
        resolve(normalizeCharacter(parsed));
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "character";
}
