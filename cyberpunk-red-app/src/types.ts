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

export interface SourceRef {
  book: string;
  page: number;
}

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
}

export interface EquippedItem {
  catalogId: string;
  qty: number;
  equipped: boolean;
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
  /** catalog skill id -> points invested */
  skills: Record<string, number>;

  cyberware: string[];
  weapons: EquippedItem[];
  armor: string[];
  gear: string[];

  eurobucks: number;
  notes: string;

  createdAt: string;
  updatedAt: string;
}

export interface DerivedStats {
  maxHP: number;
  seriouslyWounded: number;
  deathSave: number;
  humanityMax: number;
  humanityLoss: number;
  humanityCurrent: number;
  empCurrent: number;
  cyberwarePsychosis: boolean;
}

export interface RollEntry {
  id: string;
  label: string;
  detail: string;
  total: number;
  crit: "success" | "failure" | null;
  at: number;
}

export const ITEM_TYPE_LABELS: Record<string, string> = {
  weapon: "Weapons",
  armor: "Armor",
  cyberware: "Cyberware",
  gear: "Gear",
  clothing: "Clothing",
  ammo: "Ammo",
  itemUpgrade: "Upgrades",
  program: "Programs",
  cyberdeck: "Cyberdecks",
  vehicle: "Vehicles",
  drug: "Drugs",
  criticalInjury: "Critical Injuries",
};
