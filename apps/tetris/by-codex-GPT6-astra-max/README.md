# Tetris — Astra Arcade

A self-contained browser Tetris game built from the [generation prompt](../../../docs/products/tetris/generation-prompt.md). Original implementation and tests; no reference implementation code was used.

![Tetris preview](screenshot.png)

## Play

From this directory, with Node.js 20 or newer:

```sh
npm start
```

Open **http://127.0.0.1:8000**. There is no build step, dependency installation, account, or network asset required to play. Any static HTTP server can also serve this directory. Use HTTP rather than opening `index.html` directly, because the app uses JavaScript modules.

To use a different local port:

```sh
PORT=8080 npm start
```

## Controls

| Action | Keyboard |
| --- | --- |
| Move | ← / → |
| Rotate clockwise | ↑ / X |
| Rotate counterclockwise | Z |
| Soft drop | ↓ (hold to repeat) |
| Hard drop | Space |
| Hold / swap piece | C / Shift |
| Pause / resume | P / Escape |
| Start / play again | Enter |

Pause and restart also have on-screen buttons. Phones and touch devices have movement, rotation, hold, and drop controls. Leaving the browser window or changing tabs pauses play; resume when ready. Buttons support keyboard navigation and visible focus.

## Rules

- 10 columns × 20 visible rows, seven tetrominoes, seven-bag randomization, three-piece preview, and a landing ghost.
- Clockwise and counterclockwise rotation with SRS wall/floor kicks. The O piece does not rotate.
- Hold once per active piece; locking a piece makes hold available again. A swapped piece returns to its spawn position and orientation.
- Clear 1 / 2 / 3 / 4 lines for 100 / 300 / 500 / 800 points, multiplied by the level before the clear. Soft drop earns 1 point per cell; hard drop earns 2.
- Every 10 cleared lines increases the level. Gravity starts at 850 ms per row, decreases by 20% per level, and stops accelerating at 65 ms per row.
- Pieces have 500 ms of grounded lock time. Successful grounded moves or rotations can reset that timer up to 15 times. Hard drop locks immediately.
- The game ends when a new piece overlaps the stack or a piece locks partly above the visible board. Restart begins a new round.

This MVP uses line-clear and drop scoring. T-spin, combo, and back-to-back bonuses are outside its scope. The visual playfield is a canvas; labels and keyboard controls do not provide a full nonvisual gameplay alternative.

## Verification

Run the dependency-free engine suite:

```sh
npm test
```

The 22 tests cover bag distribution, geometry, collisions, rotations and kicks, gravity, both drops, all line clears, board collapse, scoring and levels, hold, bounded lock delay, pause, top-out, restart, and seeded gameplay invariants.

Run the Chromium interaction suite using the repository's existing Playwright development dependency:

```sh
npm run test:browser
```

The six browser tests cover startup, rendered movement/rotation, key repeat, hold, drops, pause/resume, lost focus, game over, restart, touch input, and layouts at 1440, 844, 390, and 320 CSS pixels wide. They assert that no browser errors occur. The suite starts and stops its own local HTTP server, refreshes `screenshot.png`, and writes additional visual captures to the operating system's temporary directory.

If Playwright is not installed, run `npm install` and `npx playwright install chromium` from the repository root. It is needed only for browser tests.

## Code map

- `src/pieces.js` — tetromino geometry, rotation offsets, colors, and bag shuffling.
- `src/engine.js` — game rules and timing, independent of the browser.
- `src/render.js` — canvas rendering with device-pixel-ratio scaling.
- `src/input.js` — keyboard and pointer input, with controlled repeat timing.
- `src/main.js` — game loop, interface state, and focus handling.
- `index.html` / `styles.css` — responsive interface.
- `serve.mjs` — local static server using Node.js built-ins.

Runtime dependencies: none. The game uses system fonts and local files only.
