import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLS, ROWS, SHAPES, makeBag, rotateCells, boundingBox, spawnXFor, seededRng } from '../src/pieces.js';
import { Game, dropIntervalMs, scoreForLines, LINES_PER_LEVEL, LOCK_DELAY_MS, MAX_LOCK_RESETS } from '../src/engine.js';

function newGame(seed = 42) {
  return new Game({ rng: seededRng(seed) });
}

function fillRow(game, row, except = []) {
  for (let x = 0; x < COLS; x++) {
    if (!except.includes(x)) game.board[row][x] = 'T';
  }
}

test('pieces: every tetromino has four distinct cells', () => {
  assert.deepEqual(Object.keys(SHAPES).sort(), ['I', 'J', 'L', 'O', 'S', 'T', 'Z']);
  for (const cells of Object.values(SHAPES)) {
    assert.equal(cells.length, 4);
    assert.equal(new Set(cells.map(([x, y]) => `${x},${y}`)).size, 4);
    for (const [x, y] of cells) assert.ok(x >= 0 && y >= 0);
  }
});

test('pieces: rotation preserves cells and round-trips', () => {
  for (const cells of Object.values(SHAPES)) {
    let rotated = cells;
    for (let i = 0; i < 4; i++) rotated = rotateCells(rotated, 1);
    assert.deepEqual(rotated.slice().sort(), cells.slice().sort());
    const ccw = rotateCells(rotateCells(cells, 1), -1);
    assert.deepEqual(ccw.slice().sort(), cells.slice().sort());
  }
});

test('pieces: spawn columns center each piece', () => {
  assert.equal(spawnXFor(SHAPES.I), 3);
  assert.equal(spawnXFor(SHAPES.O), 4);
  assert.equal(spawnXFor(SHAPES.T), 3);
});

test('pieces: a bag holds each type exactly once', () => {
  const bag = makeBag(seededRng(7));
  assert.equal(bag.length, 7);
  assert.deepEqual(bag.slice().sort(), Object.keys(SHAPES).sort());
});

test('scoring: line points scale with level', () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => scoreForLines(n, 1)), [100, 300, 500, 800]);
  assert.equal(scoreForLines(4, 3), 2400);
  assert.equal(dropIntervalMs(1), 850);
  assert.ok(dropIntervalMs(2) < dropIntervalMs(1));
  assert.equal(dropIntervalMs(99), 65);
});

test('spawn: starts centered, playing, with a next queue', () => {
  const game = newGame();
  game.start();
  assert.equal(game.state, 'playing');
  assert.ok(game.current);
  assert.equal(game.current.y, 0);
  assert.equal(game.queue.length, 3);
  assert.ok(game.queue.every((t) => t in SHAPES));
});

test('move: horizontal movement respects walls and stack', () => {
  const game = newGame();
  game.start();
  game.board[0][0] = 'T';
  while (game.move(-1)) { /* walk left */ }
  assert.equal(game.current.x, game.current.cells.every(([cx]) => cx > 0) ? 1 : 0);
  while (game.move(1)) { /* walk right */ }
  assert.equal(game.current.x + Math.max(...game.current.cells.map(([cx]) => cx)), COLS - 1);
});

test('rotate: O never rotates, other pieces rotate in place', () => {
  const game = newGame();
  game.start();
  game.spawn('O');
  const before = game.current.cells.map((c) => [...c]);
  assert.equal(game.rotate(1), false);
  assert.deepEqual(game.current.cells, before);

  game.spawn('T');
  const tBefore = game.current.cells.map((c) => [...c]);
  assert.equal(game.rotate(1), true);
  for (let i = 0; i < 3; i++) assert.equal(game.rotate(1), true);
  assert.deepEqual(game.current.cells.slice().sort(), tBefore.slice().sort());
});

test('rotate: wall kick lifts a near-floor piece', () => {
  const game = newGame();
  game.start();
  game.spawn('I');
  game.current.y = ROWS - 3; // horizontal I two rows above the floor
  assert.equal(game.rotate(1), true);
  assert.equal(game.current.y, ROWS - 5);
});

test('ghost: reports the landing row', () => {
  const game = newGame();
  game.start();
  game.spawn('O');
  game.board[ROWS - 1][4] = 'T';
  game.board[ROWS - 1][5] = 'T';
  assert.equal(game.ghostY(), ROWS - 3);
});

test('soft drop: moves down and scores one point per cell', () => {
  const game = newGame();
  game.start();
  const before = game.score;
  assert.equal(game.softDrop(), true);
  assert.equal(game.current.y, 1);
  assert.equal(game.score, before + 1);
});

test('hard drop: lands immediately and scores two points per cell', () => {
  const game = newGame();
  game.start();
  game.spawn('O');
  const dist = game.ghostY() - game.current.y;
  const before = game.score;
  game.hardDrop();
  assert.equal(game.score, before + dist * 2);
  assert.ok(game.current);
  assert.equal(game.board[ROWS - 1].filter(Boolean).length, 2);
});

test('gravity: tick advances the piece on the level interval', () => {
  const game = newGame();
  game.start();
  game.tick(dropIntervalMs(1) - 1);
  assert.equal(game.current.y, 0);
  game.tick(1);
  assert.equal(game.current.y, 1);
});

