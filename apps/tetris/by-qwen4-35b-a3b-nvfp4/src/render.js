// Canvas rendering for the board, ghost piece, hold, and next queue.

import { COLS, ROWS } from './engine.js';
import { SHAPES, cellsOf } from './pieces.js';

const GAP = 1; // pixel gap between cell edges for a tiled look

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cell = 30;
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = this.canvas.clientWidth || this.cell * COLS;
    this.cell = Math.floor(width / COLS);
    this.canvas.width = this.cell * COLS * dpr;
    this.canvas.height = this.cell * ROWS * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  drawCell(ctx, x, y, size, color, alpha = 1) {
    if (y < 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x * size + GAP, y * size + GAP, size - GAP * 2, size - GAP * 2);
    ctx.globalAlpha = 1;
  }

  draw(game) {
    const size = this.cell;
    const ctx = this.ctx;
    const w = size * COLS;
    const h = size * ROWS;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#0d0d16';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1c1c2c';
    ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * size, 0);
      ctx.lineTo(x * size, h);
      ctx.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * size);
      ctx.lineTo(w, y * size);
      ctx.stroke();
    }

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const t = game.board[y][x];
        if (t) this.drawCell(ctx, x, y, size, SHAPES[t].color);
      }
    }

    if (!game.current) return;

    // Ghost piece at the landing position.
    let ghostY = game.current.y;
    while (!game.collides({ ...game.current, y: ghostY + 1 })) ghostY++;
    if (ghostY !== game.current.y) {
      for (const [cx, cy] of cellsOf(game.current.type, game.current.rotation)) {
        this.drawCell(ctx, game.current.x + cx, ghostY + cy, size, SHAPES[game.current.type].color, 0.25);
      }
    }

    for (const [cx, cy] of cellsOf(game.current.type, game.current.rotation)) {
      this.drawCell(ctx, game.current.x + cx, game.current.y + cy, size, SHAPES[game.current.type].color);
    }
  }

  // Draw a small piece (hold or next) centered in a mini canvas.
  drawMini(canvas, type, alpha = 1) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 96;
    const height = canvas.clientHeight || 64;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!type) return;
    const size = Math.min(Math.floor(width / 4.5), Math.floor(height / 2.5));
    const cells = cellsOf(type, 0);
    const minX = Math.min(...cells.map((c) => c[0]));
    const maxX = Math.max(...cells.map((c) => c[0]));
    const minY = Math.min(...cells.map((c) => c[1]));
    const maxY = Math.max(...cells.map((c) => c[1]));
    const offX = (width - (maxX - minX + 1) * size) / 2 - minX * size;
    const offY = (height - (maxY - minY + 1) * size) / 2 - minY * size;
    for (const [cx, cy] of cells) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = SHAPES[type].color;
      ctx.fillRect(offX + cx * size + GAP, offY + cy * size + GAP, size - GAP * 2, size - GAP * 2);
      ctx.globalAlpha = 1;
    }
  }
}