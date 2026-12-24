import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, WIDTH, HEIGHT, LOCK_DELAY, MAX_LOCK_RESETS } from '../src/engine.js';
import { TYPES, cells, newBag } from '../src/pieces.js';

function random(seed = 17) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function playing() {
  const game = new Game(random());
  game.start();
  return game;
}

const filledCells = game => game.board.flat().filter(Boolean).length;

test('starts with a clean 10 × 20 board and a complete seven-bag sequence', () => {
  const game = new Game(random());
  assert.equal(game.state, 'ready');
  assert.equal(game.board.length, HEIGHT);
  assert.ok(game.board.every(row => row.length === WIDTH && row.every(cell => cell === null)));
  const expected = [...TYPES].sort();
  assert.deepEqual([...game.queue].sort(), expected);
  const dealt = [];
  for (let i = 0; i < 70; i++) {
    game.spawn();
    dealt.push(game.active.type);
  }
  for (let i = 0; i < dealt.length; i += 7) assert.deepEqual(dealt.slice(i, i + 7).sort(), expected);
  assert.ok(game.queue.length >= 7);
});

test('shuffling is repeatable with a seed and does not omit or duplicate pieces', () => {
  assert.deepEqual(newBag(random(99)), newBag(random(99)));
  for (let seed = 1; seed <= 30; seed++) {
    assert.deepEqual(newBag(random(seed)).sort(), [...TYPES].sort());
  }
});

test('all seven pieces contain four distinct cells through four rotations', () => {
  for (const type of TYPES) {
    for (let rotation = 0; rotation < 4; rotation++) {
      const points = cells(type, rotation);
      assert.equal(points.length, 4);
      assert.equal(new Set(points.map(point => point.join(','))).size, 4);
    }
  }
});

test('movement stops at both walls and occupied cells without changing the board', () => {
  const game = playing();
  game.active = { type: 'O', x: 4, y: 5, rotation: 0 };
  while (game.move(-1)) {}
  assert.equal(game.active.x, 0);
  while (game.move(1)) {}
  assert.equal(game.active.x, 8);
  game.board[5][7] = 'T';
  assert.equal(game.move(-1), false);
  assert.equal(game.active.x, 8);
  assert.equal(filledCells(game), 1);
});

test('clockwise and counterclockwise rotations return to their starting geometry', () => {
  for (const type of TYPES.filter(type => type !== 'O')) {
    const game = playing();
    game.active = { type, x: 3, y: 7, rotation: 0 };
    const original = { ...game.active };
    for (let turn = 0; turn < 4; turn++) assert.equal(game.rotate(1), true);
    assert.deepEqual(game.active, original);
    assert.equal(game.rotate(-1), true);
    assert.equal(game.active.rotation, 3);
    assert.equal(game.rotate(1), true);
    assert.deepEqual(game.active, original);
  }
});

test('T and I pieces kick away from a wall and T can rotate on the floor', () => {
  const game = playing();
  game.active = { type: 'T', x: -1, y: 5, rotation: 1 };
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.x, 0);
  game.active = { type: 'I', x: -2, y: 5, rotation: 1 };
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.x, 0);
  game.active = { type: 'T', x: 3, y: 18, rotation: 0 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.y, 17);
  assert.equal(game.collides(game.active), false);
});

test('a blocked rotation fails without changing the active piece', () => {
  const game = playing();
  game.active = { type: 'T', x: 3, y: 8, rotation: 0 };
  game.board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill('J'));
  for (const [x, y] of cells('T')) game.board[8 + y][3 + x] = null;
  const before = { ...game.active };
  assert.equal(game.rotate(1), false);
  assert.deepEqual(game.active, before);
});

test('gravity advances with the level interval; soft and hard drops award per-cell points', () => {
  const game = playing();
  game.active = { type: 'O', x: 4, y: 0, rotation: 0 };
  game.update(game.fallInterval - 1);
  assert.equal(game.active.y, 0);
  game.update(1);
  assert.equal(game.active.y, 1);
  assert.equal(game.score, 0);
  assert.equal(game.softDrop(), true);
  assert.equal(game.active.y, 2);
  assert.equal(game.score, 1);
  assert.equal(game.ghostY(), 18);
  game.hardDrop();
  assert.equal(game.score, 33);
  assert.equal(filledCells(game), 4);
  assert.equal(game.pieces, 1);
});

test('ghost and hard drop stop on the stack, and a blocked soft drop earns nothing', () => {
  const game = playing();
  game.board[16][4] = 'J';
  game.active = { type: 'O', x: 4, y: 0, rotation: 0 };
  assert.equal(game.ghostY(), 14);
  game.active.y = 14;
  assert.equal(game.softDrop(), false);
  assert.equal(game.score, 0);
  game.hardDrop();
  assert.equal(game.board[15][4], 'O');
  assert.equal(game.board[16][4], 'J');
  assert.equal(game.score, 0);
});

for (const [count, points] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
  test(`${count}-line clear collapses the board and awards ${points} × the current level`, () => {
    const game = playing();
    game.lines = 10;
    game.level = 2;
    for (let y = HEIGHT - count; y < HEIGHT; y++) game.board[y] = Array(WIDTH).fill('J');
    for (let y = HEIGHT - count; y < HEIGHT; y++) game.board[y][4] = null;
    game.board[10][0] = 'Z';
    game.active = { type: 'I', x: 2, y: 16, rotation: 1 };
    game.hardDrop();
    assert.equal(game.score, points * 2);
    assert.equal(game.lines, 10 + count);
    assert.equal(game.board[10 + count][0], 'Z');
    assert.equal(game.board.length, HEIGHT);
    assert.equal(filledCells(game), 5 - count);
  });
}

