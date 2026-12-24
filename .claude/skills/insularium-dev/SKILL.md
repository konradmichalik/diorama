---
name: insularium-dev
description: How to change insularium's code safely. Use before editing anything under src/, tools/ or tests/, before a build, and before a commit.
---

# Working on insularium

insularium is one IIFE assembled from many files. There is no bundler and there are no modules: every file in `src/manifest.json` shares one scope, in the listed order.

## Layout

- `src/js/<dir>/<file>.js`: core, scene, tiles, data, game, journey, ui, audio, dev. A new file must be added to `src/manifest.json` at the right position.
- `src/css/NN-*.css`: concatenated in number order. Later files override earlier ones; put new rules in the file that owns the component, or in `25-additions.css`.
- `src/index.html`: template with `<!--STYLES-->` and `<!--GAME-->`.
- `index.html`, `game.js`, `sw.js`, `version.json` in the repo root are build output for GitHub Pages. Never edit them by hand; commit them together with the source change.

## Rules that have bitten before

- **Load order.** Function declarations are hoisted across files; `const`/`let` and load-time statements are not. A top-level `const X = OTHER.map(...)` fails if `OTHER` lives in a later file. Wrap it in a function and call it lazily.
- **Shadowing.** Short globals exist (`W` world, `T` time, `R` hex radius, `M` materials, `$` getElementById). A local with the same name silently hides the global: a local matrix `W` once stopped all windmills, because `W.main` was read from the matrix. Check `eslint game.js` and pick longer local names.
- **Static groups.** Many meshes and groups set `matrixAutoUpdate = false`. Anything that should move must be a child whose own matrix still updates, and must be registered in `animated` (see `core/loop.js`).
- **Version marker.** `/*VERSION*/ 'dev'` is stamped by the build. Prettier may reflow it; the build throws if the marker is gone.
- **Events.** `on(name, fn)` / `emit(name, detail)` with `newGame`, `placed`, `finished`. Prefer a handler over editing `flow.js`.
- **Text.** In-game text and code comments are German; README, docs, commit messages and skills are English. Every font size is `calc(Npx * var(--ts))`.
- **Frame loop.** Code in `frame()` runs up to 120 times a second. No layout reads (`clientWidth`, `getBoundingClientRect`; use `viewW`/`viewH`), no DOM writes unless a value changed, no allocations in steady state, and motion scaled by `dt` instead of per frame. See "Frame loop and performance" in `docs/ARCHITECTURE.md`.
- **Comments.** A `//` comment must end its line. Code after it on the same line is dead: floating particles once lost their position update that way.
- **Reduced motion.** `RM` is true when the system asks for less motion: no animation classes, final state immediately.

## Before every commit

```bash
npx prettier --write "src/**/*.{js,css}" tests tools
node tools/build.mjs            # Pages build, prints the build id
npx eslint game.js
node tests/simulate.mjs --quick # loads the game without a browser
python3 tests/smoke.py          # also: 852 393 and 1024 768
```

Run the full `node tests/simulate.mjs` (about five minutes) when rules, goals, tiles or scoring changed; see the `insularium-balance` skill. Look at the result in a browser when anything visible changed; see `insularium-playtest`.

`tests/simulate.mjs` runs the game against a minimal DOM stub. New DOM calls in game code (`closest`, `querySelectorAll`, `children`, style getters) may need the stub extended; a `TypeError` in the quick run usually means exactly that.

## Commits

Small English messages: subject line plus bullets for the reasons. Commit locally when a change is complete and checked. Push only when the owner asks for it.
