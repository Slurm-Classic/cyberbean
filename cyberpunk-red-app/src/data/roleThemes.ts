// Role accent palettes, applied as CSS custom properties on the character sheet shell.
// Every accent stays legible on the near-black page (#08080c) and panels (#11111a).
// Solo preserves the original app palette; all other entries are additive role themes.

export interface RoleTheme {
  /** Primary accent: headings, brand mark, active tab, skill totals. */
  accent: string;
  /** Secondary accent: sub-headings, links, add buttons, focus rings. */
  accent2: string;
  /** Page background glow, already an rgba() string. */
  glow1: string;
  /** Second page background glow, already an rgba() string. */
  glow2: string;
}

export const ROLE_THEMES: Record<string, RoleTheme> = {
  // accent 15.5:1 on panel, accent2 12.2:1 on panel
  Solo: {
    accent: "#fcee0a",
    accent2: "#00e5ff",
    glow1: "rgba(0, 229, 255, 0.08)",
    glow2: "rgba(255, 46, 136, 0.07)",
  },
  // accent 6.2:1 on panel, accent2 7.0:1 on panel
  Rockerboy: {
    accent: "#ff4fa3",
    accent2: "#b388ff",
    glow1: "rgba(255, 79, 163, 0.08)",
    glow2: "rgba(179, 136, 255, 0.07)",
  },
  // accent 14.1:1 on panel, accent2 12.0:1 on panel
  Netrunner: {
    accent: "#3dff7a",
    accent2: "#2ee6d6",
    glow1: "rgba(61, 255, 122, 0.08)",
    glow2: "rgba(46, 230, 214, 0.07)",
  },
  // accent 9.0:1 on panel, accent2 8.5:1 on panel
  Tech: {
    accent: "#ff9d2e",
    accent2: "#7fb0ff",
    glow1: "rgba(255, 157, 46, 0.08)",
    glow2: "rgba(127, 176, 255, 0.07)",
  },
  // accent 13.6:1 on panel, accent2 8.1:1 on panel
  Medtech: {
    accent: "#3df5d6",
    accent2: "#ff8a6b",
    glow1: "rgba(61, 245, 214, 0.08)",
    glow2: "rgba(255, 138, 107, 0.07)",
  },
  // accent 10.0:1 on panel, accent2 5.3:1 on panel
  Media: {
    accent: "#5cc8ff",
    accent2: "#ff3b45",
    glow1: "rgba(92, 200, 255, 0.08)",
    glow2: "rgba(255, 59, 69, 0.07)",
  },
  // accent 6.0:1 on panel, accent2 13.0:1 on panel
  Lawman: {
    accent: "#6a8aff",
    accent2: "#ffd24a",
    glow1: "rgba(106, 138, 255, 0.08)",
    glow2: "rgba(255, 210, 74, 0.07)",
  },
  // accent 15.7:1 on panel, accent2 6.2:1 on panel
  Exec: {
    accent: "#f2ef9a",
    accent2: "#6f8dff",
    glow1: "rgba(242, 239, 154, 0.08)",
    glow2: "rgba(111, 141, 255, 0.07)",
  },
  // accent 5.5:1 on panel, accent2 10.8:1 on panel
  Fixer: {
    accent: "#a86bff",
    accent2: "#4ade80",
    glow1: "rgba(168, 107, 255, 0.08)",
    glow2: "rgba(74, 222, 128, 0.07)",
  },
  // accent 4.8:1 on panel, accent2 9.6:1 on panel
  Nomad: {
    accent: "#dc5346",
    accent2: "#6bc2ff",
    glow1: "rgba(220, 83, 70, 0.08)",
    glow2: "rgba(107, 194, 255, 0.07)",
  },
};

/** Solo is the original app palette and must stay exactly as specified below. */
export const DEFAULT_ROLE_THEME: RoleTheme = ROLE_THEMES.Solo;

export function themeForRole(name?: string | null): RoleTheme {
  return (name && ROLE_THEMES[name]) || DEFAULT_ROLE_THEME;
}