test('a clear crossing 10 lines is scored at the old level and raises the speed', () => {
  const game = playing();
  game.lines = 9;
  const oldSpeed = game.fallInterval;
  game.board[19] = Array(WIDTH).fill('L');
  game.board[19][4] = null;
  game.active = { type: 'I', x: 2, y: 16, rotation: 1 };
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.score, 100);
  assert.ok(game.fallInterval < oldSpeed);
  game.level = 100;
  assert.equal(game.fallInterval, 65);
});

test('hold is limited to once per piece; swapping resets orientation and preserves the queue', () => {
  const game = playing();
  const first = game.active.type;
  const expected = game.queue[0];
  assert.equal(game.hold(), true);
  assert.equal(game.held, first);
  assert.equal(game.active.type, expected);
  assert.equal(game.hold(), false);
  game.hardDrop();
  assert.equal(game.holdUsed, false);
  const next = [...game.queue];
  const outgoing = game.active.type;
  game.rotate(1);
  game.move(-1);
  assert.equal(game.hold(), true);
  assert.equal(game.active.type, first);
  assert.equal(game.held, outgoing);
  assert.equal(game.active.rotation, 0);
  assert.equal(game.active.y, -1);
  assert.deepEqual(game.queue, next);
});

test('grounded pieces wait 500 ms; successful moves reset the lock at most 15 times', () => {
  const game = playing();
  game.active = { type: 'O', x: 4, y: 18, rotation: 0 };
  game.update(LOCK_DELAY - 1);
  assert.equal(game.pieces, 0);
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    assert.equal(game.move(i % 2 ? 1 : -1), true);
    assert.equal(game.lockTime, 0);
    game.update(100);
  }
  assert.equal(game.lockResets, MAX_LOCK_RESETS);
  game.move(1);
  assert.equal(game.lockTime, 100);
  game.update(LOCK_DELAY - 100);
  assert.equal(game.pieces, 1);
});

test('failed movement cannot extend the lock delay', () => {
  const game = playing();
  game.active = { type: 'O', x: 0, y: 18, rotation: 0 };
  game.update(400);
  assert.equal(game.move(-1), false);
  assert.equal(game.lockTime, 400);
  game.update(100);
  assert.equal(game.pieces, 1);
});

test('pause freezes the board, score, timers, and all gameplay actions', () => {
  const game = playing();
  game.update(100);
  game.togglePause();
  const snapshot = JSON.stringify(game);
  game.update(10000);
  for (const action of [() => game.move(1), () => game.rotate(1), () => game.softDrop(), () => game.hardDrop(), () => game.hold()]) {
    assert.equal(action(), false);
  }
  assert.equal(JSON.stringify(game), snapshot);
  game.togglePause();
  assert.equal(game.state, 'playing');
  assert.equal(game.move(1), true);
});

test('spawn obstruction, including a hold swap, ends the game', () => {
  for (const action of ['spawn', 'hold']) {
    const game = playing();
    game.board[0] = Array(WIDTH).fill('Z');
    if (action === 'hold') game.held = 'T';
    game[action]('T');
    assert.equal(game.state, 'over');
    const score = game.score;
    assert.equal(game.hardDrop(), false);
    game.update(10000);
    assert.equal(game.score, score);
  }
});

test('locking partly above the playfield ends the game without overwriting the stack', () => {
  const game = playing();
  game.active = { type: 'O', x: 4, y: -1, rotation: 0 };
  game.board[1][4] = 'J';
  game.update(LOCK_DELAY);
  assert.equal(game.state, 'over');
  assert.equal(filledCells(game), 1);
});

test('restart resets the entire round from playing, paused, and game over', () => {
  for (const state of ['playing', 'paused', 'over']) {
    const game = playing();
    game.hold();
    game.hardDrop();
    game.lines = 20;
    game.level = 3;
    game.state = state;
    game.restart();
    assert.equal(game.state, 'playing');
    assert.equal(game.score, 0);
    assert.equal(game.lines, 0);
    assert.equal(game.level, 1);
    assert.equal(game.held, null);
    assert.equal(game.holdUsed, false);
    assert.equal(game.pieces, 0);
    assert.equal(filledCells(game), 0);
    assert.equal(game.collides(game.active), false);
  }
});

test('seeded play sequences preserve board bounds and valid active positions', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const game = new Game(random(seed));
    const roll = random(seed + 100);
    game.start();
    for (let turn = 0; turn < 1500 && game.state === 'playing'; turn++) {
      const actions = [() => game.move(-1), () => game.move(1), () => game.rotate(-1), () => game.rotate(1), () => game.softDrop(), () => game.hold(), () => game.hardDrop(), () => game.update(50)];
      actions[Math.floor(roll() * actions.length)]();
      assert.equal(game.board.length, HEIGHT);
      assert.ok(game.board.every(row => row.length === WIDTH));
      assert.ok(game.board.flat().every(value => value === null || TYPES.includes(value)));
      if (game.state === 'playing') assert.equal(game.collides(game.active), false);
      assert.ok(game.score >= 0);
    }
  }
});
