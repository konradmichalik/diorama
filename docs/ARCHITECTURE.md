# Architecture

Diorama is a single-page browser game without a framework. three.js r147 comes
from a CDN; everything else is in this repository.

## Build model

`tools/build.mjs` concatenates the files listed in `src/manifest.json` and wraps
the scripts in one function. All script files therefore **share one scope**:
a `const` or function defined in one file is visible in every other file.

- The order in `manifest.json` is the load order.
- Function declarations are hoisted and can be used from any file.
- `const`/`let` and statements that run while loading (listeners, `rare(...)`
  registrations) need their dependencies earlier in the manifest. A wrong order
  shows up at once as a `ReferenceError` in `npm test -- --quick`.
- There are no imports. To find a name, search for it in `src/js`.

The build writes `index.html`, `game.js` and `version.json` into the repository
root, because GitHub Pages serves the root. `--single <file>` produces one
self-contained HTML file instead.

## Layout of `src/`

| Path | Content |
| --- | --- |
| `index.html` | Markup of all screens and dialogs; `<!--STYLES-->` and `<!--GAME-->` are filled by the build |
| `css/` | Styles, numbered in cascade order |
| `js/core/` | Renderer and camera setup, helpers, events, viewport, frame loop, start, resume and update check |
| `js/scene/` | Materials, instancing pools, props, buildings, light, seasons shader, atmosphere, thumbnails, quality levels |
| `js/tiles/` | How each tile looks: base, variants, rare, special and desert tiles, and `buildTile` |
| `js/data/` | Plain data: landscapes and modes, reactions (discoveries), journey islands and stages |
| `js/game/` | Rules and state: bag, quests, discoveries, board, seasons, scoring, frontier, game flow |
| `js/journey/` | Campaign logic and the journey map |
| `js/ui/` | HUD, menu, dialogs, tutorial, tips, input, photo mode, sharing |
| `js/audio/` | Generated music and sounds |
| `js/dev/` | Debug panel |

## How a move runs

1. `ui/input.js` maps a tap to a cell and calls `place(q, r)` in `game/flow.js`.
2. `placeTile` adds the tile (`game/board.js`), scores it (`game/scoring.js`),
   lets neighbours transform (`game/discoveries.js`) and checks quests (`game/quests.js`).
3. `place` emits `placed` with the state before the move. The tutorial
   (`ui/tutorial.js`) and the campaign (`journey/campaign.js`) listen to it.
4. `hud()` in `ui/hud.js` redraws the displays; `finish()` ends the island.

Events are the way to react to the game from outside the flow (`core/events.js`):
`on('placed', fn)` and `on('newGame', fn)`.

## Common changes

- **New discovery**: add an entry to `REACTIONS` or `RARES` in `data/reactions.js`. A simple
  one points to a variant index in `VARIANTS` (`tiles/variants.js`); a rare or
  special one has a `key` and a builder registered with `rare(type, key, builder)`
  in `tiles/rare.js` or `tiles/special.js`.
- **New stage goal or island**: `DEST` and `STAGES` in `data/journey.js`;
  goal kinds are interpreted by `goalText` and `goalHave` in `journey/campaign.js`.
- **New landscape**: `TYPES` in `data/types-modes.js`, a cap colour, variants and
  builders as in `tiles/desert.js`, and its scoring in `game/scoring.js`.
- **Texts of the introduction**: `TUT` in `ui/tutorial.js`.

## Styles

The CSS files keep the order in which the styles grew. `13-glass-theme.css` and
`18-glass-unified.css` restyle earlier rules, so a property can be set in a base
file and overridden later. When a change does not show, look for the selector in
a later file first.

## Tests

- `npm test` builds the game with `tests/hooks/simulate.js` in place of the
  `/*TESTHOOK*/` marker and runs it in Node against stubs for DOM and WebGL. It
  plays every mode and all 21 journey stages with three simple players and fails
  when a game cannot finish or a stage is out of reach.
- `npm test -- --quick` only loads the game and plays one island.
- `python3 tests/smoke.py` clicks through the main path in headless Chromium.

Neither test looks at the picture. Visual changes need a look in a browser.

## Stored data

Everything is kept in `localStorage`: `diorama-stats` (progress, discoveries,
journey, gallery), `diorama-settings` and `diorama-resume` (running island).
`diorama-best` is a legacy high score that is still read once.
