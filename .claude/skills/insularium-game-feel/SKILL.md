---
name: insularium-game-feel
description: Presentation rules for insularium. Use when adding or changing feedback, hints, celebrations, dialogs, HUD elements, end-of-island screens or anything animated.
---

# Calm, clear, one thing at a time

insularium is a quiet game. Feedback should feel like a small reward, never like a slot machine, and the player must always know what to do next.

## Rules

1. **One message at a time.** Never stack toasts, dialogs and confetti. If two things happen together, queue them or merge them into one place.
2. **Nothing covers the result.** After the last tile the island gets a short beat alone, then the result card rises, then its rows appear one after another: stage, discoveries, milestones. Toasts are dropped once the island is over (`celebrate` checks `over`); their content belongs in the card (`renderActs` in `journey/journal.js`).
3. **Never block the primary action.** Buttons appear early; a tap on the card skips every remaining animation (`.done.skip`).
4. **Details on demand.** Summaries are rows; the full discovery card or the journey map opens when the row is tapped.
5. **Hints are rationed.** `tipOnce(id, text)` shows each tip once and keeps at least three moves between tips. No tip may repeat what the tray already says. Milestones are announced at the end of an island, not mid-game.
6. **Explain in the place where it matters.** A goal explains itself in its own chip and in its row, not in a separate tutorial screen.
7. **Labels belong to what is visible.** Score hints hide behind clouds and terrain (`behindCloud`, `behindLand`).
8. **Motion has meaning.** Things that move are alive (water, wind, animals) or respond to the player. Respect `RM` and the quality tiers; idle rendering drops to 30 fps.
9. **Sound follows the picture.** One soft tone per step, rising; no sound without a visible cause.

## Layout

- The HUD sits below the status bar with extra room (`safe-area-inset-top * 1.45`): iOS draws a fade under the status bar that reaches further than the safe area.
- On phones the island is centred in the free area between quests and tray (`layoutView`).
- Fog starts behind the island at every zoom level, or the island turns sky-blue when zoomed out.
- Phone landscape: compact rows, no secondary text, primary button visible without scrolling.
- Dialog actions are compact buttons at the right of a labelled row; one primary button per screen.

## Wording

German, short, concrete, no exclamation marks. Name the thing and the number: "Wald-Gebiet mit 7 · erreicht: 13". A failed goal says what was missing and what to do next.

## Check

Use the `insularium-playtest` skill at all three viewports, once with a fresh save and once with a full one.
