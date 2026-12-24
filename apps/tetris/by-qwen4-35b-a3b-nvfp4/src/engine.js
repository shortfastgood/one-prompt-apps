// Game rules and state. Independent of the browser so it can be tested.

import { cellsOf, kicksFor, bagRandomizer } from './pieces.js';

export const COLS = 10;
export const ROWS = 20;
export const LINES_PER_LEVEL = 10;
export const LINE_SCORES = [0, 100, 300, 500, 800];
export const BASE_FALL_MS = 850;
export const MIN_FALL_MS = 65;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;

export function gravityMs(level) {
  return Math.max(MIN_FALL_MS, Math.round(BASE_FALL_MS * Math.pow(0.8, level - 1)));
}

export class Game {
  constructor(seed = Date.now()) {
    this.reset(seed);
  }

  reset(seed) {
    this.random = bagRandomizer(seed);
    this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.holdType = null;
    this.holdUsed = false;
    this.over = false;
    this.paused = false;
    this.fallTimer = 0;
    this.queue = [];
    this.refillQueue(4);
    this.spawn();
  }

  refillQueue(n) {
    while (this.queue.length < n) this.queue.push(this.random());
  }

  spawn(type) {
    this.current = {
      type: type ?? this.queue.shift(),
      rotation: 0,
      x: 3,
      y: 0,
    };
    this.lockTimer = 0;
    this.lockResets = 0;
    this.grounded = false;
    this.refillQueue(4);
    if (this.collides(this.current)) {
      this.over = true;
      this.current = null;
    }
  }

  peek(n = 3) {
    return this.queue.slice(0, n);
  }

  collides({ type, rotation, x, y }) {
    for (const [cx, cy] of cellsOf(type, rotation)) {
      const bx = x + cx;
      const by = y + cy;
      if (bx < 0 || bx >= COLS || by >= ROWS) return true;
      if (by >= 0 && this.board[by][bx]) return true;
    }
    return false;
  }

  onGround() {
    return this.collides({ ...this.current, y: this.current.y + 1 });
  }

  move(dx) {
    if (this.over || this.paused || !this.current) return false;
    const moved = { ...this.current, x: this.current.x + dx };
    if (this.collides(moved)) return false;
    this.current = moved;
    this.resetLockIfGrounded();
    return true;
  }

  rotate(dir) {
    if (this.over || this.paused || !this.current) return false;
    if (this.current.type === 'O') return true;
    const from = this.current.rotation;
    const to = (from + dir + 4) % 4;
    for (const [kx, ky] of kicksFor(this.current.type, from, to)) {
      const candidate = { type: this.current.type, rotation: to, x: this.current.x + kx, y: this.current.y - ky };
      if (!this.collides(candidate)) {
        this.current = candidate;
        this.resetLockIfGrounded();
        return true;
      }
    }
    return false;
  }

  resetLockIfGrounded() {
    if (this.onGround() && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
  }

  softDrop() {
    if (this.over || this.paused || !this.current) return false;
    if (!this.collides({ ...this.current, y: this.current.y + 1 })) {
      this.current.y += 1;
      this.score += 1;
      return true;
    }
    return false;
  }

  hardDrop() {
    if (this.over || this.paused || !this.current) return false;
    let distance = 0;
    while (!this.collides({ ...this.current, y: this.current.y + 1 })) {
      this.current.y += 1;
      distance++;
    }
    this.score += distance * 2;
    this.lock();
    return true;
  }

  hold() {
    if (this.over || this.paused || !this.current || this.holdUsed) return false;
    const previous = this.holdType;
    this.holdType = this.current.type;
    this.holdUsed = true;
    this.spawn(previous);
    return true;
  }

  update(dt) {
    if (this.over || this.paused || !this.current) return;
    this.fallTimer += dt;
    const interval = gravityMs(this.level);
    while (this.fallTimer >= interval && this.current) {
      this.fallTimer -= interval;
      if (!this.collides({ ...this.current, y: this.current.y + 1 })) {
        this.current.y += 1;
        this.grounded = false;
      } else {
        this.grounded = true;
        this.lockTimer += interval;
        if (this.lockTimer >= LOCK_DELAY_MS || this.lockResets >= MAX_LOCK_RESETS) {
          this.lock();
        }
        break;
      }
    }
  }

  lock() {
    let lockedAboveBoard = false;
    for (const [cx, cy] of cellsOf(this.current.type, this.current.rotation)) {
      const bx = this.current.x + cx;
      const by = this.current.y + cy;
      if (by < 0) {
        lockedAboveBoard = true;
        continue;
      }
      this.board[by][bx] = this.current.type;
    }
    if (lockedAboveBoard) {
      this.over = true;
      this.current = null;
      return;
    }
    const cleared = this.clearLines();
    if (cleared > 0) {
      this.lines += cleared;
      this.score += LINE_SCORES[cleared] * this.level;
      this.level = Math.floor(this.lines / LINES_PER_LEVEL) + 1;
    }
    this.holdUsed = false;
    this.spawn();
  }

  clearLines() {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (this.board[y].every(Boolean)) {
        this.board.splice(y, 1);
        this.board.unshift(Array(COLS).fill(null));
        cleared++;
        y++;
      }
    }
    return cleared;
  }

  togglePause() {
    if (this.over) return false;
    this.paused = !this.paused;
    return this.paused;
  }
}