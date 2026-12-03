import { useMemo, useState } from "react";
import type { CatalogItem, Character } from "../types";
import { ITEM_TYPE_LABELS } from "../types";
import type { Catalog } from "../data/catalog";
import { filterItems } from "../data/catalog";
import { SourceBadge } from "./SourceBadge";

interface Props {
  catalog: Catalog;
  character: Character;
  onAdd: (item: CatalogItem) => void;
}

function metaLine(item: CatalogItem): string {
  const s = item.system ?? {};
  switch (item.type) {
    case "weapon":
      return `${s.damage ?? "?"} dmg · ROF ${s.rof ?? "?"} · ${s.price?.market ?? "?"} eb`;
    case "armor":
      return `SP ${s.headLocation?.sp ?? 0}/${s.bodyLocation?.sp ?? 0} · ${
        s.price?.market ?? "?"
      } eb`;
    case "cyberware":
      return `HL ${s.humanityLoss?.static ?? 0} · ${s.price?.market ?? "?"} eb`;
    case "criticalInjury":
      return `${s.location ?? "injury"}${s.deathSaveIncrease ? " · +1 Death Save" : ""}`;
    case "ammo":
      return `${s.damage ?? ""} ${s.ammoType ?? ""} · ${s.price?.market ?? "?"} eb`.trim();
    case "vehicle":
      return `${s.price?.market ?? "?"} eb`;
    default:
      return s.price?.market != null ? `${s.price.market} eb` : "";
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
      return character.gear.includes(item.id) ? 1 : 0;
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

  const results = useMemo(
    () => filterItems(catalog.byType[type] ?? [], { query, type, code }),
    [catalog, type, query, code],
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
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={code} onChange={(e) => setCode(e.target.value)}>
          <option value="">All sources</option>
          {[...catalog.legend]
            .sort((a, b) => a.code.localeCompare(b.code))
            .map((b) => (
              <option key={b.code} value={b.code}>
                {b.code} — {b.book}
              </option>
            ))}
        </select>
      </div>

      <div className="catalog-list">
        {results.map((item) => {
          const owned = ownedCount(character, item);
          return (
            <div className="catalog-row" key={item.id}>
              <div className="catalog-main">
                <div className="catalog-name">
                  {item.name}
                  <SourceBadge item={item} all />
                </div>
                <div className="muted small">{metaLine(item)}</div>
              </div>
              <button type="button" className="add" onClick={() => onAdd(item)}>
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
