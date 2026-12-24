// Game loop, interface state, and DOM wiring.

import { Game } from './engine.js';
import { Renderer } from './render.js';
import { bindInput } from './input.js';

const canvas = document.getElementById('board');
const holdCanvas = document.getElementById('hold');
const nextCanvases = [
  document.getElementById('next-0'),
  document.getElementById('next-1'),
  document.getElementById('next-2'),
];
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const linesEl = document.getElementById('lines');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const pauseBtn = document.getElementById('pause-btn');
const restartBtn = document.getElementById('restart-btn');

let game = new Game();
let started = false;
const renderer = new Renderer(canvas);

function refreshStats() {
  scoreEl.textContent = game.score;
  levelEl.textContent = game.level;
  linesEl.textContent = game.lines;
  renderer.drawMini(holdCanvas, game.holdType, game.holdUsed ? 0.35 : 1);
  game.peek(3).forEach((t, i) => renderer.drawMini(nextCanvases[i], t));
}

function showOverlay(title, text) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.hidden = false;
}

function hideOverlay() {
  overlay.hidden = true;
}

function frame(dt) {
  if (started && !game.over && !game.paused) {
    game.update(dt);
  }
  renderer.draw(game);
  refreshStats();
  if (game.over) {
    showOverlay('Game over', `Score ${game.score}. Press Enter or Restart to play again.`);
  } else if (!started) {
    showOverlay('Tetris', 'Press Enter or Start to play.');
  } else if (game.paused) {
    showOverlay('Paused', 'Press P or Resume to continue.');
  } else {
    hideOverlay();
  }
  pauseBtn.textContent = game.paused ? 'Resume' : 'Pause';
  requestAnimationFrame((t) => loop(t));
}

let last = 0;
function loop(t) {
  const dt = last ? Math.min(t - last, 100) : 0;
  last = t;
  frame(dt);
}

function start() {
  if (game.over || !started) {
    game.reset(Date.now());
    started = true;
  }
}

function togglePause() {
  if (!started || game.over) return;
  game.togglePause();
}

const actions = {
  move: (dx) => game.move(dx),
  rotate: (dir) => game.rotate(dir),
  softDrop: () => game.softDrop(),
  hardDrop: () => game.hardDrop(),
  hold: () => game.hold(),
  pause: togglePause,
  start,
};

bindInput(game, actions);

pauseBtn.addEventListener('click', togglePause);
restartBtn.addEventListener('click', () => {
  game.reset(Date.now());
  started = true;
});
overlay.addEventListener('click', () => {
  if (game.over || !started) start();
  else togglePause();
});

window.addEventListener('resize', () => renderer.resize());
window.addEventListener('blur', () => {
  if (started && !game.over && !game.paused) game.togglePause();
});

requestAnimationFrame((t) => loop(t));