test('gravity: grounded piece locks after the lock delay', () => {
  const game = newGame();
  game.start();
  game.spawn('O');
  while (!game.collides(game.current.cells, game.current.x, game.current.y + 1)) game.current.y++;
  const lockedBefore = game.board[ROWS - 1].filter(Boolean).length;
  game.tick(LOCK_DELAY_MS);
  assert.equal(game.board[ROWS - 1].filter(Boolean).length, lockedBefore + 2);
});

test('lock delay: grounded moves reset the timer, bounded by MAX_LOCK_RESETS', () => {
  const game = newGame();
  game.start();
  game.spawn('O');
  while (!game.collides(game.current.cells, game.current.x, game.current.y + 1)) game.current.y++;
  game.tick(LOCK_DELAY_MS - 50);
  game.move(-1);
  game.tick(LOCK_DELAY_MS - 50);
  assert.ok(game.current, 'piece should still be active after a lock reset');
  assert.ok(game.lockResets <= MAX_LOCK_RESETS);
});

test('clear: one full row is removed and scored', () => {
  const game = newGame();
  game.start();
  fillRow(game, ROWS - 1);
  game.spawn('I');
  game.current.y = ROWS - 1;
  game.current.x = 0;
  game.lockPiece();
  assert.equal(game.lines, 1);
  assert.equal(game.lastClear, 1);
  assert.equal(game.score, 100);
  assert.ok(game.board.every((row) => row.every((c) => c === null)));
});

test('clear: tetris clears four rows for 800 points', () => {
  const game = newGame();
  game.start();
  for (let y = ROWS - 4; y < ROWS; y++) fillRow(game, y, [0]);
  game.spawn('I');
  game.current.x = 0;
  game.current.y = ROWS - 4;
  game.rotate(1); // vertical I in column 0
  game.lockPiece();
  assert.equal(game.lines, 4);
  assert.equal(game.lastClear, 4);
  assert.equal(game.score, 800);
  assert.ok(game.board.every((row) => row.every((c) => c === null)));
});

test('level: every ten lines raises the level', () => {
  const game = newGame();
  game.start();
  for (let i = 0; i < LINES_PER_LEVEL; i++) {
    fillRow(game, ROWS - 1);
    game.spawn('I');
    game.current.y = ROWS - 1;
    game.current.x = 0;
    game.lockPiece();
  }
  assert.equal(game.lines, LINES_PER_LEVEL);
  assert.equal(game.level, 2);
});

test('hold: swaps once per piece and re-enables after locking', () => {
  const game = newGame();
  game.start();
  game.spawn('T');
  game.hold();
  assert.equal(game.held, 'T');
  assert.equal(game.canHold, false);
  const second = game.current.type;
  game.hold();
  assert.equal(game.current.type, second, 'second hold before locking is ignored');
  game.hardDrop();
  assert.equal(game.canHold, true);
  const afterDrop = game.current.type;
  game.hold();
  assert.equal(game.current.type, 'T');
  assert.equal(game.held, afterDrop);
});

test('pause: blocks movement and gravity, resume restores play', () => {
  const game = newGame();
  game.start();
  const y = game.current.y;
  game.togglePause();
  assert.equal(game.state, 'paused');
  assert.equal(game.move(-1), false);
  game.tick(dropIntervalMs(1));
  assert.equal(game.current.y, y);
  game.togglePause();
  assert.equal(game.state, 'playing');
  game.tick(dropIntervalMs(1));
  assert.equal(game.current.y, y + 1);
});

test('game over: spawn collision ends the game', () => {
  const game = newGame();
  game.start();
  game.board[0][3] = 'T';
  game.board[0][4] = 'T';
  game.board[0][5] = 'T';
  game.spawn('T');
  assert.equal(game.state, 'over');
  assert.equal(game.current, null);
});

test('game over: locking above the visible board ends the game', () => {
  const game = newGame();
  game.start();
  game.spawn('O');
  game.current.y = -1;
  game.lockPiece();
  assert.equal(game.state, 'over');
});

test('restart: clears board, score, and returns to play', () => {
  const game = newGame();
  game.start();
  game.hardDrop();
  game.hardDrop();
  game.start();
  assert.equal(game.state, 'playing');
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.ok(game.board.every((row) => row.every((c) => c === null)));
});

test('invariant: seeded random play keeps board within bounds and queue full', () => {
  const game = newGame(1234);
  game.start();
  const actions = ['move', 'rotate', 'soft', 'hard', 'hold'];
  for (let i = 0; i < 300 && game.state === 'playing'; i++) {
    const action = actions[Math.floor(game.rng() * actions.length)];
    if (action === 'move') game.move(game.rng() > 0.5 ? 1 : -1);
    else if (action === 'rotate') game.rotate(game.rng() > 0.5 ? 1 : -1);
    else if (action === 'soft') game.softDrop();
    else if (action === 'hard') game.hardDrop();
    else game.hold();
    game.tick(100);
    assert.equal(game.board.length, ROWS);
    assert.ok(game.board.every((row) => row.length === COLS));
    assert.equal(game.queue.length, 3);
    if (game.current) {
      for (const [cx, cy] of game.current.cells) {
        const bx = game.current.x + cx;
        const by = game.current.y + cy;
        assert.ok(bx >= 0 && bx < COLS && by < ROWS, `cell out of bounds at ${bx},${by}`);
      }
    }
  }
  assert.ok(game.lines >= 0 && game.score >= 0);
});

test('boundingBox: reports the shape extent', () => {
  assert.deepEqual(boundingBox(SHAPES.I), { width: 4, height: 1 });
  assert.deepEqual(boundingBox(SHAPES.O), { width: 2, height: 2 });
});
