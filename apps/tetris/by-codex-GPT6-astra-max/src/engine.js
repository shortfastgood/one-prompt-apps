import { cells, kicks, newBag } from './pieces.js';

export const WIDTH = 10;
export const HEIGHT = 20;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;
const LINE_POINTS = [0, 100, 300, 500, 800];

export class Game {
  constructor(random = Math.random) {
    this.random = random;
    this.reset();
  }

  reset() {
    this.board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null));
    this.queue = [];
    this.active = null;
    this.held = null;
    this.holdUsed = false;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.pieces = 0;
    this.state = 'ready';
    this.notice = 'Make a little space.';
    this.fillQueue();
  }

  get fallInterval() {
    return Math.max(65, 850 * 0.8 ** (this.level - 1));
  }

  fillQueue() {
    while (this.queue.length < 7) this.queue.push(...newBag(this.random));
  }

  start() {
    if (this.state !== 'ready') return false;
    this.state = 'playing';
    this.spawn();
    return true;
  }

  restart() {
    this.reset();
    this.start();
  }

  spawn(type) {
    if (!type) {
      type = this.queue.shift();
      this.fillQueue();
    }
    this.active = { type, rotation: 0, x: type === 'O' ? 4 : 3, y: -1 };
    this.fallTime = 0;
    this.lockTime = 0;
    this.lockResets = 0;
    if (this.collides(this.active)) this.finish();
  }

  collides(piece) {
    return cells(piece.type, piece.rotation).some(([cx, cy]) => {
      const x = piece.x + cx;
      const y = piece.y + cy;
      return x < 0 || x >= WIDTH || y >= HEIGHT || (y >= 0 && this.board[y][x] !== null);
    });
  }

  grounded() {
    return this.collides({ ...this.active, y: this.active.y + 1 });
  }

  resetLock(wasGrounded) {
    if (wasGrounded && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTime = 0;
      this.lockResets++;
    }
  }

  move(direction) {
    if (this.state !== 'playing') return false;
    const candidate = { ...this.active, x: this.active.x + direction };
    if (this.collides(candidate)) return false;
    const wasGrounded = this.grounded();
    this.active = candidate;
    this.resetLock(wasGrounded);
    return true;
  }

  rotate(direction) {
    if (this.state !== 'playing' || this.active.type === 'O') return false;
    const { type, rotation, x, y } = this.active;
    const next = (rotation + direction + 4) % 4;
    const wasGrounded = this.grounded();
    for (const [dx, dy] of kicks(type, rotation, next)) {
      const candidate = { type, rotation: next, x: x + dx, y: y + dy };
      if (this.collides(candidate)) continue;
      this.active = candidate;
      this.resetLock(wasGrounded);
      return true;
    }
    return false;
  }

  softDrop() {
    if (this.state !== 'playing') return false;
    if (!this.descend()) return false;
    this.score++;
    this.fallTime = 0;
    return true;
  }

  descend() {
    const candidate = { ...this.active, y: this.active.y + 1 };
    if (this.collides(candidate)) return false;
    this.active = candidate;
    return true;
  }

  ghostY() {
    let y = this.active.y;
    while (!this.collides({ ...this.active, y: y + 1 })) y++;
    return y;
  }

  hardDrop() {
    if (this.state !== 'playing') return false;
    const y = this.ghostY();
    this.score += (y - this.active.y) * 2;
    this.active.y = y;
    this.lock();
    return true;
  }

  hold() {
    if (this.state !== 'playing' || this.holdUsed) return false;
    const previous = this.held;
    this.held = this.active.type;
    this.holdUsed = true;
    this.spawn(previous);
    return true;
  }

  lock() {
    const occupied = cells(this.active.type, this.active.rotation)
      .map(([x, y]) => [x + this.active.x, y + this.active.y]);
    if (occupied.some(([, y]) => y < 0)) {
      this.finish();
      return;
    }
    for (const [x, y] of occupied) this.board[y][x] = this.active.type;
    this.pieces++;
    const remaining = this.board.filter(row => row.some(cell => cell === null));
    const cleared = HEIGHT - remaining.length;
    if (cleared) {
      this.board = [
        ...Array.from({ length: cleared }, () => Array(WIDTH).fill(null)),
        ...remaining,
      ];
      const points = LINE_POINTS[cleared] * this.level;
      this.score += points;
      this.lines += cleared;
      this.level = 1 + Math.floor(this.lines / 10);
      this.notice = `${['', 'Single', 'Double', 'Triple', 'Tetris!'][cleared]} · +${points.toLocaleString()}`;
    }
    this.holdUsed = false;
    this.spawn();
  }

  update(milliseconds) {
    if (this.state !== 'playing') return;
    // Small slices keep gravity and lock timing consistent across frame rates.
    let remaining = Math.max(0, milliseconds);
    while (remaining > 0 && this.state === 'playing') {
      const step = Math.min(remaining, 10);
      remaining -= step;
      if (this.grounded()) {
        this.fallTime = 0;
        this.lockTime += step;
        if (this.lockTime >= LOCK_DELAY) this.lock();
      } else {
        this.fallTime += step;
        if (this.fallTime >= this.fallInterval) {
          this.fallTime -= this.fallInterval;
          this.descend();
        }
      }
    }
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
  }

  finish() {
    this.state = 'over';
    this.notice = 'Good run. There’s always another way.';
  }
}
