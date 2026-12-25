// Pure game logic, independent of the DOM. The UI drives it with timed
// calls (gravity, soft drop, lock delay) and keyboard events.

import { COLS, ROWS, SHAPES, makeBag, rotateCells, spawnXFor } from './pieces.js';

export const LINE_POINTS = [0, 100, 300, 500, 800];
export const LINES_PER_LEVEL = 10;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_INTERVAL_MS = 50;
export const NEXT_COUNT = 3;

export function dropIntervalMs(level) {
  return Math.max(65, Math.round(850 * 0.8 ** (level - 1)));
}

export function scoreForLines(cleared, level) {
  return LINE_POINTS[cleared] * level;
}

// SRS-style wall kicks. Each entry is [dx, dy] (dy grows downward, so a
// negative dy moves the piece up). Tried in order after a failed rotation.
const KICKS_JLSTZ = {
  '0>1': [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  '1>0': [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
  '1>2': [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, -2],
    [1, -2],
  ],
  '2>1': [
    [0, 0],
    [-1, 0],
    [-1, -1],
    [0, 2],
    [-1, 2],
  ],
  '2>3': [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
  '3>2': [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  '3>0': [
    [0, 0],
    [-1, 0],
    [-1, 1],
    [0, -2],
    [-1, -2],
  ],
  '0>3': [
    [0, 0],
    [1, 0],
    [1, -1],
    [0, 2],
    [1, 2],
  ],
};

const KICKS_I = {
  '0>1': [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, 1],
    [1, -2],
  ],
  '1>0': [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, -1],
    [-1, 2],
  ],
  '1>2': [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, -1],
    [2, 1],
  ],
  '2>1': [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, 1],
    [-2, -1],
  ],
  '2>3': [
    [0, 0],
    [2, 0],
    [-1, 0],
    [2, -1],
    [-1, 2],
  ],
  '3>2': [
    [0, 0],
    [-2, 0],
    [1, 0],
    [-2, 1],
    [1, -2],
  ],
  '3>0': [
    [0, 0],
    [1, 0],
    [-2, 0],
    [1, 1],
    [-2, -1],
  ],
  '0>3': [
    [0, 0],
    [-1, 0],
    [2, 0],
    [-1, -1],
    [2, 1],
  ],
};

export class Game {
  constructor({ rng = Math.random, now = () => performance.now() } = {}) {
    this.rng = rng;
    this.now = now;
    this.state = 'ready'; // ready | playing | paused | over
    this.reset();
  }

  reset() {
    this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.bag = [];
    this.queue = [];
    this.held = null;
    this.canHold = true;
    this.current = null;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.lastClear = 0;
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.softDropping = false;
    this.state = 'ready';
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.spawn();
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
    return this.state;
  }

  // ---- queue / spawning -------------------------------------------------

  next() {
    if (this.bag.length === 0) this.bag = makeBag(this.rng);
    const type = this.bag.shift();
    while (this.queue.length < NEXT_COUNT) {
      if (this.bag.length === 0) this.bag = makeBag(this.rng);
      this.queue.push(this.bag.shift());
    }
    return type;
  }

  spawn(type = this.next()) {
    const cells = SHAPES[type].map(([x, y]) => [x, y]);
    this.current = {
      type,
      cells,
      x: spawnXFor(cells),
      y: 0,
      rotation: 0,
    };
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    if (this.collides(this.current.cells, this.current.x, this.current.y)) {
      this.current = null;
      this.state = 'over';
    }
  }

  // ---- geometry ---------------------------------------------------------

