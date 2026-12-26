# Architecture

insularium is a single-page browser game without a framework. three.js r147 and
the fonts are vendored in `vendor/` and `fonts/`, so the published game makes no
requests to other hosts.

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
- `npm run lint` runs ESLint on the built `game.js` and reports names that are
  used but not defined, or defined but never used. That is the check an import
  system would otherwise give.

Real ES modules were considered and not adopted: many files read and write the
same game state, and load-time code relies on the manifest order. Converting
would mean restructuring that state first.

The build writes `index.html`, `game.js`, `sw.js` and `version.json` into the
repository root, because GitHub Pages serves the root. `sw.js` is generated from
`src/sw.js` with the build id and the list of files to keep for offline use.
`--single <file>` produces one self-contained HTML file instead; that variant
loads three.js and the fonts from a CDN and registers no service worker.

## Layout of `src/`

| Path          | Content                                                                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`  | Markup of all screens and dialogs; `<!--STYLES-->` and `<!--GAME-->` are filled by the build                                                    |
| `css/`        | Styles, numbered in cascade order                                                                                                               |
| `js/core/`    | Renderer and camera setup, helpers, events, viewport (where the island sits on screen), frame loop, start, resume and update check              |
| `js/scene/`   | Materials, instancing pools, props, buildings, light, seasons shader, atmosphere, thumbnails, quality levels                                    |
| `js/tiles/`   | How each tile looks: base, variants, rare, special and desert tiles, and `buildTile`                                                            |
| `js/data/`    | Plain data: landscapes and modes, reactions (discoveries), journey islands and stages, milestones                                               |
| `js/game/`    | Rules and state: bag, quests, discoveries, board, seasons, scoring, frontier, game flow, the rule of the running island, storm mode, encounters |
| `js/journey/` | Campaign logic, the journey map, milestones and the rows of the result card                                                                     |
| `js/ui/`      | HUD and result card, menu, dialogs, tutorial, tips, input, photo mode, sharing, backup                                                          |
| `js/audio/`   | Generated music and sounds                                                                                                                      |
| `js/dev/`     | Debug panel                                                                                                                                     |

## How a move runs

1. `ui/input.js` maps a tap to a cell and calls `place(q, r)` in `game/flow.js`.
2. `placeTile` adds the tile (`game/board.js`), scores it (`game/scoring.js`),
   lets neighbours transform (`game/discoveries.js`) and checks quests (`game/quests.js`).
3. `place` emits `placed` with the state before the move. The tutorial
   (`ui/tutorial.js`) and the campaign (`journey/campaign.js`) listen to it.
4. `hud()` in `ui/hud.js` redraws the displays; `finish()` ends the island.

Events are the way to react to the game from outside the flow (`core/events.js`):
`on('newGame', fn)`, `on('placed', fn)` and `on('finished', fn)`.

`gameRule()` in `game/rule.js` returns the special rule of the running island
(fixed season, night, a favoured landscape). Journey stages and the daily island
both go through it; seasons, the bag and the time of day read it from there.

## Common changes

- **New discovery**: add an entry to `REACTIONS` or `RARES` in `data/reactions.js`. A simple
  one points to a variant index in `VARIANTS` (`tiles/variants.js`); a rare or
  special one has a `key` and a builder registered with `rare(type, key, builder)`
  in `tiles/rare.js` or `tiles/special.js`.
- **New stage goal or island**: `DEST` and `STAGES` in `data/journey.js`;
  goal kinds live in `GOALS` in `journey/campaign.js` (text, progress, help).
- **New milestone**: one entry in `MILESTONES` in `data/milestones.js`.
- **Daily rules**: `DAILY_SKIES` and `DAILY_MORE` in `game/rule.js`.
- **New mode**: an entry in `MODES` (`data/types-modes.js`), an icon in
  `ui/modes.js`, and its rule as an `on('placed', …)` listener like `game/storm.js`.
- **New landscape**: `TYPES` in `data/types-modes.js`, a cap colour, variants and
  builders as in `tiles/desert.js`, and its scoring in `game/scoring.js`.
- **Texts of the introduction**: `TUT` in `ui/tutorial.js`.
- **New quest kind**: the base kinds live in `genQuest`, `questHit` and `showQuest` in `game/quests.js`. Kinds that unlock
  with the journey are entries in `QUEST_EXTRA` (island that unlocks it, text, badge); they stay out of the daily island so
  everyone gets the same quests there. Measure stages with quest goals afterwards.
- **New encounter**: an entry in `ENCOUNTERS` in `game/encounter.js`, keyed by landscape. The file also holds
  when the figure appears, how it is built and what a tap gives; `ui/input.js` asks `meetTap` before it places a tile.

The river (`tiles/river.js`) is the one tile whose shape depends on its
neighbours: `construct` in `game/board.js` passes the sides that touch a river
or water, and `placeTile` rebuilds a river when such a neighbour arrives.

## Frame loop and performance

`frame()` in `core/loop.js` decides first whether this frame will be drawn:
every frame while something moves by hand, 30 per second after six idle seconds
or with the 30 fps setting, every second frame without focus. A frame that is
not drawn does no work; its time is added to the next one. Camera follow, cloud
drift and auto-rotation are scaled by elapsed time, so they run at the same
speed at 30, 60 and 120 frames per second.

Rules for code that runs every frame:

- No layout reads. The canvas size is cached in `viewW`/`viewH` by `resize()`;
  `clientWidth` and friends force a style recalculation after every style write.
- No DOM writes unless a value changed, and no string building before that check.
- No allocations in steady state: reuse vectors, cache objects such as `gameRule()`.
- Checks that change slowly (label occlusion) are spread over several frames.
- Many equal things are one draw call: tiles through instancing pools, the
  outlines of free cells through one merged line geometry (`drawOutlines`).
- While the journey map is open the island behind it is drawn every third frame.

`npm run` has no profiler; the debug panel (Shift + D) shows frame times, draw
calls and triangles on the device.

## End of an island

`finish()` in `game/flow.js` fades running toasts and emits `finished`.
`renderEnd` in `ui/hud.js` then stages the result in three beats: the tray
disappears so the island stands alone, the result card rises with medal and
score, and `renderActs` in `journey/journal.js` reveals one row each for the
journey stage, the discoveries and the milestones. Each row carries its start
time as the CSS variable `--d`; a tap on the card adds `.skip` and shows
everything at once.

`celebrate` drops toasts once the island is over, so nothing covers the card.
Whatever a toast would have said at that moment belongs in a row: `campNews`
(what a stage unlocked) and `gameMiles` (milestone tiers reached on this island)
are collected for that purpose.

## Labels and view

- Score hints are HTML over the canvas. The frame loop hides a hint when a cloud
  (`behindCloud`) or terrain (`behindLand`, a coarse height per landscape) lies
  between camera and cell.
- `layoutView` in `core/viewport.js` shifts the camera image so the island sits
  in the free area between quests and tray on phones.
- The fog start follows the camera distance, so the island keeps its colours at
  every zoom level.

## Journey route

`openJournal()` (`journey/journal.js`) draws the journey as a winding route: one stop per destination with a flat miniature (`miniIsle`, `ui/minis.js`, same style as the loader), three stage stones, the goal of the next stage, the number of discoveries and the waypoints that unlock something (`stageGifts`). Islands not yet reached stay in mist. The balloon marks where the journey continues; the "Weiterreisen" bar is sticky. The earlier 3D strip (`renderJourney`, `tripLive`) is gone.

Achievements (`journey/milestones.js`) are shown as medals: `medalSvg(id, tier)` draws one hexagon per milestone and tier with its own sign; tier 0 is the locked look.

## Motion

- Wind and flowing water run in shaders (`scene/sway.js`, `addFlow` in `scene/materials.js`) and cost almost nothing.
- Animals and people are instanced parts wrapped in `moving({ kind }, build)` (`scene/movers.js`). The frame loop shifts each group by a small offset; add a pattern to `MOVES` for a new kind.
- "Reduce motion" and the lowest quality level switch both off.
- On the highest quality level a fish leaps from a water tile every few seconds (`game/fish.js`): one reused mesh, an arc and two ripple rings.

## Styles

Font sizes are written as `calc(Npx * var(--ts))`, so the "large text" setting
can scale all of them. Keep that form for new rules.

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
- `python3 tests/play.py` starts a stage or mode in headless Chromium, plays a
  number of moves and saves screenshots to `tests/.shots/`. Without `--fresh` it
  loads `tests/fixtures/stats-full.json`, a save with the journey completed.
- `INSULARIUM_HOOK=tests/hooks/depth.js npm test` compares a player that looks one
  move ahead with one that takes the best cell, as a measure of decision depth.

The simulation and the smoke test do not look at the picture. Visual changes
need a look at the screenshots or in a browser.

`.claude/skills/` holds agent skills with the working rules for this repository:
workflow, playtesting, balancing and presentation.

## Stored data

Everything is kept in `localStorage`: `diorama-stats` (progress, discoveries,
journey), `diorama-settings` and `diorama-resume`. The latter holds the running island; it
is written when the page goes to the background and before an update, and read
once at the next start.
`diorama-best` is a legacy high score that is still read once.

The keys keep the prefix `diorama-` from the game's former name, so existing
saves stay readable. Backup files written under either name are accepted.

## Overviews and the crossing

- `ui/overviews.js`: tapping the score hex opens `#scoreBox` (where the points of this island come from, medals, best move), tapping the tile dial opens `#bagBox` (next tiles, what is left in the bag, day and season). The sources are counted in `pts` (`game/state.js`), saved with the running island and restored on undo.
- `openQuests()` (`game/quests.js`) shows quest kinds as cards with miniatures from `thumb()`; `thumb` knows the extra kinds `join`, `four` and `big`.
- `voyage(type, i)` (`journey/campaign.js`) is the short screen between journey map and island: it fades in, starts the stage behind it and leaves after 2.6 s or on tap. Tests and hooks call `startStage` directly and skip it.

