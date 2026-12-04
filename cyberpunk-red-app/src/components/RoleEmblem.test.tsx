import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RoleEmblem, ROLE_NAMES } from "./RoleEmblem";

describe("RoleEmblem", () => {
  it("draws a distinct emblem for every Role", () => {
    const seen = new Map<string, string>();

    for (const name of ROLE_NAMES) {
      const html = renderToStaticMarkup(<RoleEmblem role={name} size={24} />);

      expect(html).toContain("<svg");
      expect(html).toContain('viewBox="0 0 24 24"');
      expect(html).toContain("<path");
      expect(html).not.toContain("NaN");
      expect(seen.has(html), `${name} duplicates ${seen.get(html)}`).toBe(false);

      seen.set(html, name);
    }

    expect(seen.size).toBe(ROLE_NAMES.length);
  });

  it("renders in the current accent colour instead of a bitmap", () => {
    const html = renderToStaticMarkup(<RoleEmblem role="Netrunner" />);

    expect(html).toContain('stroke="currentColor"');
    expect(html).not.toContain("mask-image");
    expect(html).not.toContain("<img");
  });

  it("falls back to Solo for missing or unknown Roles", () => {
    const fallback = renderToStaticMarkup(<RoleEmblem role={null} />);

    expect(renderToStaticMarkup(<RoleEmblem role="Bounty Hunter" />)).toBe(fallback);
    expect(renderToStaticMarkup(<RoleEmblem />)).toBe(fallback);
  });
});
