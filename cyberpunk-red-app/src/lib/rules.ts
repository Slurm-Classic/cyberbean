import type {
  CatalogItem,
  Character,
  DerivedStats,
  EquippedItem,
  InventoryEntry,
  StatKey,
  WoundState,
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

/** Only simple XdY+Z formulas can be rolled automatically. */
export function isRollableDamage(formula: string | null): boolean {
  return Boolean(formula && /^\s*\d+d\d+\s*([+-]\s*\d+)?\s*$/i.test(formula));
}

export function formatMod(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

/** "+ 4" / "− 2" for a natural 10/1 explosion, or "" when there was none. */
export function critNote(result: CheckResult): string {
  if (result.extra === null) return "";
  return ` ${result.crit === "success" ? "+" : "−"} ${result.extra}`;
}

function statValue(c: Character, key: StatKey): number {
  return c.stats[key] ?? 0;
}

function skillLevel(c: Character, skillId: string): number {
  return c.skills[skillId] ?? 0;
}

export function skillTotal(
  c: Character,
  skill: CatalogItem,
  derived: DerivedStats,
): number {
  const stat = (skill.system?.stat ?? "int") as StatKey;
  return effectiveStatValue(c, stat, derived) + skillLevel(c, skill.id);
}

/**
 * EMP is reduced by Humanity loss, so EMP rolls must use the *current* EMP,
 * not the value originally written on the sheet.
 */
export function effectiveStatValue(
  c: Character,
  key: StatKey,
  derived: DerivedStats,
): number {
  return key === "emp" ? derived.empCurrent : statValue(c, key);
}

function findSkillByName(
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
  derived: DerivedStats,
): AttackInfo {
  const skillName = String(weapon.system?.weaponSkill ?? "");
  const weaponMod = Number(weapon.system?.attackmod ?? 0) || 0;
  const skill = findSkillByName(skills, skillName);
  if (!skill) {
    return { skillName, stat: 0, skill: 0, weaponMod, total: weaponMod, found: false };
  }
  const stat = effectiveStatValue(
    c,
    (skill.system?.stat ?? "ref") as StatKey,
    derived,
  );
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

/**
 * Humanity cost of one cyberware item. Most entries carry the average in
 * `humanityLoss.static`; a few (e.g. Extreme Biosculpt) only have a dice
 * formula, so fall back to the average of that formula.
 */
export function humanityLossValue(item: CatalogItem): number {
  const hl = item.system?.humanityLoss;
  if (!hl) return 0;

  const staticValue = Number(hl.static ?? 0);
  if (Number.isFinite(staticValue) && staticValue > 0) return staticValue;

  const match = /^\s*(\d+)d(\d+)\s*$/i.exec(String(hl.roll ?? ""));
  if (!match) return 0;

  const count = Math.max(1, Math.min(20, Number(match[1])));
  const sides = Math.max(2, Math.min(100, Number(match[2])));
  return Math.floor((count * (sides + 1)) / 2);
}

export function cyberwareLoss(
  ids: string[],
  byId: Map<string, CatalogItem>,
): number {
  return ids.reduce((sum, id) => {
    const item = byId.get(id);
    return sum + (item ? humanityLossValue(item) : 0);
  }, 0);
}

export function woundLabel(state: WoundState): string {
  switch (state) {
    case "mortally":
      return "Mortally Wounded";
    case "seriously":
      return "Seriously Wounded";
    default:
      return "Unharmed";
  }
}

/**
 * Core derived stats.
 * Max HP = 10 + 5 x ceil((BODY + WILL) / 2)
 * Humanity = EMP x 10, reduced by PERMANENT cyberware loss.
 * Seriously Wounded -2 to Actions; Mortally Wounded -4 to Actions.
 */
export function derivedStats(
  c: Character,
  cyberware: CatalogItem[],
  criticalInjuries: CatalogItem[] = [],
): DerivedStats {
  const maxHP = 10 + 5 * Math.ceil((statValue(c, "body") + statValue(c, "will")) / 2);
  const damage = Math.max(0, c.damage ?? 0);
  const currentHP = Math.max(0, maxHP - damage);
  const seriouslyWounded = Math.ceil(maxHP / 2);

  const woundState: WoundState =
    currentHP <= 0
      ? "mortally"
      : currentHP <= seriouslyWounded
        ? "seriously"
        : "unharmed";
  const actionPenalty = woundState === "mortally" ? -4 : woundState === "seriously" ? -2 : 0;

  const humanityMax = statValue(c, "emp") * 10;
  const humanityLoss = Math.max(
    0,
    c.humanityLoss ?? cyberware.reduce((sum, item) => sum + humanityLossValue(item), 0),
  );
  const humanityCurrent = Math.max(0, humanityMax - humanityLoss);

  const injuryPenalty = criticalInjuries.filter(
    (item) => item.system?.deathSaveIncrease === true,
  ).length;

  return {
    maxHP,
    currentHP,
    seriouslyWounded,
    deathSave: statValue(c, "body"),
    deathSaveTarget: statValue(c, "body") - injuryPenalty,
    woundState,
    actionPenalty,
    humanityMax,
    humanityLoss,
    humanityCurrent,
    empCurrent: Math.floor(humanityCurrent / 10),
    cyberwarePsychosis: humanityCurrent <= 0,
    criticalInjuries: injuryPenalty,
  };
}

export interface DeathSaveResult {
  die: number;
  target: number;
  success: boolean;
  autoFail: boolean;
}

/** Death Save: roll 1d10 under BODY (reduced by Critical Injuries). Natural 10 always fails. */
export function rollDeathSave(target: number): DeathSaveResult {
  const die = d10();
  const autoFail = die === 10;
  return {
    die,
    target,
    success: !autoFail && die < target,
    autoFail,
  };
}

export function resolveItems(
  ids: string[],
  byId: Map<string, CatalogItem>,
): CatalogItem[] {
  return ids.map((id) => byId.get(id)).filter((x): x is CatalogItem => Boolean(x));
}

function resolveEntries<T extends { catalogId: string }>(
  entries: T[],
  byId: Map<string, CatalogItem>,
): Array<{ entry: T; item: CatalogItem }> {
  return entries
    .map((entry) => ({ entry, item: byId.get(entry.catalogId) }))
    .filter((x): x is { entry: T; item: CatalogItem } => Boolean(x.item));
}

export function resolveEquipped(
  equipped: EquippedItem[],
  byId: Map<string, CatalogItem>,
): Array<{ entry: EquippedItem; item: CatalogItem }> {
  return resolveEntries(equipped, byId);
}

export function resolveInventory(
  inventory: InventoryEntry[],
  byId: Map<string, CatalogItem>,
): Array<{ entry: InventoryEntry; item: CatalogItem }> {
  return resolveEntries(inventory, byId);
}

export interface ArmorSummary {
  head: number;
  body: number;
  shield: number;
  shieldMax: number;
}

type LocationKey = "headLocation" | "bodyLocation";

export function armorLocationSP(
  item: CatalogItem,
  location: "head" | "body",
  ablation: Record<string, number> = {},
): number {
  const key: LocationKey = location === "head" ? "headLocation" : "bodyLocation";
  const base = Number(item.system?.[key]?.sp ?? 0) || 0;
  const lost = Number(ablation[item.id] ?? 0) || 0;
  return Math.max(0, base - lost);
}

export function shieldHitPoints(
  item: CatalogItem,
  damage: Record<string, number> = {},
): { current: number; max: number } {
  const max = Number(item.system?.shieldHitPoints?.max ?? 0) || 0;
  const taken = Number(damage[item.id] ?? 0) || 0;
  return { current: Math.max(0, max - taken), max };
}

/** Current SP per location, after ablation. Shields are tracked separately. */
export function armorSummary(
  armor: CatalogItem[],
  ablation: Record<string, number> = {},
): ArmorSummary {
  let head = 0;
  let body = 0;
  let shield = 0;
  let shieldMax = 0;

  for (const piece of armor) {
    const sys = piece.system ?? {};
    if (sys.isShield) {
      const hp = shieldHitPoints(piece, {});
      shieldMax = Math.max(shieldMax, hp.max);
      continue;
    }
    if (sys.isHeadLocation) head = Math.max(head, armorLocationSP(piece, "head", ablation));
    if (sys.isBodyLocation) body = Math.max(body, armorLocationSP(piece, "body", ablation));
  }

  return { head, body, shield, shieldMax };
}

export interface DamageOptions {
  isMelee?: boolean;
  armorPiercing?: boolean;
  ablationValue?: number;
}

export interface DamageResolution {
  incoming: number;
  sp: number;
  hpLoss: number;
  ablated: number;
  isMelee: boolean;
  armorPiercing: boolean;
}

/**
 * Armor: ranged attacks use full SP; melee and armor-piercing attacks use half
 * SP (rounded up). Armor only ablates when it is penetrated and HP is lost.
 */
export function resolveDamage(
  incoming: number,
  sp: number,
  options: DamageOptions = {},
): DamageResolution {
  const isMelee = options.isMelee === true;
  const armorPiercing = options.armorPiercing === true;
  const effectiveSP = isMelee || armorPiercing ? Math.ceil(sp / 2) : sp;
  const amount = Math.max(0, Math.floor(incoming));
  const hpLoss = Math.max(0, amount - effectiveSP);
  const ablated = hpLoss > 0 ? Math.max(1, options.ablationValue ?? 1) : 0;

  return { incoming: amount, sp: effectiveSP, hpLoss, ablated, isMelee, armorPiercing };
}

export function weaponMagazine(item: CatalogItem): number {
  return Math.max(0, Number(item.system?.magazine?.max ?? 0) || 0);
}

/** Rounds per box/purchase for an ammo item. */
export function ammoAmount(item: CatalogItem): number {
  return Math.max(1, Number(item.system?.amount ?? 10) || 10);
}

export function weaponLoaded(character: Character, item: CatalogItem): number {
  const max = weaponMagazine(item);
  const stored = character.weaponLoaded?.[item.id];
  return Number.isFinite(stored) ? Math.max(0, Math.min(max, Number(stored))) : max;
}

export function weaponRof(item: CatalogItem): number {
  return Math.max(1, Math.min(3, Number(item.system?.rof ?? 1) || 1));
}

export interface RangeDV {
  dv: number;
  min: number;
  max: number;
  table: string;
}

function findTableByName(tables: CatalogItem[], name: string): CatalogItem | undefined {
  const needle = name.trim().toLowerCase();
  return tables.find((table) => table.name.trim().toLowerCase() === needle);
}

/**
 * Looks up the DV for a distance from a roll table such as "DV Pistol".
 * Results use inclusive ranges in metres/yards and a numeric description.
 */
export function findRangeDV(
  tables: CatalogItem[],
  tableName: string | undefined,
  distance: number,
): RangeDV | null {
  if (!tableName || !Number.isFinite(distance)) return null;
  const table = findTableByName(tables, tableName);
  if (!table) return null;

  for (const result of table.results ?? []) {
    const range = result.range;
    if (!range || range.length !== 2) continue;
    const [min, max] = range;
    if (distance < min || distance > max) continue;

    const match = /-?\d+/.exec(String(result.description ?? ""));
    if (!match) continue;
    const dv = Number(match[0]);
    if (!Number.isFinite(dv)) continue;
    return { dv, min, max, table: table.name };
  }
  return null;
}

/** Range DV for a weapon; autofire prefers the matching "(Autofire)" table. */
export function weaponRangeDV(
  weapon: CatalogItem,
  distance: number,
  tables: CatalogItem[],
  autofire = false,
): RangeDV | null {
  const tableName = String(weapon.system?.dvTable ?? "").trim();
  if (!tableName) return null;

  if (autofire && !/\(autofire\)/i.test(tableName)) {
    const auto = findRangeDV(tables, `${tableName} (Autofire)`, distance);
    if (auto) return auto;
  }
  return findRangeDV(tables, tableName, distance);
}

export function ammoFitsWeapon(weapon: CatalogItem, ammo: CatalogItem): boolean {
  const varieties = (weapon.system?.ammoVariety ?? [])
    .map((value: unknown) => String(value).toLowerCase())
    .filter(Boolean);
  if (varieties.length === 0) return true;

  const variety = String(ammo.system?.variety ?? ammo.system?.ammoType ?? "")
    .toLowerCase()
    .trim();
  return !variety || varieties.includes(variety);
}

export function selectedAmmo(
  character: Character,
  weapon: CatalogItem,
  byId: Map<string, CatalogItem>,
): CatalogItem | undefined {
  const id = character.weaponAmmo?.[weapon.id];
  if (!id) return undefined;
  const ammo = byId.get(id);
  if (ammo?.type !== "ammo") return undefined;
  return ammoFitsWeapon(weapon, ammo) ? ammo : undefined;
}

export function weaponDamageFormula(weapon: CatalogItem, ammo?: CatalogItem): string {
  const override = ammo?.system?.damage;
  if (override && typeof override === "string") return override;
  return String(weapon.system?.damage ?? "1d6");
}

export function ammoIsArmorPiercing(ammo?: CatalogItem): boolean {
  if (!ammo) return false;
  return String(ammo.system?.type ?? "").toLowerCase() === "armorPiercing".toLowerCase();
}

export function ammoAblation(ammo?: CatalogItem): number {
  const value = Number(ammo?.system?.ablationValue ?? 1) || 1;
  return Math.max(1, Math.min(5, value));
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