## Transformations, seams and large areas

- **Staging.** A transformation calls `turnFx` (glow ring and sparks in `#labels`, `ui/feedback.js`), `sfxTurn` and a gold `popup` with the name. A tile that already arrives transformed gets the same.
- **Hint.** `turnsAt(q, r, item)` (`game/discoveries.js`) puts the next tile on a frontier cell for a moment and reports 0 (nothing), 1 (known transformation) or 2 (new discovery). Only 2 is shown: the label glows gold and carries ✦.
- **Gifts.** Reactions with `gift: true` (`data/reactions.js`) give one tile once per island (`gifted`, saved and undone with the move); in modes without bonus tiles they give 20 points instead.
- **Seams.** `seams(t, cx, cz)` (`tiles/seams.js`) decorates the edge towards each older neighbour of another type (reeds, stones, forest edge, fences, scree). The later tile owns the edge, so a rebuild looks the same as live play.
- **Large areas.** From `BIG_AT` tiles of one type a tile gets `big` and `grand()` adds a landmark (tall pines, old tree, scarecrow, bell tower). Older tiles of the group are rebuilt when the group crosses the threshold; `big` is saved with the island.

## Detail levels, Ultra and ambience

- **Shape detail.** `LOD_GEO` (`scene/quality.js`) holds three versions of the most frequent shapes (tree crowns and bushes, conifers, rocks). `setLod` swaps the geometry of the instanced pools: coarse on Minimal and Niedrig (about a third fewer triangles on a full island), rounder on Ultra. Tiles are not rebuilt for this.
- **Ultra.** A tier that is only chosen by hand; Auto never goes above Hoch. It adds `lush()` (`tiles/seams.js`: more grass, flowers, stones, lilies per tile; switching rebuilds the island once) and depth of field.
- **Depth of field.** `drawScene()` (`scene/dof.js`) renders into a multisampled target with a depth texture and blurs by distance to the focus plane (the point the camera orbits). The target is marked so that three writes sRGB into plain RGBA8: translucent things then blend exactly as on screen. Frontier cells write depth while it is on. Photo mode renders directly.
- **Ambience.** `stepAmbience` (`audio/sound.js`) runs about three times a second: looping filtered noise per landscape, mixed by which tiles lie around the camera target and faded in with zoom; single bird calls by day over forest and meadow, crickets at night. It follows the "Geräusche" switch.

