// Canvas drawing for the playfield, hold, and next-piece previews.

import { COLS, ROWS, COLORS, SHAPES } from './pieces.js';

export function fitCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  const width = Math.round(rect.width * dpr);
  const height = Math.round(rect.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

function drawCell(ctx, x, y, size, color, { ghost = false } = {}) {
  const pad = Math.max(1, size * 0.06);
  const inset = ghost ? pad * 2 : pad;
  ctx.beginPath();
  ctx.roundRect(x + inset, y + inset, size - inset * 2, size - inset * 2, Math.max(2, size * 0.12));
  if (ghost) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + inset, y + inset, size - inset * 2, Math.max(2, size * 0.16));
  }
}

function drawPiece(ctx, cells, ox, oy, cellSize, color, opts) {
  for (const [cx, cy] of cells) drawCell(ctx, ox + cx * cellSize, oy + cy * cellSize, cellSize, color, opts);
}

export function drawBoard(canvas, game) {
  const fitted = fitCanvas(canvas);
  if (!fitted) return;
  const { ctx, width, height } = fitted;
  const cell = Math.min(width / COLS, height / ROWS);
  const ox = (width - cell * COLS) / 2;
  const oy = (height - cell * ROWS) / 2;

  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(148,163,184,0.12)';
  ctx.lineWidth = 1;
  for (let x = 1; x < COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(ox + x * cell, oy);
    ctx.lineTo(ox + x * cell, oy + ROWS * cell);
    ctx.stroke();
  }
  for (let y = 1; y < ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(ox, oy + y * cell);
    ctx.lineTo(ox + COLS * cell, oy + y * cell);
    ctx.stroke();
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (game.board[y][x]) drawCell(ctx, ox + x * cell, oy + y * cell, cell, COLORS[game.board[y][x]]);
    }
  }

  const current = game.current;
  if (current) {
    const ghostY = game.ghostY();
    if (ghostY !== current.y) {
      drawPiece(ctx, current.cells, ox + current.x * cell, oy + ghostY * cell, cell, COLORS[current.type], { ghost: true });
    }
    drawPiece(ctx, current.cells, ox + current.x * cell, oy + current.y * cell, cell, COLORS[current.type]);
  }

  if (game.state === 'paused') {
    ctx.fillStyle = 'rgba(2,6,23,0.55)';
    ctx.fillRect(0, 0, width, height);
  }
}

export function drawPreview(canvas, types, { dimmed = false, perRow = 1 } = {}) {
  const fitted = fitCanvas(canvas);
  if (!fitted) return;
  const { ctx, width, height } = fitted;
  ctx.clearRect(0, 0, width, height);
  const rows = Math.ceil(types.length / perRow);
  const cell = Math.min((width - 16) / 4, (height - 16) / (2 * rows));
  types.forEach((type, index) => {
    if (!type) return;
    const col = index % perRow;
    const row = Math.floor(index / perRow);
    const pieceWidth = Math.max(...SHAPES[type].map(([x]) => x)) + 1;
    const pieceHeight = Math.max(...SHAPES[type].map(([, y]) => y)) + 1;
    const ox = 8 + col * (width - 16) / perRow + ((width - 16) / perRow - pieceWidth * cell) / 2;
    const oy = 8 + row * (height - 16) / rows + ((height - 16) / rows - pieceHeight * cell) / 2;
    ctx.globalAlpha = dimmed ? 0.35 : 1;
    drawPiece(ctx, SHAPES[type], ox, oy, cell, COLORS[type]);
    ctx.globalAlpha = 1;
  });
}
