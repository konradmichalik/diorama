---
name: insularium-balance
description: Measure and tune insularium's rules with bot players. Use when changing scoring, tiles, quests, journey goals, modes or the tile bag, and when asked whether the game is fun, fair or deep enough.
---

# Balancing with simulated players

Bots do not measure fun. They do show whether skill pays off, whether a goal is reachable, and whether a goal fulfils itself.

## Run

```bash
node tests/simulate.mjs                                   # all modes and all 21 journey stages, about five minutes
INSULARIUM_HOOK=tests/hooks/depth.js node tests/simulate.mjs  # decision depth on the free island
```

Journey lines read `camp <island> <stage> <goal> | aim x/24 … | greedy x/24 … | random x/24 …`:

- **aim** plays towards the stage goal, **greedy** takes the best immediate cell, **random** places anywhere.
- `have` is the median goal progress, `score` the median score.

## Targets

| Measure | Target |
|---|---|
| aim on the first stage of an island | 22 to 24 of 24 |
| aim on stage 2 and 3 | 16 to 22 of 24, never below 12 |
| random on any stage | clearly below aim, at most a third |
| difficulty along the journey | no island easier than the one before it by a wide margin, no early dip |
| smart vs random score on free island | at least 2.5× |
| lookahead vs greedy (`depth.js`) | 15 % or more, otherwise the best-cell marker plays the game |

## Known traps

- **Count goals fulfil themselves.** "10× Dorf" is decided by the bag, not by the player. Use area goals instead.
- **Find goals can be luck.** If random beats aim, the discovery depends on tile order. Replace it or make the trigger plannable.
- **Sticky specials.** Transformations stay once they happened, so "trigger n transformations" cannot be planned around.
- **Bots ignore mode rules** such as storm shelter. A flat median there says nothing about a rule that rewards human planning; say so.
- Stages already completed stay completed for existing players when a goal changes.

## Method

Change one thing, rerun, compare the same lines. Put the before and after numbers in the report. Keep goals readable: the goal text in `journey/campaign.js` (`GOALS`, `goalHelp`) must still explain itself after the change.
