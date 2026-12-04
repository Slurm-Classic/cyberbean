import { useMemo, useState } from "react";
import type { CatalogItem, Character, SourceType } from "../types";
import {
  ITEM_TYPE_LABELS,
  SOURCE_TYPE_LABELS,
  SOURCE_TYPE_ORDER,
} from "../types";
import type { Catalog } from "../data/catalog";
import { filterItems } from "../data/catalog";
import { inventoryQty } from "../lib/character";
import { SourceBadge } from "./SourceBadge";

interface Props {
  catalog: Catalog;
  character: Character;
  onAdd: (item: CatalogItem) => void;
}

function humanize(value: unknown): string {
  return String(value ?? "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function metaLine(item: CatalogItem): string {
  const s = item.system ?? {};
  const price = s.price?.market != null ? `${s.price.market} eb` : "— eb";
  switch (item.type) {
    case "weapon":
      return `${s.damage ?? "?"} dmg · ROF ${s.rof ?? "?"} · ${price}`;
    case "armor": {
      if (s.isShield) {
        const hp = s.shieldHitPoints?.max ?? "?";
        const sp = Math.max(Number(s.headLocation?.sp ?? 0), Number(s.bodyLocation?.sp ?? 0));
        return `Shield ${hp} HP · SP ${sp} · ${price}`;
      }
      const penalty = Number(s.penalty ?? 0);
      return `SP ${s.headLocation?.sp ?? 0}/${s.bodyLocation?.sp ?? 0}${
        penalty ? ` · −${penalty} penalty` : ""
      } · ${price}`;
    }
    case "cyberware": {
      const hl = s.humanityLoss?.static ?? 0;
      const where = s.installLocation ? ` · ${humanize(s.installLocation)}` : "";
      return `HL ${hl}${where} · ${price}`;
    }
    case "cyberpet":
      return `${s.level ?? "cyberpet"} · HP ${s.hp ?? "?"} · ${price}`;
    case "martialArt":
      return `${s.skill ?? "Martial Art"}${s.rof ? ` · ROF ${s.rof}` : ""}`;
    case "spell":
      return `${s.standard?.range ?? "spell"} · HP ${s.standard?.hpCost ?? "?"} · ${price}`;
    case "explosive":
      return `${s.damage ?? "?"} · ${humanize(s.availability)} · ${price}`;
    case "acpaFrame":
      return `BODY ${s.body ?? "?"} · HP ${s.hp ?? "?"} · ${price}`;
    case "acpaShell":
      return `SP ${s.sp ?? "?"} · HP ${s.hp ?? "?"} · ${price}`;
    case "acpa":
      return `HP ${s.hp ?? "?"} · SP ${s.sp ?? "?"} · BODY ${s.body ?? "?"} · ${price}`;
    case "ammo":
      return `${s.damage ?? "—"} ${humanize(s.ammoType)} · amount ${s.amount ?? 1} · ${price}`.trim();
    case "vehicle":
      return `SDP ${s.sdp ?? "?"} · ${s.seats ?? "?"} seats · ${s.speedCombat ?? "?"} · ${price}`;
    case "drug":
      return `${humanize(s.usage)} · amount ${s.amount ?? 1} · ${price}`;
    case "cyberdeck":
      return `${humanize(s.quality)} · ${s.installedItems?.slots ?? "?"} slots · ${price}`;
    case "program":
      return `ATK ${s.atk ?? "?"} · DEF ${s.def ?? "?"} · SPD ${s.spd ?? "?"} · PER ${s.per ?? "?"} · ${price}`;
    case "clothing":
      return `${humanize(s.style)} ${humanize(s.type)}`.trim() + ` · ${price}`;
    case "itemUpgrade": {
      const slots = s.installedItems?.slots;
      if (s.hostCyberware) return `Host: ${s.hostCyberware} · ${price}`;
      return `${humanize(s.installLocation)}${slots ? ` · ${slots} slots` : ""} · ${price}`;
    }
    case "criticalInjury":
      return `${s.location ?? "injury"}${s.deathSaveIncrease ? " · +1 Death Save" : ""}`;
    default:
      return [
        s.amount ? `amount ${s.amount}` : "",
        humanize(s.usage),
        price,
      ]
        .filter(Boolean)
        .join(" · ");
  }
}

function ownedCount(character: Character, item: CatalogItem): number {
  switch (item.type) {
    case "weapon":
      return character.weapons
        .filter((w) => w.catalogId === item.id)
        .reduce((a, w) => a + w.qty, 0);
    case "armor":
      return character.armor.includes(item.id) ? 1 : 0;
    case "cyberware":
      return character.cyberware.includes(item.id) ? 1 : 0;
    case "criticalInjury":
      return (character.criticalInjuries ?? []).includes(item.id) ? 1 : 0;
    default:
      return inventoryQty(character, item.id);
  }
}

export function GearBrowser({ catalog, character, onAdd }: Props) {
  const types = useMemo(
    () =>
      Object.keys(ITEM_TYPE_LABELS).filter(
        (type) => (catalog.byType[type]?.length ?? 0) > 0,
      ),
    [catalog],
  );

  const [type, setType] = useState("weapon");
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [sourceType, setSourceType] = useState<SourceType | "all">("all");

  const availableTypes = useMemo(
    () =>
      SOURCE_TYPE_ORDER.filter((candidate) =>
        catalog.legend.some(
          (entry) =>
            (entry.sourceType ?? "unknown") === candidate &&
            (entry.count > 0 || entry.appearsIn > 0),
        ),
      ),
    [catalog],
  );

  const sourceOptions = useMemo(
    () =>
      [...catalog.legend]
        .filter(
          (entry) =>
            entry.status !== "not-cataloged" &&
            (entry.count > 0 || entry.appearsIn > 0),
        )
        .sort((a, b) => a.code.localeCompare(b.code)),
    [catalog],
  );

  const results = useMemo(
    () =>
      filterItems(
        catalog.byType[type] ?? [],
        {
          query,
          type,
          code,
          sourceType: sourceType === "all" ? undefined : sourceType,
        },
        catalog.legendByCode,
      ),
    [catalog, type, query, code, sourceType],
  );

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Catalog</h2>
        <span className="muted">
          {results.length} of {catalog.byType[type]?.length ?? 0}
        </span>
      </div>

      <div className="type-tabs">
        {types.map((t) => (
          <button
            type="button"
            key={t}
            className={t === type ? "active" : ""}
            onClick={() => setType(t)}
          >
            {ITEM_TYPE_LABELS[t]}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search catalog…"
          aria-label="Search catalog"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          value={sourceType}
          aria-label="Filter by source category"
          onChange={(e) => setSourceType(e.target.value as SourceType | "all")}
        >
          <option value="all">All content</option>
          {availableTypes.map((candidate) => (
            <option key={candidate} value={candidate}>
              {SOURCE_TYPE_LABELS[candidate]}
            </option>
          ))}
        </select>
        <select
          value={code}
          aria-label="Filter by source book"
          onChange={(e) => setCode(e.target.value)}
        >
          <option value="">All sources</option>
          {availableTypes.map((candidate) => {
            const options = sourceOptions.filter(
              (entry) => (entry.sourceType ?? "unknown") === candidate,
            );
            if (options.length === 0) return null;
            return (
              <optgroup key={candidate} label={SOURCE_TYPE_LABELS[candidate]}>
                {options.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.book}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>

      <div className="catalog-list">
        {results.map((item) => {
          const owned = ownedCount(character, item);
          const source = catalog.legendByCode.get(item.sourceCode ?? "");
          const sourceType = source?.sourceType ?? "unknown";
          return (
            <div className="catalog-row" key={item.id}>
              <div className="catalog-main">
                <div className="catalog-name">
                  {item.name}
                  <SourceBadge item={item} all />
                  {sourceType !== "core" && sourceType !== "unknown" && (
                    <span
                      className={`source-category ${sourceType}`}
                      title={`${source?.book ?? ""} · ${SOURCE_TYPE_LABELS[sourceType]}`}
                    >
                      {SOURCE_TYPE_LABELS[sourceType]}
                    </span>
                  )}
                  {source?.era === "2077" && (
                    <span className="source-era" title="Cyberpunk 2077 era">
                      2077
                    </span>
                  )}
                </div>
                <div className="muted small">{metaLine(item)}</div>
              </div>
              <button
                type="button"
                className="add"
                aria-label={`Add ${item.name}`}
                onClick={() => onAdd(item)}
              >
                {owned > 0 ? `Add (${owned})` : "Add"}
              </button>
            </div>
          );
        })}
        {results.length === 0 && <p className="muted">Nothing matches those filters.</p>}
      </div>
    </section>
  );
}
