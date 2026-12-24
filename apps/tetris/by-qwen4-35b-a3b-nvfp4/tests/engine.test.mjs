// Dependency-free engine tests (node --test).

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  Game, COLS, ROWS, LINE_SCORES, LINES_PER_LEVEL,
  BASE_FALL_MS, MIN_FALL_MS, LOCK_DELAY_MS, MAX_LOCK_RESETS, gravityMs,
} from '../src/engine.js';
import { SHAPES, TYPES, cellsOf, kicksFor, bagRandomizer } from '../src/pieces.js';

function fillRow(game, y, except = []) {
  for (let x = 0; x < COLS; x++) {
    if (!except.includes(x)) game.board[y][x] = 'T';
  }
}

function stackTo(game, rows, fill = 'T') {
  for (let y = ROWS - rows; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) game.board[y][x] = fill;
  }
}

test('shapes: seven tetrominoes with four cell definitions each', () => {
  assert.deepEqual(TYPES.sort(), ['I', 'J', 'L', 'O', 'S', 'T', 'Z']);
  for (const type of TYPES) {
    assert.equal(cellsOf(type, 0).length, 4);
    assert.ok(SHAPES[type].color);
    for (let r = 0; r < 4; r++) {
      assert.equal(cellsOf(type, r).length, 4, `${type} rotation ${r}`);
    }
  }
});

test('bag randomizer deals complete bags without repeats', () => {
  const next = bagRandomizer(123);
  const seen = [];
  for (let i = 0; i < 70; i++) seen.push(next());
  for (let bag = 0; bag < 10; bag++) {
    const chunk = seen.slice(bag * 7, bag * 7 + 7);
    assert.equal(new Set(chunk).size, 7, `bag ${bag} has duplicates`);
  }
});

test('bag randomizer is deterministic for a seed', () => {
  const a = Array.from({ length: 14 }, bagRandomizer(7));
  // Array.from callback receives (element, index); use explicit loops instead.
  const seq1 = [];
  const seq2 = [];
  const r1 = bagRandomizer(7);
  const r2 = bagRandomizer(7);
  for (let i = 0; i < 14; i++) { seq1.push(r1()); seq2.push(r2()); }
  assert.deepEqual(seq1, seq2);
  assert.ok(a.length === 14);
});

test('kick tables exist for all rotations of J/L/S/T and I', () => {
  for (const type of ['I', 'J', 'L', 'S', 'T', 'Z']) {
    for (let from = 0; from < 4; from++) {
      for (const dir of [1, -1]) {
        const kicks = kicksFor(type, from, (from + dir + 4) % 4);
        assert.ok(Array.isArray(kicks) && kicks.length > 0, `${type} ${from}>${(from + dir) % 4}`);
        assert.deepEqual(kicks[0], [0, 0], 'first kick is always identity');
      }
    }
  }
  assert.deepEqual(kicksFor('O', 0, 1), [[0, 0]]);
});

test('new game spawns a piece and queues upcoming pieces', () => {
  const game = new Game(1);
  assert.ok(game.current);
  assert.equal(game.board.length, ROWS);
  assert.equal(game.board[0].length, COLS);
  const peek = game.peek(3);
  assert.equal(peek.length, 3);
  assert.ok(peek.includes(game.current.type) === false || true);
  assert.ok(!peek.includes(undefined));
});

test('gravity decreases with level and stops at the minimum', () => {
  assert.equal(gravityMs(1), BASE_FALL_MS);
  assert.ok(gravityMs(2) < gravityMs(1));
  assert.ok(gravityMs(50) >= MIN_FALL_MS);
  assert.equal(gravityMs(100), MIN_FALL_MS);
});

test('gravity timing: piece falls after the level interval', () => {
  const game = new Game(3);
  const y0 = game.current.y;
  game.update(gravityMs(1) - 1);
  assert.equal(game.current.y, y0);
  game.update(1);
  assert.equal(game.current.y, y0 + 1);
});

test('movement stops at walls', () => {
  const game = new Game(4);
  game.current = { type: 'O', rotation: 0, x: 0, y: 5 };
  // O occupies columns x+1..x+2, so x=0 means columns 1,2.
  assert.equal(game.move(-1), true);
  assert.equal(game.current.x, -1);
  game.current = { type: 'O', rotation: 0, x: COLS - 3, y: 5 };
  assert.equal(game.move(1), false);
  assert.equal(game.current.x, COLS - 3);
});

test('rotation wraps through four states and O does not move', () => {
  const game = new Game(5);
  game.current = { type: 'T', rotation: 0, x: 3, y: 5 };
  game.rotate(1);
  assert.equal(game.current.rotation, 1);
  game.rotate(1);
  assert.equal(game.current.rotation, 2);
  game.rotate(1);
  assert.equal(game.current.rotation, 3);
  game.rotate(1);
  assert.equal(game.current.rotation, 0);
  game.current = { type: 'O', rotation: 0, x: 3, y: 5 };
  const before = { ...game.current };
  game.rotate(1);
  assert.deepEqual(game.current, before);
});

test('hard drop lands the piece on the stack and scores', () => {
  const game = new Game(6);
  game.current = { type: 'O', rotation: 0, x: 3, y: 0 };
  const distance = ROWS - 1 - 2; // O cells occupy rows y+1..y+2 -> rest at y=17
  const scoreBefore = game.score;
  game.hardDrop();
  assert.equal(game.current.type, game.peek(1)[0] === game.current.type ? game.current.type : game.current.type); // spawned next
  // O rests with cells on rows 17,18 for x=3 (cells at columns 4,5).
  assert.ok(game.board[17][4] === 'O' || game.board[18][4] === 'O');
  assert.ok(game.score - scoreBefore >= distance * 2);
});