  collides(cells, x, y) {
    return cells.some(([cx, cy]) => {
      const bx = x + cx;
      const by = y + cy;
      return bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && this.board[by][bx] !== null);
    });
  }

  ghostY() {
    if (!this.current) return 0;
    let y = this.current.y;
    while (!this.collides(this.current.cells, this.current.x, y + 1)) y++;
    return y;
  }

  // ---- moves ------------------------------------------------------------

  move(dx) {
    if (this.state !== 'playing' || !this.current) return false;
    if (this.collides(this.current.cells, this.current.x + dx, this.current.y)) return false;
    this.current.x += dx;
    this.resetLockTimerIfGrounded();
    return true;
  }

  rotate(dir) {
    if (this.state !== 'playing' || !this.current || this.current.type === 'O') return false;
    const { type, cells, x, y, rotation } = this.current;
    const nextRotation = (rotation + (dir > 0 ? 1 : 3)) % 4;
    const rotated = rotateCells(cells, dir);
    const kicks = type === 'I' ? KICKS_I : KICKS_JLSTZ;
    for (const [dx, dy] of kicks[`${rotation}>${nextRotation}`]) {
      if (!this.collides(rotated, x + dx, y + dy)) {
        this.current.cells = rotated;
        this.current.x = x + dx;
        this.current.y = y + dy;
        this.current.rotation = nextRotation;
        this.resetLockTimerIfGrounded();
        return true;
      }
    }
    return false;
  }

  // ---- drops / locking --------------------------------------------------

  softDrop() {
    if (this.state !== 'playing' || !this.current) return false;
    if (!this.collides(this.current.cells, this.current.x, this.current.y + 1)) {
      this.current.y++;
      this.score += 1;
      this.lockTimer = 0;
      this.dropTimer = 0;
      return true;
    }
    return false;
  }

  hardDrop() {
    if (this.state !== 'playing' || !this.current) return;
    const dist = this.ghostY() - this.current.y;
    this.current.y = this.ghostY();
    this.score += dist * 2;
    this.lockPiece();
  }

  // Advance gravity, soft-drop repeat, and grounded lock delay by dt ms.
  tick(dt) {
    if (this.state !== 'playing' || !this.current) return;
    const interval = this.softDropping ? SOFT_DROP_INTERVAL_MS : dropIntervalMs(this.level);
    if (this.collides(this.current.cells, this.current.x, this.current.y + 1)) {
      this.lockTimer += dt;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece();
      return;
    }
    this.dropTimer += dt;
    while (this.current && this.dropTimer >= interval) {
      this.dropTimer -= interval;
      if (this.collides(this.current.cells, this.current.x, this.current.y + 1)) {
        this.lockTimer += interval;
        if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece();
        return;
      }
      this.current.y++;
      if (this.softDropping) this.score += 1;
      this.lockTimer = 0;
    }
  }

  resetLockTimerIfGrounded() {
    if (!this.current) return;
    if (this.collides(this.current.cells, this.current.x, this.current.y + 1)) {
      if (this.lockResets < MAX_LOCK_RESETS) {
        this.lockResets++;
        this.lockTimer = 0;
      }
    } else {
      this.lockTimer = 0;
    }
  }

  lockPiece() {
    const { cells, x, y, type } = this.current;
    for (const [cx, cy] of cells) {
      const by = y + cy;
      if (by >= 0) this.board[by][x + cx] = type;
    }
    if (cells.some(([, cy]) => y + cy < 0)) {
      this.current = null;
      this.state = 'over';
      return;
    }
    this.clearLines();
    this.canHold = true;
    this.spawn();
  }

  clearLines() {
    const kept = this.board.filter((row) => row.some((cell) => cell === null));
    const cleared = ROWS - kept.length;
    if (cleared === 0) return;
    this.lastClear = cleared;
    this.score += scoreForLines(cleared, this.level);
    this.lines += cleared;
    const newLevel = Math.floor(this.lines / LINES_PER_LEVEL) + 1;
    if (newLevel !== this.level) this.level = newLevel;
    while (kept.length < ROWS) kept.unshift(Array(COLS).fill(null));
    this.board = kept;
  }

  // ---- hold -------------------------------------------------------------

  hold() {
    if (this.state !== 'playing' || !this.current || !this.canHold) return;
    const outgoing = this.current.type;
    const incoming = this.held;
    this.held = outgoing;
    this.canHold = false;
    if (incoming) {
      this.spawn(incoming);
    } else {
      this.spawn();
    }
  }
}
