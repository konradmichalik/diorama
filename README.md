<div align="center">

# Diorama

**[Play in the browser](https://konradmichalik.github.io/diorama/)**

![A floating island of hex tiles with forest, village, field, mountain and water](docs/images/screenshot.jpg)

</div>

Tile-laying games such as Dorfromantik need a download and a long session.
Diorama runs in a browser tab on a laptop, tablet or phone, and a game takes a
few minutes. Every model, texture and sound is generated in code, so there are
no assets to load. The in-game text is German.

## ✨ Features

- **Five modes**: free island, a daily island with the same tiles for everyone, a short 12-tile game, a fixed hexagon to fill, and a zen mode without score.
- **Quests**: two are always active; a fulfilled quest refills the tile stack.
- **Living miniature**: real-time 3D you can rotate and zoom, with wind, water and a day that passes with the stack.
- **Generated audio**: ambient music and a placement sound per landscape, synthesised with the Web Audio API.
- **Device-aware**: lighter geometry on touch devices, and the resolution drops when frames get slow.

## 🔥 Installation

### Requirements

- A browser with WebGL
- Internet access: three.js r147 and the fonts load from a CDN

### Online

Nothing to install: open <https://konradmichalik.github.io/diorama/>.

## 🚀 Quick start

Serve the folder with any static web server; there is no build step.

```sh
git clone https://github.com/konradmichalik/diorama.git
cd diorama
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

| Mode | Idea |
| --- | --- |
| Freie Insel | 26 random tiles, quests bring more |
| Insel des Tages | Same tiles and quests for everyone on a given date |
| Kurze Insel | 12 tiles, a game in about two minutes |
| Enge Insel | Fill a fixed hexagon of 37 cells; quests give points instead of tiles |
| Zen | No score and no end; pick every tile and the time of day |

Records, medals and settings are kept in the browser's local storage.
