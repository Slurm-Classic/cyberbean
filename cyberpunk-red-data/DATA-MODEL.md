# Suggested data model

TypeScript shapes that map 1:1 onto the converted JSON. The catalog is
read-only; characters reference catalog IDs. Adjust to taste — the important
part is keeping **inputs** (stats, levels, installed items) separate from
**derived** values (HP, SP, effective skill totals).

## Primitive enums

These come straight from `schema/skill.json` upstream, so they are safe to use
as literal unions:

```ts
export type StatKey =
  | "int" | "ref" | "dex" | "tech" | "cool"
  | "will" | "move" | "body" | "luck" | "emp";

export type SkillCategory =
  | "awarenessSkills" | "bodySkills" | "controlSkills"
  | "educationSkills" | "fightingSkills" | "performanceSkills"
  | "rangedweaponSkills" | "socialSkills" | "techniqueSkills";

export type SkillType =
  | "generic" | "language" | "localExpert"
  | "martialArt" | "playInstrument" | "science";

export type Quality = "poor" | "standard" | "excellent";

export interface SourceRef {
  book: string;   // "Cyberpunk RED", "Black Chrome", ...
  page: number;
}
```

## Catalog entities

```ts
interface CatalogBase {
  id: string;              // Foundry _id, stable within a catalog version
  name: string;
  img?: string;            // icon path (not bundled in data/raw)
  _pack?: string;          // origin folder: weapons, cyberware, skills, ...
  _set?: "core" | "dlc";   // which upstream repo it came from

  /** 3-letter code for the original printing, e.g. "BLC", "IR3". */
  sourceCode: string | null;
  /** Every printing, e.g. ["BLC","EXO","IR2"]. Use for "also in" badges. */
  sourceCodes: string[];
  /** Full title of the original book, e.g. "Black Chrome". */
  sourceBook: string | null;
}

export interface Skill extends CatalogBase {
  type: "skill";
  system: {
    stat: StatKey;
    category: SkillCategory;
    skillType: SkillType;
    level: number;          // template value, 0 in catalog
    basic: boolean;         // usable untrained
    core: boolean;
    difficulty: "typical" | "difficult" | "role";
    sources: SourceRef[];
  };
}

export interface RoleAbility {
  name: string;
  rank: number;
  multiplier: number;    // e.g. 0.5 = half rank
  bonusRatio: number;
  stat: StatKey | "--";
  skill: string | "--";
  hasRoll: boolean;
  isSituational: boolean;
  universalBonuses: string[];
  bonuses: string[];
}

export interface Role extends CatalogBase {
  type: "role";
  system: {
    rank: number;
    mainRoleAbility: string;      // "Combat Awareness", "Maker", ...
    addRoleAbilityRank: boolean;
    abilities: RoleAbility[];     // sub-abilities (Medtech specialties, Solo ranks…)
    sources: SourceRef[];
  };
}

export interface Weapon extends CatalogBase {
  type: "weapon";
  system: {
    damage: string;               // "2d6", "3d6"
    rof: number;
    weaponSkill: string;          // "Handgun", "Shoulder Arms", ...
    weaponType: string;           // "medPistol", "heavyMelee", ...
    isRanged: boolean;
    handsReq: number;
    magazine: { max: number; value: number };
    usesType: "magazine" | "external" | "none" | string;
    ammoVariety: string[];
    fireModes: { autoFire: number; suppressiveFire: boolean };
    concealable: { concealable: boolean; isConcealed: boolean };
    quality: Quality;
    price: { market: number };
    dvTable: string;              // lookup key into rollTable entries
    canIgnoreArmor: boolean;
    ignoreArmorPercent: number;
    ignoreBelowSP: number;
    installedItems: InstalledItems;
    sources: SourceRef[];
  };
}

export interface Cyberware extends CatalogBase {
  type: "cyberware";
  system: {
    humanityLoss: { static: number; roll: string };  // e.g. 7 / "2d6"
    installLocation: string;      // enum in schema/cyberware.json
    isFoundational: boolean;      // foundational vs. optional
    isWeapon: boolean;
    isElectronic: boolean;
    installedItems: InstalledItems;   // slot count lives here
    price: { market: number };
    sources: SourceRef[];
  };
}

export interface InstalledItems {
  allowed: boolean;
  allowedTypes: string[];         // ["itemUpgrade","ammo"]
  slots: number;
  usedSlots: number;
  list: string[];                 // child CATALOG IDs (resolved by the pipeline)
}

export interface Armor extends CatalogBase {
  type: "armor";
  system: {
    headLocation: { sp: number; ablation: number };
    bodyLocation: { sp: number; ablation: number };
    isHeadLocation: boolean;
    isBodyLocation: boolean;
    isShield: boolean;
    shieldHitPoints: { max: number; value: number };
    penalty: number;
    concealable: { concealable: boolean; isConcealed: boolean };
    installedItems: InstalledItems;
    price: { market: number };
    sources: SourceRef[];
  };
}

export interface RollTable extends CatalogBase {
  type: "rollTable";
  results: Array<{
    range: [number, number];
    weight: number;
    type?: "text" | "document";
    description?: string;         // DV value or table text
    name?: string;
    documentId?: string;          // resolved catalog id, when the result links one
  }>;
}
```

