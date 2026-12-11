export type StatKey =
  | "int" | "ref" | "dex" | "tech" | "cool"
  | "will" | "move" | "body" | "luck" | "emp";

export const STAT_KEYS: StatKey[] = [
  "int", "ref", "dex", "tech", "cool", "will", "move", "body", "luck", "emp",
];

export const STAT_LABELS: Record<StatKey, string> = {
  int: "INT", ref: "REF", dex: "DEX", tech: "TECH", cool: "COOL",
  will: "WILL", move: "MOVE", body: "BODY", luck: "LUCK", emp: "EMP",
};

export const SKILL_CATEGORIES: Array<{ key: string; label: string }> = [
  { key: "awarenessSkills", label: "Awareness" },
  { key: "bodySkills", label: "Body" },
  { key: "controlSkills", label: "Control" },
  { key: "educationSkills", label: "Education" },
  { key: "fightingSkills", label: "Fighting" },
  { key: "performanceSkills", label: "Performance" },
  { key: "rangedweaponSkills", label: "Ranged Weapon" },
  { key: "socialSkills", label: "Social" },
  { key: "techniqueSkills", label: "Technique" },
];

export interface CatalogItem {
  id: string;
  name: string;
  type: string;
  img?: string;
  sourceCode: string | null;
  sourceCodes?: string[];
  sourceBook?: string | null;
  _pack?: string;
  _set?: string;
  system?: Record<string, any>;
  results?: Array<{ range?: [number, number]; description?: string; weight?: number }>;
}

export interface BookCode {
  code: string;
  book: string;
  count: number;
  appearsIn: number;
  auto?: boolean;
  sourceType?: SourceType;
  isExpansion?: boolean;
  era?: "2045" | "2077";
  status?: SourceStatus;
  hasItemData?: boolean;
  parentCode?: string | null;
  line?: string | null;
}

export type SourceType =
  | "core"
  | "expansion"
  | "compilation"
  | "bonus"
  | "dlc"
  | "accessory"
  | "unknown";

export type SourceStatus =
  | "cataloged"
  | "partial"
  | "not-cataloged"
  | "unclassified";

export const SOURCE_TYPE_ORDER: SourceType[] = [
  "core",
  "expansion",
  "compilation",
  "bonus",
  "dlc",
  "accessory",
  "unknown",
];

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  core: "Core",
  expansion: "Expansion",
  compilation: "Compilation",
  bonus: "Bonus",
  dlc: "Free DLC",
  accessory: "Accessory",
  unknown: "Unknown",
};

export interface EquippedItem {
  catalogId: string;
  qty: number;
  equipped: boolean;
}

export interface InventoryEntry {
  catalogId: string;
  qty: number;
  /** Carried/active flag for inventory items (defaults true for legacy saves). */
  equipped?: boolean;
}

export interface Character {
  id: string;
  name: string;
  handle: string;
  roleId: string | null;
  roleRank: number;

  stats: Record<StatKey, number>;
  /** damage taken; current HP = derived.maxHP - damage */
  damage?: number;
  /** Elflines Online Magic skill level (not part of the CPR skill list). */
  magicSkill?: number;
  /** catalog skill id -> points invested */
  skills: Record<string, number>;

  cyberware: string[];
  weapons: EquippedItem[];
  armor: string[];
  /** Typed, counted inventory: gear, clothing, ammo, upgrades, vehicles, etc. */
  inventory: InventoryEntry[];

  /**
   * Permanent Humanity lost to cyberware. Optional on legacy sheets: when it
   * is absent the loss is derived from installed cyberware once and frozen on
   * the next inventory change. Removing cyberware must never restore Humanity.
   */
  humanityLoss?: number;
  /** Catalog IDs of current Critical Injuries. */
  criticalInjuries?: string[];
  /** Set when a Death Save is failed. */
  dead?: boolean;

  /** Per-armor catalog ID -> points of SP lost to ablation. */
  armorAblation?: Record<string, number>;
  /** Per-shield catalog ID -> damage taken by the shield's HP pool. */
  shieldDamage?: Record<string, number>;
  /** Per-weapon catalog ID -> selected ammo catalog ID. */
  weaponAmmo?: Record<string, string>;
  /** Per-weapon catalog ID -> rounds currently loaded. */
  weaponLoaded?: Record<string, number>;
  /** Host catalog ID -> installed child catalog IDs (upgrades/ammo). */
  installedItems?: Record<string, string[]>;
  /** Per-cyberpet catalog ID -> damage taken; current HP = pet HP - damage. */
  petDamage?: Record<string, number>;
  /** Loose rounds left over from partial ammo boxes, by ammo catalog ID. */
  ammoRounds?: Record<string, number>;

  eurobucks: number;
  notes: string;

  createdAt: string;
  updatedAt: string;
}

export type WoundState = "unharmed" | "seriously" | "mortally";

export interface DerivedStats {
  maxHP: number;
  currentHP: number;
  seriouslyWounded: number;
  deathSave: number;
  /** BODY minus the penalty from Critical Injuries. */
  deathSaveTarget: number;
  woundState: WoundState;
  /** Penalty applied to all Actions: 0, -2 (Seriously Wounded), -4 (Mortally Wounded). */
  actionPenalty: number;
  humanityMax: number;
  humanityLoss: number;
  humanityCurrent: number;
  empCurrent: number;
  cyberwarePsychosis: boolean;
  criticalInjuries: number;
}

export interface RollEntry {
  id: string;
  label: string;
  detail: string;
  total: number;
  crit: "success" | "failure" | null;
  at: number;
  kind?: "check" | "damage" | "deathSave" | "combat" | "rank";
  die?: number;
  extra?: number | null;
  penalty?: number;
}

export interface PendingDamage {
  label: string;
  total: number;
  formula: string;
  isMelee: boolean;
  armorPiercing: boolean;
  ablationValue: number;
}

export const ITEM_TYPE_LABELS: Record<string, string> = {
  weapon: "Weapons",
  armor: "Armor",
  cyberware: "Cyberware",
  cyberpet: "Cyberpets",
  gear: "Gear",
  clothing: "Clothing",
  ammo: "Ammo",
  itemUpgrade: "Upgrades",
  program: "Programs",
  cyberdeck: "Cyberdecks",
  vehicle: "Vehicles",
  drug: "Drugs",
  criticalInjury: "Critical Injuries",
  martialArt: "Martial Arts",
  spell: "Spells",
  explosive: "Explosives",
  acpa: "ACPA",
  acpaFrame: "ACPA Frames",
  acpaShell: "ACPA Shells",
};
