# Diorama

A calm hex tile-laying game in real-time 3D. You place landscape tiles (forest, field, water, meadow, village, mountain) on a floating island, score points for matching neighbours and earn bonus tiles for large areas. The day passes with the tile stack, from morning to night.

Status: early playable prototype. The in-game text is German.

## Run

No build step. Serve the folder with any static web server and open `index.html`:

```sh
python3 -m http.server 8000
```

three.js r147 and the fonts load from a CDN, so an internet connection is needed.

## Play

- Tap or click a marked cell to place the current tile. Drag rotates the island, scroll or pinch zooms.
- Each free cell shows the points the current tile would score there. A star marks cells that fulfil a quest or close a gap and grant bonus tiles.
- Two quests are always active (for example "forest area of 5" or "a move worth 30 points"). A fulfilled quest gives 30 points and 2 tiles; a tile with six neighbours gives 10 points and 1 tile.
- "Insel des Tages" in the menu is a daily island: everyone draws the same tiles and quests for the date. Records, medals and the daily streak are kept in the browser's local storage.
- "Tauschen" swaps the current tile with the second one in hand. "Zurück" takes back the last tile.
- Keyboard: arrow keys select a cell, Enter places.
- The intro shows an island building itself until you start. Settings (menu) cover sound, score labels on cells, auto-rotation, the tilt-shift blur and graphics quality.

| Tile | Score |
|---|---|
| Wald (forest) | +10 per adjacent forest |
| Wasser (water) | +10 per adjacent water |
| Feld (field) | +10 per adjacent field, +5 per adjacent village |
| Berg (mountain) | +15 per adjacent mountain |
| Wiese (meadow) | +5 per neighbour of any kind |
| Dorf (village) | +5 per distinct landscape type next to it |

## Modes

| Mode | Idea |
|---|---|
| Freie Insel | Random tiles, 26 to start, quests refill the stack |
| Insel des Tages | Same tiles and quests for everyone on a given date |
| Kurze Insel | 12 tiles, one quest, a game in about two minutes |
| Enge Insel | Fill a fixed hexagon of 37 cells; no bonus tiles, quests and closed gaps give points instead |
| Zen | No score and no end; pick every tile and the time of day yourself (up to 90 tiles) |

Each scoring mode has its own best score and medal thresholds.

## Structure

- `index.html`: page shell, HUD and styles
- `game.js`: scene, procedural tile models, rules, input and render loop

All models and textures are generated in code. Music and sound effects are synthesised with the Web Audio API; there are no audio files. Small parts are drawn as instanced meshes that grow with the island. Touch and small devices get lighter geometry and fewer details, and the renderer lowers its resolution if frames get slow.

## Known gaps

- Not yet tested on real phones and tablets.
- Decision depth is limited; tiles with edges to rotate or map quests are candidates.
- The scene renders continuously, also when idle.
