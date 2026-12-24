import { WIDTH, HEIGHT } from './engine.js';
import { cells, COLORS } from './pieces.js';

function surface(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const context = canvas.getContext('2d');
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  return { context, width, height };
}

function block(ctx, x, y, size, type, ghost = false) {
  const inset = Math.max(1, size * .055);
  const edge = size - inset * 2;
  x += inset;
  y += inset;
  if (ghost) {
    ctx.fillStyle = `${COLORS[type]}0c`;
    ctx.fillRect(x, y, edge, edge);
    ctx.strokeStyle = `${COLORS[type]}99`;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + .5, y + .5, edge - 1, edge - 1);
    return;
  }
  ctx.fillStyle = COLORS[type];
  ctx.fillRect(x, y, edge, edge);
  ctx.fillStyle = '#ffffff38';
  ctx.fillRect(x + 1, y + 1, edge - 2, Math.max(2, size * .09));
  ctx.fillStyle = '#00000022';
  ctx.fillRect(x + 1, y + edge - 3, edge - 2, 2);
  ctx.strokeStyle = '#00000016';
  ctx.strokeRect(x + 4, y + 4, edge - 8, edge - 8);
}

function preview(ctx, type, width, top, height) {
  const points = cells(type);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const columns = Math.max(...xs) - Math.min(...xs) + 1;
  const rows = Math.max(...ys) - Math.min(...ys) + 1;
  const size = Math.min(22, (width - 8) / 4, (height - 12) / 2);
  const left = (width - columns * size) / 2 - Math.min(...xs) * size;
  const offset = top + (height - rows * size) / 2 - Math.min(...ys) * size;
  for (const [x, y] of points) block(ctx, left + x * size, offset + y * size, size, type);
}

export class Renderer {
  constructor(board, hold, next) {
    this.board = board;
    this.hold = hold;
    this.next = next;
  }

  draw(game) {
    const { context: ctx, width, height } = surface(this.board);
    const size = width / WIDTH;
    ctx.fillStyle = '#0b1114';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#ffffff08';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < WIDTH; x++) {
      ctx.moveTo(x * size, 0);
      ctx.lineTo(x * size, height);
    }
    for (let y = 1; y < HEIGHT; y++) {
      ctx.moveTo(0, y * size);
      ctx.lineTo(width, y * size);
    }
    ctx.stroke();
    game.board.forEach((row, y) => row.forEach((type, x) => {
      if (type) block(ctx, x * size, y * size, size, type);
    }));
    if (game.active && game.state !== 'over') {
      const { type, x, y, rotation } = game.active;
      const ghost = game.ghostY();
      for (const [cx, cy] of cells(type, rotation)) {
        if (ghost !== y) block(ctx, (x + cx) * size, (ghost + cy) * size, size, type, true);
        block(ctx, (x + cx) * size, (y + cy) * size, size, type);
      }
    }
    const hold = surface(this.hold);
    if (game.held) preview(hold.context, game.held, hold.width, 0, hold.height);
    const next = surface(this.next);
    game.queue.slice(0, 3).forEach((type, index) => {
      preview(next.context, type, next.width, index * next.height / 3, next.height / 3);
    });
  }
}
