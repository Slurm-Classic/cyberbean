import type { BookCode, CatalogItem, SourceType } from "../types";
import { SKILL_CATEGORIES } from "../types";

export interface Catalog {
  items: CatalogItem[];
  byId: Map<string, CatalogItem>;
  byType: Record<string, CatalogItem[]>;
  legend: BookCode[];
  legendByCode: Map<string, BookCode>;
  skills: CatalogItem[];
  roles: CatalogItem[];
}

export async function loadCatalog(): Promise<Catalog> {
  const base = import.meta.env.BASE_URL;
  const [itemsRes, legendRes] = await Promise.all([
    fetch(`${base}data/items.json`),
    fetch(`${base}data/book-codes.json`),
  ]);

  if (!itemsRes.ok) throw new Error(`Could not load items.json (${itemsRes.status})`);

  const items = (await itemsRes.json()) as CatalogItem[];
  const legend = legendRes.ok ? ((await legendRes.json()) as BookCode[]) : [];

  const byId = new Map<string, CatalogItem>();
  const byType: Record<string, CatalogItem[]> = {};

  for (const item of items) {
    byId.set(item.id, item);
    (byType[item.type] ??= []).push(item);
  }

  for (const list of Object.values(byType)) {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }

  const categoryOrder = new Map(SKILL_CATEGORIES.map((c, i) => [c.key, i]));
  const skills = [...(byType.skill ?? [])].sort((a, b) => {
    const ca = categoryOrder.get(a.system?.category ?? "") ?? 99;
    const cb = categoryOrder.get(b.system?.category ?? "") ?? 99;
    return ca - cb || a.name.localeCompare(b.name);
  });

  const roles = [...(byType.role ?? [])].sort((a, b) => a.name.localeCompare(b.name));

  return {
    items,
    byId,
    byType,
    legend,
    legendByCode: new Map(legend.map((b) => [b.code, b])),
    skills,
    roles,
  };
}

export interface ItemFilter {
  query?: string;
  type?: string;
  code?: string;
  sourceType?: SourceType;
}

export function filterItems(
  items: CatalogItem[],
  filter: ItemFilter,
  legendByCode?: Map<string, BookCode>,
): CatalogItem[] {
  const needle = (filter.query ?? "").trim().toLowerCase();
  return items.filter((item) => {
    if (filter.type && item.type !== filter.type) return false;
    const codes = item.sourceCodes?.length
      ? item.sourceCodes
      : item.sourceCode
        ? [item.sourceCode]
        : [];
    if (filter.code && !codes.includes(filter.code)) return false;
    if (filter.sourceType) {
      // Category means the PRIMARY/original printing, not reprints. Otherwise
      // every core item collected in an Interface RED volume would count as a
      // compilation item.
      const primary = item.sourceCode ?? codes[0];
      if (!primary || legendByCode?.get(primary)?.sourceType !== filter.sourceType) {
        return false;
      }
    }
    if (needle && !item.name.toLowerCase().includes(needle)) return false;
    return true;
  });
}

export function itemCodes(item: CatalogItem): string[] {
  if (item.sourceCodes?.length) return item.sourceCodes;
  return item.sourceCode ? [item.sourceCode] : [];
}
