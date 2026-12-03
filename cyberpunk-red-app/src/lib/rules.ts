import type {
  CatalogItem,
  Character,
  DerivedStats,
  EquippedItem,
  StatKey,
} from "../types";

export function d10(): number {
  return 1 + Math.floor(Math.random() * 10);
}

export interface CheckResult {
  die: number;
  extra: number | null;
  total: number;
  crit: "success" | "failure" | null;
}

/**
 * Cyberpunk RED skill check: 1d10 + stat + skill + mods.
 * Natural 10 explodes once (add one d10); natural 1 subtracts one d10.
 */
export function skillCheck(modifier: number): CheckResult {
  const die = d10();
  let extra: number | null = null;
  let crit: "success" | "failure" | null = null;

  if (die === 10) {
    extra = d10();
    crit = "success";
  } else if (die === 1) {
    extra = d10();
    crit = "failure";
  }

  const bonus = extra === null ? 0 : crit === "success" ? extra : -extra;
  return { die, extra, total: die + modifier + bonus, crit };
}

export interface DamageResult {
  total: number;
  rolls: number[];
  bonus: number;
  formula: string;
}

/** Parses simple XdY+Z formulas ("2d6", "3d6+2", "1d6-1"). */
export function rollDamage(formula: string): DamageResult {
  const match = /^\s*(\d+)d(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(formula ?? "");
  if (!match) return { total: 0, rolls: [], bonus: 0, formula: formula ?? "" };

  const count = Math.max(1, Math.min(20, Number(match[1])));
  const sides = Math.max(2, Math.min(100, Number(match[2])));
  const bonus = match[3] ? Number(match[3].replace(/\s+/g, "")) : 0;
  const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));

  return {
    total: rolls.reduce((a, b) => a + b, 0) + bonus,
    rolls,
    bonus,
    formula,
  };
}

export function formatMod(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

export function statValue(c: Character, key: StatKey): number {
  return c.stats[key] ?? 0;
}

export function skillLevel(c: Character, skillId: string): number {
  return c.skills[skillId] ?? 0;
}

export function skillTotal(c: Character, skill: CatalogItem): number {
  const stat = (skill.system?.stat ?? "int") as StatKey;
  return statValue(c, stat) + skillLevel(c, skill.id);
}

export function findSkillByName(
  skills: CatalogItem[],
  name: string | undefined,
): CatalogItem | undefined {
  if (!name) return undefined;
  const needle = name.toLowerCase();
  return skills.find((s) => s.name.toLowerCase() === needle);
}

export interface AttackInfo {
  skillName: string;
  stat: number;
  skill: number;
  weaponMod: number;
  total: number;
  found: boolean;
}

export function attackBonus(
  c: Character,
  weapon: CatalogItem,
  skills: CatalogItem[],
): AttackInfo {
  const skillName = String(weapon.system?.weaponSkill ?? "");
  const weaponMod = Number(weapon.system?.attackmod ?? 0) || 0;
  const skill = findSkillByName(skills, skillName);
  if (!skill) {
    return { skillName, stat: 0, skill: 0, weaponMod, total: weaponMod, found: false };
  }
  const stat = statValue(c, (skill.system?.stat ?? "ref") as StatKey);
  const level = skillLevel(c, skill.id);
  return {
    skillName: skill.name,
    stat,
    skill: level,
    weaponMod,
    total: stat + level + weaponMod,
    found: true,
  };
}

function staticHumanityLoss(item: CatalogItem): number {
  const hl = item.system?.humanityLoss;
  if (!hl) return 0;
  const value = Number(hl.static ?? 0);
  return Number.isFinite(value) ? value : 0;
}

/**
 * Core derived stats.
 * Max HP = 10 + 5 x ceil((BODY + WILL) / 2)
 * Humanity = EMP x 10, reduced by installed cyberware.
 */
export function derivedStats(
  c: Character,
  cyberware: CatalogItem[],
): DerivedStats {
  const maxHP = 10 + 5 * Math.ceil((statValue(c, "body") + statValue(c, "will")) / 2);
  const humanityMax = statValue(c, "emp") * 10;
  const humanityLoss = cyberware.reduce((sum, item) => sum + staticHumanityLoss(item), 0);
  const humanityCurrent = Math.max(0, humanityMax - humanityLoss);

  return {
    maxHP,
    seriouslyWounded: Math.ceil(maxHP / 2),
    deathSave: statValue(c, "body"),
    humanityMax,
    humanityLoss,
    humanityCurrent,
    empCurrent: Math.floor(humanityCurrent / 10),
    cyberwarePsychosis: humanityCurrent <= 0,
  };
}

export function resolveItems(
  ids: string[],
  byId: Map<string, CatalogItem>,
): CatalogItem[] {
  return ids.map((id) => byId.get(id)).filter((x): x is CatalogItem => Boolean(x));
}

export function resolveEquipped(
  equipped: EquippedItem[],
  byId: Map<string, CatalogItem>,
): Array<{ entry: EquippedItem; item: CatalogItem }> {
  return equipped
    .map((entry) => ({ entry, item: byId.get(entry.catalogId) }))
    .filter((x): x is { entry: EquippedItem; item: CatalogItem } => Boolean(x.item));
}

export interface ArmorSummary {
  head: number;
  body: number;
}

export function armorSummary(armor: CatalogItem[]): ArmorSummary {
  let head = 0;
  let body = 0;
  for (const piece of armor) {
    const sys = piece.system ?? {};
    if (sys.isHeadLocation) head = Math.max(head, Number(sys.headLocation?.sp ?? 0));
    if (sys.isBodyLocation) body = Math.max(body, Number(sys.bodyLocation?.sp ?? 0));
  }
  return { head, body };
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
