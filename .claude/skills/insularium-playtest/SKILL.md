---
name: insularium-playtest
description: Look at insularium in a real browser and judge the result. Use after any visible change (layout, animation, HUD, dialogs, 3D scene) and when a bug report comes with a screenshot.
---

# Playtesting in a headless browser

Work in small loops: change, play, look at the picture, adjust. Never report a visual change as done from reading code alone.

## Tool

```bash
python3 tests/play.py --stage wald 0 --auto 99 --shots 0.5,3,8   # finish a journey stage, three photos
python3 tests/play.py --size 852 393 --mode free --auto 10       # phone landscape, ten moves
python3 tests/play.py --fresh --js "document.getElementById('introFree').click()"  # first start
```

Photos land in `tests/.shots/` (ignored by git). Open them and look. `--fresh` starts with an empty save, so the tutorial runs; without it `tests/fixtures/stats-full.json` is loaded (journey complete, tutorial seen).

For anything the tool cannot express, copy its body into a one-off script. Hooks from `tests/hooks/browser.js`:

| Hook | Use |
|---|---|
| `__put(type, q, r, opt)` | place a specific tile, `opt` e.g. `'mill'` |
| `__auto(n)` | play n moves on the best cell |
| `__stage(type, i)`, `__mode(m)` | start a journey stage or a mode |
| `__st()` | mode, score, placed, over, discoveries |
| `__cells()`, `__tiles()`, `__names()` | board state |
| `__blades()` | windmill rotation, to prove motion |

Add a hook when you need to measure something; measuring beats guessing from a screenshot.

## Viewports to check

Phone portrait 393×852 (primary), phone landscape 852×393, tablet 1024×768. A layout change needs all three. Phone landscape has the least height: the primary button must be visible without scrolling.

## Reading the results honestly

- The test browser renders in software at a few frames per second. Screenshot times are not animation times. Check sequencing through computed styles or state, not through photo timing.
- Movement cannot be seen in a still. Prove it with two measurements a moment apart.
- Not testable here: real safe areas and the iOS status bar fade, sound, haptics, frame rate, the share sheet, home-screen behaviour. Say so in the report instead of implying it was checked.
- When a bug cannot be reproduced with our own elements, say that, state the suspected cause as a suspicion, and name what the owner should check on the device.

## Typical checks

- First start: tutorial steps, no overlapping hints.
- End of an island: one thing at a time, nothing covering the result, primary button reachable.
- Zoom fully out and in; rotate; labels must not show through terrain.
- Settings and menu at all three sizes, with large text on.