## Guidance rules

- The arrival tutorial has four one-sentence steps; `tutAllow` (`ui/tutorial.js`) narrows the frontier so each step shows what it announces.
- Tips (`tipOnce`): at most two per island, five moves apart, nine seconds on screen, one or two sentences.
- Simple discoveries are announced only at the tile ("✦ Neu · Name"); the card at the top is kept for rare and special ones, quests and stage goals.
- Once a stage goal is reached the chip shows the best score of that stage (`stats.campBest`) as the next thing to aim for.

## Chains and reacting life

- **Chain discoveries.** Four rare reactions carry `chain: true` and look at `info.find` (the discoveries next door) instead of neighbour types: Holzfällerlager (next to Sägewerk), Mühlenacker (next to Wassermühle), Bienenwiese (next to Obstwiese), Hafen (next to Leuchtturm). They sit last in `RARES`, so every older rare wins when both fit. Builders are in `tiles/chains.js`.
- **Cascade.** `placeTile` checks the neighbours of the new tile and then the neighbours of every tile that changed (at most 18 checks), so a chain runs through in one move; the new tile itself may follow. Three or more changes show "Kette ×n". Undo restores all of them through `lastMove.transforms`.
- **Reacting life.** `seams()` lets a sheep wander onto a meadow next to a Schafweide; `grand()` puts circling birds (`MOVES.circle`) over some large forests.

