// Wires the engine to the page: requestAnimationFrame loop, HUD updates,
// overlays, and the on-screen controls.

import { Game, NEXT_COUNT } from './engine.js';
import { Input } from './input.js';
import { drawBoard, drawPreview } from './render.js';

const $ = (id) => document.getElementById(id);

const game = new Game();
const elements = {
  board: $('board'),
  hold: $('hold'),
  next: $('next'),
  score: $('score'),
  level: $('level'),
  lines: $('lines'),
  progress: $('progress-fill'),
  levelHint: $('level-hint'),
  holdHint: $('hold-hint'),
  stateLabel: $('state-label'),
  overlay: $('overlay'),
  overlayKicker: $('overlay-kicker'),
  overlayTitle: $('overlay-title'),
  overlayCopy: $('overlay-copy'),
  play: $('play'),
  pause: $('pause'),
  pauseLabel: $('pause-label'),
  restart: $('restart'),
  notice: $('notice'),
  holdPanel: $('hold-panel'),
};

const OVERLAYS = {
  ready: {
    kicker: 'READY TO PLAY',
    title: 'Stack it up.',
    copy: 'Move, rotate, and drop. Clear lines to level up.',
    button: 'Start game',
  },
  paused: {
    kicker: 'PAUSED',
    title: 'Take a breath.',
    copy: 'Your stack is waiting.',
    button: 'Resume',
  },
  over: {
    kicker: 'GAME OVER',
    title: 'Stack reached the top.',
    copy: 'Press Enter or play again.',
    button: 'Play again',
  },
};

let lastFrame = 0;
let announcedClear = 0;

function setStateLabel() {
  const label = { ready: 'READY', playing: 'PLAYING', paused: 'PAUSED', over: 'GAME OVER' }[game.state];
  elements.stateLabel.textContent = label;
  elements.stateLabel.dataset.state = game.state;
}

function syncUi() {
  elements.score.textContent = String(game.score).padStart(6, '0');
  elements.level.textContent = String(game.level).padStart(2, '0');
  elements.lines.textContent = String(game.lines).padStart(2, '0');
  const intoLevel = game.lines % 10;
  elements.progress.style.width = `${intoLevel * 10}%`;
  elements.levelHint.textContent = intoLevel === 0
    ? `10 lines to level ${game.level + 1}`
    : `${10 - intoLevel} more line${10 - intoLevel === 1 ? '' : 's'} to level ${game.level + 1}`;

  const overlay = OVERLAYS[game.state];
  elements.overlay.hidden = game.state === 'playing';
  if (overlay) {
    elements.overlayKicker.textContent = overlay.kicker;
    elements.overlayTitle.textContent = overlay.title;
    elements.overlayCopy.textContent = overlay.copy;
    elements.play.textContent = overlay.button;
  }
  elements.pause.disabled = !['playing', 'paused'].includes(game.state);
  elements.pauseLabel.textContent = game.state === 'paused' ? 'Resume' : 'Pause';

  drawPreview(elements.hold, game.held ? [game.held] : [], { dimmed: game.held !== null && !game.canHold });
  elements.holdHint.textContent = game.held
    ? (game.canHold ? 'Swap with C' : 'Hold locked for this piece')
    : 'Save a piece for later';
  drawPreview(elements.next, game.queue.slice(0, NEXT_COUNT));

  if (game.lastClear > 0 && game.lastClear !== announcedClear) {
    announcedClear = game.lastClear;
    const names = { 1: 'Line clear!', 2: 'Double!', 3: 'Triple!', 4: 'Tetris!' };
    elements.notice.textContent = names[game.lastClear];
  }
  setStateLabel();
}

function frame(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  input.update();
  game.tick(dt);
  drawBoard(elements.board, game);
  syncUi();
  requestAnimationFrame(frame);
}

const input = new Input({
  onMove: (dx) => game.move(dx),
  onRotate: (dir) => game.rotate(dir),
  onSoftDrop: (down) => { game.softDropping = down; },
  onHardDrop: () => game.hardDrop(),
  onHold: () => game.hold(),
  onPause: () => game.togglePause(),
  onStart: () => {
    if (game.state !== 'playing') {
      if (game.state === 'paused') game.togglePause();
      else game.start();
    }
  },
});

function startFromButton() {
  if (game.state === 'paused') game.togglePause();
  else game.start();
}

elements.play.addEventListener('click', startFromButton);
elements.restart.addEventListener('click', () => game.start());
elements.pause.addEventListener('click', () => game.togglePause());

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'playing') game.togglePause();
});

document.querySelectorAll('[data-action]').forEach((button) => {
  const action = button.dataset.action;
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    if (action === 'left') game.move(-1);
    else if (action === 'right') game.move(1);
    else if (action === 'rotateLeft') game.rotate(-1);
    else if (action === 'rotateRight') game.rotate(1);
    else if (action === 'softDrop') game.softDropping = true;
    else if (action === 'hardDrop') game.hardDrop();
    else if (action === 'hold') game.hold();
  });
  button.addEventListener('pointerup', () => {
    if (action === 'softDrop') game.softDropping = false;
  });
  button.addEventListener('pointerleave', () => {
    if (action === 'softDrop') game.softDropping = false;
  });
});

elements.board.focus();
input.attach(elements.board);
syncUi();
requestAnimationFrame((now) => {
  lastFrame = now;
  requestAnimationFrame(frame);
});
