# Visual assets and theme

All app artwork in this folder is **original SVG** created for Night City
Sheets. No Cyberpunk 2077 or Cyberpunk RED art, icons, logos, or textures are
bundled.

## Assets

| App asset | Purpose |
|---|---|
| `src/assets/ui/tab-sheet.svg` | Sheet tab icon (person) |
| `src/assets/ui/tab-skills.svg` | Skills tab icon (eye) |
| `src/assets/ui/tab-gear.svg` | Gear tab icon (hex/tool) |
| `src/assets/ui/tab-combat.svg` | Combat tab icon (crosshair) |
| `src/assets/ui/tab-dice.svg` | Dice tab icon (d10) |
| `src/assets/ui/tab-spells.svg` | Spells tab icon (spark) |
| `src/assets/ui/tab-pets.svg` | Pets tab icon (paw) |
| `src/assets/ui/night-city-backdrop.svg` | Original neon skyline/grid backdrop |
| `src/components/RoleEmblem.tsx` | 10 original inline Role emblems: Solo reticle, Rockerboy guitar, Netrunner visor/jack, Tech gear + bolt, Medtech cross, Media camera, Lawman shield + star, Exec briefcase, Fixer exchange arrows, Nomad steering wheel |

The tab icons are used as CSS masks, so they tint with the active accent. The
Role emblems are inline SVG components that draw with `currentColor`, so they
inherit the active Role accent and stay crisp at any size. Inline `mask-image`
styles are avoided because React 19 does not apply them reliably.

## Fonts

- **Rajdhani** — SIL Open Font License
- **Orbitron** — SIL Open Font License

Both are bundled as WOFF2 files in `src/assets/fonts/`. They are the same
open-source families referenced by the game UI, but no font files are extracted
from the game.

## Theme tokens

- yellow `#fcee0a` — primary accent / selected state
- cyan `#00e5ff` — secondary accent / data
- magenta `#ff2e88` — role accent / glitch
- red `#ff2e5b` — danger / wounds
- near-black `#050608` — background

Visual language: clipped panel corners, caution-strip underlines, scanlines,
HUD-style labels, and Rajdhani/Orbitron typography.

## Licensing

App code and the original SVG artwork in this folder are free to license as you
like. Cyberpunk RED game content remains © R. Talsorian Games and is used under
their Homebrew Content Policy. The bundled fonts are used under the SIL Open
Font License.