- **Ultra keeps its frame rate.** `watchUltra` lowers only the pixel ratio (2.5 → 2 → 1.5) when the median frame time misses the target; the blur uses 14 samples where the image is out of focus and 5 where it is sharp.
- **Ambience follows the view.** Tiles on the camera side of the orbit point weigh more than those behind it, so turning the island changes the mix. Water is single waves and drops, not a noise bed; wind layers swell in gusts.
- **End of an island.** A few warm lights rise over the island (`.glim`) instead of confetti.

## Fusing the single parts of a tile

`fuse()` (`tiles/build.js`) runs at the end of every tile build on the island: all static meshes of the tile that share material and shadow flags are merged into one mesh. Moving parts (windmill blades, boats, lights) and mirrored meshes stay separate. On three fixed islands of 36 to 41 tiles this took the draw calls from 285/251/269 to 228/177/184. `window.__bench(seed, moves, fuse)` in the test hooks repeats the comparison.

Note: `construct()` hands the island tile to the builder as `src`. Seams, landmarks of large areas and the Ultra detail depend on it.

## Winter

`isWinter()` (`game/winter.js`) is true while the shown season is winter. Then the water is ice: no fish jumps, swimming movers and boats rest, the water layer of the ambience is silent. `stepWinter` keeps snowmen on about every fourth meadow and village tile (at least one) and removes them when the season changes or the tile goes.

## Mood of each island

`scene/mood.js` gives every island of the journey its own mood without touching the rules. `MOODS[type]` holds factors for sky and sun colour, hemisphere light, haze, the motes in the air, clouds (speed, height, number), birds (number, size, height, orbit, wing beat, colour) and the soil layer of the plinth. `moodKey()` returns the island being played (`null` for free islands, the daily island and the intro), `stepMood(dt)` eases `moodNow` towards it once per frame, and `applyDay`, `updateAtmosphere` and the frame loop read `moodNow`. Seasons still win over the mood for snow, leaves and petals. Keep the factors small: an island should feel different, not look like another game.

Read once when a tile is built: `UNDER[type]` (rock below the tile) and the surroundings of the anchorage in `tiles/home.js` (`kind`). The anchorage stays a `dorf` tile with tent, fire and balloon on every island, so scoring is unchanged.

