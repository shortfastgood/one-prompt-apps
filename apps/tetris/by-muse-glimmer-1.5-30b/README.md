# Tetris — Glimmer

A self-contained browser Tetris game generated from the [generation prompt](../../../docs/products/tetris/generation-prompt.md).
Original implementation and tests; existing implementations were used only as a
layout reference.

![Tetris preview](screenshot.png)

## Play

From this directory, with Node.js 20 or newer:

```sh
npm start
```

Open **http://127.0.0.1:8000**. There is no build step, dependency installation,
or network asset required to play. Any static HTTP server can also serve this
directory; use HTTP rather than opening `index.html` directly, because the app
uses JavaScript modules. `PORT=8080 npm start` uses a different local port.

## Controls

| Action | Keyboard |
| --- | --- |
| Move | ← / → (or A / D) |
| Rotate clockwise | ↑ / X |
| Rotate counterclockwise | Z |
| Soft drop | ↓ (hold to repeat) |
| Hard drop | Space |
| Hold / swap piece | C / Shift |
| Pause / resume | P / Escape |
| Start / play again | Enter |

Pause and restart also have on-screen buttons. Touch devices get movement,
rotation, hold, and drop buttons. Leaving the browser window or changing tabs
pauses play.

## Rules

- 10 columns × 20 rows, seven tetrominoes, seven-bag randomization, three-piece
  preview, and a landing ghost.
- Clockwise and counterclockwise rotation with SRS-style wall kicks. The O
  piece does not rotate.
- Hold once per active piece; locking a piece makes hold available again.
- Clear 1 / 2 / 3 / 4 lines for 100 / 300 / 500 / 800 points, multiplied by
  the level before the clear. Soft drop earns 1 point per cell; hard drop
  earns 2.
- Every 10 cleared lines increases the level. Gravity starts at 850 ms per
  row, decreases by 20% per level, and bottoms out at 65 ms per row.
- Pieces have 500 ms of grounded lock time. Grounded moves and rotations
  reset that timer up to 15 times per piece. Hard drop locks immediately.
- The game ends when a new piece overlaps the stack or a piece locks partly
  above the visible board. Restart begins a new round.

## Verification

Run the dependency-free engine suite:

```sh
npm test
```

The 25 tests cover piece geometry and rotation, bags, movement, kicks, both
drops, gravity and lock delay, all line clears, scoring and levels, hold,
pause, top-out, restart, and a seeded random-play invariant.

The browser suite needs `playwright-cli` on `PATH` (it drives a real Chromium
and starts its own static server):

```sh
npm run test:browser
```

The 8 browser tests cover startup, keyboard movement, hard drop scoring,
hold, pause/resume, restart, narrow-viewport layout, and console errors.

## Code map

- `src/pieces.js` — tetromino shapes, colors, rotation, bag shuffling, and a
  seeded RNG for tests.
- `src/engine.js` — game rules and timing, independent of the browser.
- `src/render.js` — canvas rendering with device-pixel-ratio scaling.
- `src/input.js` — keyboard handling with controlled horizontal key repeat.
- `src/main.js` — game loop, HUD updates, overlays, and touch controls.
- `index.html` / `styles.css` — responsive interface.
- `serve.mjs` — local static server using Node.js built-ins.

Runtime dependencies: none. The game uses system fonts and local files only.
