import { Game } from './engine.js';
import { Renderer } from './render.js';
import { installInput } from './input.js';

const element = id => document.getElementById(id);
const game = new Game();
const board = element('board');
const renderer = new Renderer(board, element('hold'), element('next'));
const ui = Object.fromEntries([
  'score', 'level', 'lines', 'progress-fill', 'level-hint', 'hold-panel',
  'hold-hint', 'hold', 'next', 'state-label', 'pause', 'pause-label', 'notice',
  'overlay', 'overlay-kicker', 'overlay-title', 'overlay-copy', 'overlay-hint', 'play',
].map(id => [id, element(id)]));
let previousState;
let previousFrame = performance.now();

function text(id, value) {
  if (ui[id].textContent !== value) ui[id].textContent = value;
}

function perform(action) {
  if (action === 'left') game.move(-1);
  else if (action === 'right') game.move(1);
  else if (action === 'rotateRight') game.rotate(1);
  else if (action === 'rotateLeft') game.rotate(-1);
  else if (action === 'softDrop') game.softDrop();
  else if (action === 'hardDrop') game.hardDrop();
  else if (action === 'hold') game.hold();
  else if (action === 'pause') game.togglePause();
  else if (action === 'restart') {
    input.clear();
    previousFrame = performance.now();
    game.restart();
    board.focus({ preventScroll: true });
  }
  else if (action === 'play') {
    if (game.state === 'ready') game.start();
    else if (game.state === 'paused') game.togglePause();
    else if (game.state === 'over') game.restart();
  }
  sync();
}

const input = installInput(perform, () => game.state === 'playing');
element('pause').addEventListener('click', () => perform('pause'));
element('restart').addEventListener('click', () => perform('restart'));
element('play').addEventListener('click', () => perform('play'));

function sync() {
  text('score', String(game.score).padStart(6, '0'));
  text('level', String(game.level).padStart(2, '0'));
  text('lines', String(game.lines).padStart(2, '0'));
  text('level-hint', `${10 - game.lines % 10} lines to level ${game.level + 1}`);
  ui['progress-fill'].style.width = `${game.lines % 10 * 10}%`;
  ui['hold-panel'].dataset.used = String(game.holdUsed);
  text('hold-hint', game.holdUsed ? 'Available next piece' : 'Save a piece for later');
  ui.hold.setAttribute('aria-label', game.held ? `Held piece: ${game.held}${game.holdUsed ? ', unavailable until the next piece' : ''}` : 'Hold is empty');
  ui.next.setAttribute('aria-label', `Next pieces: ${game.queue.slice(0, 3).join(', ')}`);
  ui.pause.disabled = game.state === 'ready' || game.state === 'over';
  text('pause-label', game.state === 'paused' ? 'Resume' : 'Pause');
  text('notice', game.notice);

  if (game.state !== previousState) {
    input.clear();
    previousFrame = performance.now();
    ui['state-label'].dataset.state = game.state;
    ui['state-label'].lastChild.textContent = { ready: 'READY', playing: 'IN PLAY', paused: 'PAUSED', over: 'GAME OVER' }[game.state];
    ui.overlay.hidden = game.state === 'playing';
    if (game.state === 'playing') board.focus({ preventScroll: true });
    else if (game.state === 'paused') {
      text('overlay-kicker', 'TAKE YOUR TIME.');
      text('overlay-title', 'On pause.');
      text('overlay-copy', 'Your next move can wait.');
      text('play', 'Keep playing ↗');
      text('overlay-hint', 'P or Esc to resume');
      ui.play.focus({ preventScroll: true });
    } else if (game.state === 'over') {
      text('overlay-kicker', 'ROOM FOR ANOTHER?');
      text('overlay-title', 'Nice run.');
      text('overlay-copy', `${game.score.toLocaleString()} points · ${game.lines} lines · level ${game.level}`);
      text('play', 'Play again ↗');
      text('overlay-hint', 'or press Enter');
      ui.play.focus({ preventScroll: true });
    }
    previousState = game.state;
  }
  renderer.draw(game);
}

function pauseAway() {
  input.clear();
  if (game.state === 'playing') {
    game.togglePause();
    sync();
  }
}

window.addEventListener('blur', pauseAway);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseAway();
});

function frame(now) {
  const elapsed = Math.min(100, Math.max(0, now - previousFrame));
  previousFrame = now;
  input.update(elapsed);
  game.update(elapsed);
  sync();
  requestAnimationFrame(frame);
}

sync();
requestAnimationFrame(frame);