> Spot-checked against the current packs; `schema/armor.json` upstream is the
> authoritative shape if a future Foundry version adds fields.

## Character (your own table)

```ts
export type WoundState = "unharmed" | "seriously" | "mortally";

export interface Character {
  id: string;
  name: string;
  playerName?: string;

  roleId: string;
  roleRank: number;
  secondaryRoleId?: string;       // multi-role / secondary ability

  stats: Record<StatKey, number>;

  /** Catalog skill id -> points invested. Separates "suggested" catalog rows
   *  from the player's actual allocation and lets you add custom skills. */
  skills: Record<string, { level: number; note?: string }>;

  cyberware: EquippedItem[];
  weapons: EquippedItem[];
  armor: EquippedItem[];
  gear: EquippedItem[];

  /** Permanent Humanity lost to cyberware. Removing chrome does not refund it. */
  humanityLoss: number;
  /** Catalog IDs of current Critical Injuries; each can add +1 to Death Saves. */
  criticalInjuries: string[];
  dead?: boolean;

  eurobucks: number;
  lifepath?: Lifepath;

  derived: DerivedStats;          // computed, not authored
  meta: {
    ruleset: "RED";
    catalogVersion: string;       // manifest.json generatedAt or your own semver
    createdAt: string;
    updatedAt: string;
  };
}

export interface EquippedItem {
  catalogId: string;
  quantity: number;
  equipped: boolean;
  /** Recursive: upgrades/ammo attached to weapons or cyberware. */
  children?: EquippedItem[];
  /** Per-instance overrides, e.g. current magazine, ablation, custom name. */
  state?: Record<string, unknown>;
}

export interface DerivedStats {
  maxHP: number;
  currentHP: number;
  seriouslyWounded: number;       // ceil(maxHP / 2)
  deathSave: number;              // BODY
  deathSaveTarget: number;        // BODY - Critical Injury penalty
  woundState: WoundState;
  actionPenalty: number;          // 0, -2 (Seriously), -4 (Mortally)

  humanityMax: number;            // EMP x 10 at creation
  humanityCurrent: number;        // max - permanent humanityLoss
  empCurrent: number;             // floor(humanityCurrent / 10)
  cyberwarePsychosis: boolean;    // humanityCurrent <= 0

  // Optional convenience caches:
  initiative: number;
  armorSP: Record<string, number>;    // per location
  effectiveSkills: Record<string, number>; // skillId -> stat + level + mods
}
```

### Why store `skills` as a map, not an array

- The catalog has 147 skills; a character only uses a subset.
- Players also invent skills (Local Expert: your home, martial arts styles,
  languages, sciences).
- A map by catalog ID makes recomputation and migrations trivial.
- For custom skills, allow `catalogId` to be a generated `custom:*` key and keep
  a small `{ name, stat, category }` shadow record.

## Rules-engine notes

| Rule | Implementation hint |
|---|---|
| Skill check | `1d10 + stat + skillLevel + mods` |
| Critical success | natural 10 → roll one extra d10 and add (explodes once) |
| Critical failure | natural 1 → subtract one extra d10 |
| Max HP | `10 + 5 × ceil((BODY + WILL) / 2)` |
| Humanity | starts at `EMP × 10`; cyberware subtracts static or rolled loss |
| EMP | `floor(humanity / 10)` |
| Seriously Wounded | `ceil(maxHP / 2)`; −2 to all Actions |
| Mortally Wounded | 0 HP; −4 to Actions and −6 MOVE; Death Save each turn |
| Death Save | roll `1d10` under BODY minus Critical Injury penalty; natural 10 fails |
| Critical Injuries | each `deathSaveIncrease` injury adds +1 to the Death Save target penalty |
| Armor | SP reduces damage per location; ablate by 1 per penetrating hit |
| Autofire | consumes 10 rounds, DV table lookup, damage multiplier |

Verify the exact formulas against the printing you own and against
`src/modules/rolls/` in the Foundry source. Treat this table as a checklist,
not as authoritative text.

## ID strategy

Foundry `_id` values are stable enough to key a catalog, but they are opaque
and can be regenerated if upstream rebuilds a pack. Recommended:

```ts
catalogKey = `${type}:${slug(name)}`     // "weapon:medium-pistol"
foundryId  = item.id                     // keep for round-tripping
```

Then character rows survive catalog refreshes even if IDs change. Keep a
`migrations` map in your seed step when a `catalogKey` is renamed.

## Validation

Use the upstream JSON Schemas directly:

```bash
# one-off, with ajv-cli
npx ajv-cli validate -s schema/weapon.json -d "data/cpr/by-type/weapon.json" --spec=draft7
```

Or generate Zod schemas from them (`json-schema-to-zod`) so runtime and build
time share one source of truth.
