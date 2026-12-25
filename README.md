<div align="center">

# insularium

**[Play in the browser](https://konradmichalik.github.io/insularium/)**

![A floating island of hex tiles with forest, village, field, mountain and water](docs/images/screenshot.jpg)

</div>

Tile-laying games such as Dorfromantik need a download and a long session.
insularium runs in a browser tab on a laptop, tablet or phone, and a game takes a
few minutes. Every model, texture and sound is generated in code, so there are
no assets to load. The in-game text is German.

## ✨ Features

- **Journey**: seven islands with three stages each, set in different seasons or at night; every stage has its own goal.
- **Discoveries**: landscapes react to their neighbours and turn into 50 variants, some rare, some bound to a season or the night.
- **Quests**: several are active at once; a fulfilled quest scores and refills the tile stack.
- **Free play**: a free island, a zen mode without score, a daily island with the same tiles for everyone and a different rule each day, and a stormy island where exposed tiles are blown away.
- **Unlockable landscapes**: the desert and a river that visibly joins neighbouring rivers and water.
- **Quests**: three run at a time; five kinds from the start, three more unlock as islands of the journey are completed.
- **Encounters**: once per island a small figure appears on a matching tile; tapping it gives a small bonus and fills a collection of eight characters.
- **Milestones**: eleven long-term goals with three tiers, counted across all islands.
- **Offline and backup**: three.js and the fonts ship with the game; progress can be saved to a file and restored.
- **Living miniature**: real-time 3D you can rotate and zoom, with gusts of wind, flowing rivers, grazing sheep, ducks, leaping fish, strolling villagers, seasons and a day that passes with the stack.
- **Generated audio**: ambient music and a placement sound per landscape, synthesised with the Web Audio API.
- **Device-aware**: lighter geometry on touch devices, and the resolution drops when frames get slow.

## 🔥 Installation

### Requirements

- A browser with WebGL
- Internet access for the first visit; after that a service worker keeps the game available offline

### Online

Nothing to install: open <https://konradmichalik.github.io/insularium/>.

## 🚀 Quick start

Serve the folder with any static web server. `index.html` and `game.js` are committed build results, so playing needs no build step.

```sh
git clone https://github.com/konradmichalik/insularium.git
cd insularium
python3 -m http.server 8000
```

<http://localhost:8000> shows the intro, where an island builds itself until you start.

## ⚡ Usage

Tap or click a marked cell to place the current tile. Drag rotates the island,
scroll or pinch zooms. Arrow keys select a cell, Enter places.

| Tile | Score |
| --- | --- |
| Wald (forest) | +10 per adjacent forest |
| Wasser (water) | +10 per adjacent water |
| Feld (field) | +10 per adjacent field, +5 per adjacent village |
| Berg (mountain) | +15 per adjacent mountain |
| Wiese (meadow) | +5 per neighbour of any kind |
| Dorf (village) | +5 per distinct landscape next to it |

A star on a cell marks a move that fulfils a quest or closes a gap.

| Tile | Score |
| --- | --- |
| Wüste (desert, unlocked on the journey) | +10 per adjacent water or village, +5 per desert, −5 per forest or field |
| Fluss (river, unlocked on the journey) | +10 per adjacent river or water, +5 per adjacent field |

| Mode | Idea |
| --- | --- |
| Die Reise | Seven islands, three stages each, with a goal per stage; unlocks discoveries and the desert |
| Freie Insel | 26 random tiles, quests bring more |
| Insel des Tages | Same tiles and quests for everyone on a given date, with a daily rule such as night, a season or more of one landscape |
| Stürmische Insel | Every six tiles a storm removes the most exposed tile; mountains and forests give shelter, and a storm that finds nothing scores a bonus |
| Zen | No score and no end; pick every tile and the time of day |

Progress and settings are kept in the browser's local storage. A running island is saved when the app goes to the background and continues at the next start. The settings offer a backup file and a larger text size.

## 🧑‍💻 Development

The sources live in `src/`; `index.html`, `game.js` and `version.json` in the
repository root are generated and must not be edited by hand.

```sh
npm install
npm run build     # src/ -> index.html, game.js, version.json
npm run lint      # unknown and unused names in the built game
npm test          # headless simulation of all modes and journey stages
npm run format    # prettier
python3 tests/smoke.py   # optional: click-through in headless Chromium (needs Playwright for Python)
python3 tests/play.py --stage wald 0 --auto 99   # optional: play a stage and save screenshots to tests/.shots/
```

Agent skills for working on the game (workflow, playtesting, balancing, presentation rules) live in `.claude/skills/`.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) describes the layout of `src/` and how the parts work together.
