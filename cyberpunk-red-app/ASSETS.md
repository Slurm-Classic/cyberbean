# Visual assets and theme

The current UI theme is built from assets extracted from the local
**Cyberpunk 2077 2.5** installation, plus open-source font substitutes.

## Extracted from the game

Source archive: `archive/pc/content/basegame_1_engine.archive`
Extraction tool: WolvenKit CLI 9.1.1 (not committed; downloaded to a temp folder).

| App asset | Game source | Notes |
|---|---|---|
| `src/assets/cp2077/tab-sheet.png` | `base/gameplay/gui/common/icons/quickhacks_icons.png` | 64×64 crop at (192, 0) |
| `src/assets/cp2077/tab-skills.png` | same atlas | 64×64 crop at (64, 0) |
| `src/assets/cp2077/tab-gear.png` | same atlas | 64×64 crop at (0, 0) |
| `src/assets/cp2077/tab-combat.png` | same atlas | 64×64 crop at (256, 64) |
| `src/assets/cp2077/tab-dice.png` | same atlas | 64×64 crop at (384, 0) |
| `src/assets/cp2077/shape-triangle.png` | `base/gameplay/gui/common/shapes/atlas_shapes_sync_1080p.png` | 64×40 crop at (448, 704) |
| `src/assets/cp2077/roles/*.png` | `base/gameplay/gui/common/icons/quickhacks_icons.png` | 64×64 role icons (see `roleIcons.ts` for the 10 crops) |
| `src/assets/cp2077/night-city-backdrop.jpg` | `base/gameplay/gui/fullscreen/main_menu/menu_background_pl_1080p.png` | top 1000px resized to 900×1400, JPEG q80 |

Role-icon crops (64×64): Solo (256,64), Rockerboy (64,256), Netrunner
(256,192), Tech (128,64), Medtech (256,128), Media (64,0), Lawman (320,0),
Exec (384,64), Fixer (448,64), Nomad (256,256).

The game's own UI font families were inspected in
`base/gameplay/gui/fonts/{raj,blender,orbitron,industry}/*.inkfontfamily`.
The app uses **Rajdhani** (game family `Raj`) and **Orbitron** (game family
`Orbitron`), both available under the SIL Open Font License. Blender Pro is the
game's main display face but is not redistributable, so Rajdhani covers that
role here.

## Theme tokens

The palette follows the game's UI language:

- yellow `#fcee0a` — primary accent / selected state
- cyan `#00e5ff` — secondary accent / data
- magenta `#ff2e88` — role accent / glitch
- red `#ff2e5b` — danger / wounds
- near-black `#050608` — background

The visual language also includes clipped panel corners, caution-strip
underlines, scanlines, HUD-style labels, and Rajdhani/Orbitron typography.

## Licensing

**Cyberpunk 2077 UI art and icons are © CD Projekt Red.** They are included here
for a private, non-commercial fan build only. Do not publish or redistribute
this build with those extracted icons/shapes; replace them with original SVG
icons before making the app public.

Cyberpunk RED game content remains © R. Talsorian Games and is used under the
Homebrew Content Policy. The fonts are used under the SIL Open Font License.
