import type { CSSProperties } from "react";
import type { CatalogItem } from "../types";
import { itemCodes } from "../data/catalog";

function hueFor(code: string): number {
  let hue = 0;
  for (let i = 0; i < code.length; i += 1) {
    hue = (hue * 31 + code.charCodeAt(i)) % 360;
  }
  return hue;
}

export function CodeChip({ code, title }: { code: string; title?: string }) {
  const style = { "--hue": hueFor(code) } as CSSProperties;
  return (
    <span className="src" style={style} title={title ?? code}>
      {code}
    </span>
  );
}

export function SourceBadge({
  item,
  all = false,
}: {
  item: CatalogItem;
  all?: boolean;
}) {
  const codes = itemCodes(item);
  if (codes.length === 0) {
    return (
      <span className="src src-none" title="No source recorded">
        —
      </span>
    );
  }

  const [primary, ...rest] = codes;
  return (
    <span className="src-group">
      <CodeChip code={primary} title={item.sourceBook ?? primary} />
      {all
        ? rest.map((code) => <CodeChip key={code} code={code} title={code} />)
        : rest.length > 0 && (
            <span className="src src-more" title={`Also in: ${rest.join(", ")}`}>
              +{rest.length}
            </span>
          )}
    </span>
  );
}