Music: `THEMES[type]` in `audio/sound.js` varies the one theme per island (chord order, transposition, pluck scale, density, bar length, filter; `steady`, `run`, `open`, `drone`, `bell`). `playBar` reads `theme()` at every bar and the theme restarts at its first chord when the island changes. `sfxVoyage(type)` plays four notes of the next theme on the crossing screen; `sfxPlace` adds a soft root note when the tile matches the island.

## The balloon and the end of the journey

The anchorage (`tiles/home.js`) shows the progress of the journey: one pennant per fully travelled island hangs on the balloon's rope (`PENNANT`, `isleDone`), built as one mesh with vertex colours. On night stages a lantern hangs on the basket, on winter stages snow lies on the envelope, and the desert camp has a sun sail. The balloon group is excluded from fusing so it keeps bobbing.

When the last stage is done, the result card offers "Die Reise vollenden", which opens `openFinale()` (`journey/finale.js`): the seven islands rise one after another into an arc around the balloon, each with the root note of its theme (`sfxFinale`), then the wordmark appears. It can be watched again from the end of the journey route.

## Weather

`scene/weather.js` runs short weather episodes that never touch rules or points: rain (followed by a rainbow by day), snowfall and sun rays. `stepWeather(dt)` schedules them (`pickWeather` chooses by island, season and time of day), eases one strength per kind in `wx`, and sets `wxSky` and `wxSun`, which `applyDay` and `updateAtmosphere` multiply into light, sky and the cloud sea. Rain is one `LineSegments` and snow one `Points` object; both animate entirely in the vertex shader from per-drop seeds, so they cost one draw call each and no CPU per drop. Sun rays are five soft additive quads that turn towards the camera around the sun direction; the rainbow is a ring segment that always stands behind the island as seen from the camera. Weather is off with reduced motion, on the lowest quality tier, in the intro, and when `settings.weather` is false ("Wetter" in the settings). The rain sound is made of single short drops, not a noise bed.

## Life around the island

- **Weather reactions** (`scene/movers.js`, `tiles/build.js`): each village walker has an umbrella built as a second mover that rests 30 units below the island and is lifted while it rains; sheep slow down in rain and snow; chimney smoke grows while it snows.
- **Night** (`scene/atmosphere.js`, `scene/glitter.js`): glow points come on one after another at dusk through the draw range; walkers carry a glow point that follows them; `stepGlitter` scatters twinkling points on water tiles and only redistributes them when the water tiles change.
- **Visitors** (`scene/visitors.js`): a distant balloon, a flock of birds or sky lanterns at night pass every few minutes. Their path is laid out in screen space (`viewPoint`) so it stays inside the picture at the usual camera angle. The meshes are built on first use.
- **Feasts** (`game/feast.js`): bunting stands for 30 seconds when a village becomes large and at the anchorage when a stage goal is met.
- **Calm modes** (`ui/calm.js`): `calm` is `'watch'` (no controls, slow day cycle, weather keeps coming) or `'lapse'` (the island is rebuilt tile by tile through the normal drop animation with a delay per tile; `glow.cap`, smoke and snowmen follow). Both hide the controls through the `calm` class on `body` and end with Escape or the chip at the bottom.

## Stormy island

`game/storm.js` owns the mode. `stormVictim()` names the tile the wind would take; `markStorm()` (called from `hud()`) puts a pulsing
hexagon on it and the dial shows a storm cloud where the next storm falls. `gale` (0–1, declared in `scene/mood.js`) rises as the storm
approaches: it greys and darkens sky, cloud sea and clouds in `scene/daylight.js` and `scene/atmosphere.js`, and drives `windAmp`, the
sway amplitude in `scene/sway.js`. Rain sets in two moves before the storm when weather is enabled. The storm strikes 700 ms after the
move that triggers it, once that move has settled; the tile is removed from the board at once and its meshes fly off as a `tear`
animation (`stepTear`), after which the island is rebuilt.

## Quests and the remaining tiles

`genQuest()` only returns quests that `questFits()` accepts. `comingTiles(type)` in `game/bag.js` counts the tiles of a landscape still to
come: those already drawn, the rest of the open bag, every full bag after it and the average share of the last partial one.