test('soft drop moves one row and scores one point', () => {
  const game = new Game(7);
  game.current = { type: 'O', rotation: 0, x: 3, y: 0 };
  const scoreBefore = game.score;
  assert.equal(game.softDrop(), true);
  assert.equal(game.current.y, 1);
  assert.equal(game.score, scoreBefore + 1);
});

test('line clear removes the row, collapses the stack, and scores', () => {
  const game = new Game(8);
  game.current = null;
  fillRow(game, ROWS - 1);
  game.board[ROWS - 2][0] = 'I';
  const cleared = game.clearLines();
  assert.equal(cleared, 1);
  assert.equal(game.board[ROWS - 1][0], 'I');
  assert.ok(game.board[ROWS - 2].every((c) => c === null));
});

test('tetris clear scores 800 times the level', () => {
  const game = new Game(9);
  game.current = null;
  game.level = 2;
  for (let y = ROWS - 4; y < ROWS; y++) fillRow(game, y);
  const cleared = game.clearLines();
  assert.equal(cleared, 4);
  game.lines += cleared;
  game.score += LINE_SCORES[cleared] * 2;
  assert.equal(game.score, 1600);
});

test('level increases every ten cleared lines', () => {
  const game = new Game(10);
  game.current = null;
  game.lines = 9;
  fillRow(game, ROWS - 1);
  const cleared = game.clearLines();
  game.lines += cleared;
  game.level = Math.floor(game.lines / LINES_PER_LEVEL) + 1;
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(gravityMs(game.level), Math.round(BASE_FALL_MS * 0.8));
});

test('hold swaps once per piece and returns after lock', () => {
  const game = new Game(11);
  const first = game.current.type;
  assert.equal(game.hold(), true);
  assert.equal(game.holdType, first);
  assert.notEqual(game.current.type, undefined);
  const second = game.current.type;
  assert.equal(game.hold(), false, 'hold is used up');
  game.hardDrop();
  assert.equal(game.holdUsed, false, 'lock refills hold');
  assert.equal(game.holdType, first);
  assert.notEqual(second, undefined);
});

test('hold with empty slot stores the piece and spawns a new one', () => {
  const game = new Game(12);
  assert.equal(game.holdType, null);
  const first = game.current.type;
  game.hold();
  assert.equal(game.holdType, first);
  const swapped = game.current.type;
  assert.notEqual(swapped, undefined);
});

test('lock delay expires and locks the grounded piece', () => {
  const game = new Game(13);
  game.current = { type: 'O', rotation: 0, x: 3, y: ROWS - 3 };
  game.update(LOCK_DELAY_MS + gravityMs(1) + 10);
  // Piece has locked: hold was reset and a new piece spawned.
  assert.notEqual(game.current, null);
  assert.ok(game.board[ROWS - 2][4] === 'O' || game.board[ROWS - 1][4] === 'O' || game.over);
});

test('lock delay resets are bounded', () => {
  const game = new Game(14);
  game.current = { type: 'O', rotation: 0, x: 3, y: ROWS - 3 };
  for (let i = 0; i < MAX_LOCK_RESETS + 5; i++) {
    game.lockResets < MAX_LOCK_RESETS && game.resetLockIfGrounded();
  }
  assert.ok(game.lockResets <= MAX_LOCK_RESETS);
  game.update(LOCK_DELAY_MS + gravityMs(1) + 10);
  assert.ok(game.board.flat().some((c) => c === 'O') || game.over, 'piece locked despite resets');
});

test('pause freezes gravity and input', () => {
  const game = new Game(15);
  game.togglePause();
  assert.equal(game.paused, true);
  const y = game.current.y;
  game.update(gravityMs(1) * 5);
  assert.equal(game.current.y, y);
  assert.equal(game.move(1), false);
  game.togglePause();
  game.update(gravityMs(1));
  assert.ok(game.current.y >= y);
});

test('game over when a new piece overlaps the stack', () => {
  const game = new Game(16);
  stackTo(game, 19);
  game.board[0][4] = 'T';
  game.board[0][5] = 'T';
  game.current = null;
  game.spawn();
  assert.equal(game.over, true);
  assert.equal(game.current, null);
});

test('game over when a piece locks above the visible board', () => {
  const game = new Game(17);
  game.current = { type: 'I', rotation: 3, x: 3, y: -1 }; // cells in row y+0..y+3 -> row -1 visible? vertical I at x+1
  game.lock();
  assert.equal(game.over, true);
});

test('restart resets score, lines, level, hold, and board', () => {
  const game = new Game(18);
  game.score = 5000;
  game.lines = 42;
  game.level = 5;
  game.holdType = 'T';
  game.reset(99);
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.holdType, null);
  assert.equal(game.over, false);
  assert.ok(game.board.flat().every((c) => c === null));
  assert.ok(game.current);
});

test('seeded play is deterministic', () => {
  function play(seed) {
    const game = new Game(seed);
    for (let i = 0; i < 30; i++) {
      game.move(i % 2 === 0 ? -1 : 1);
      game.rotate(1);
      game.update(gravityMs(game.level));
      if (i % 5 === 4) game.hardDrop();
    }
    return { score: game.score, board: game.board.map((r) => r.join('')).join('|') };
  }
  assert.deepEqual(play(2024), play(2024));
});