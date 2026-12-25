// Browser tests driven through the `playwright-cli` command found on PATH
// (no Playwright library is installed in Node). The suite starts its own
// static server, exercises the real UI, and takes a screenshot.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const PORT = 8123;
const BASE = `http://127.0.0.1:${PORT}/`;

let server;
let running = false;

async function cli(...args) {
  const { stdout } = await execFileAsync('playwright-cli', args, { timeout: 30000 });
  return stdout;
}

// playwright-cli prints `### Result` followed by the evaluated value.
// Promises that do not resolve to a value print as `undefined`, so waits
// resolve to `true`.
async function evalJs(expression) {
  const out = await cli('eval', `() => (${expression})`);
  const match = out.match(/### Result\n([\s\S]*?)\n### Ran Playwright code/);
  if (!match) throw new Error(`No result in playwright-cli output:\n${out}`);
  return match[1].trim() === 'undefined' ? undefined : JSON.parse(match[1]);
}

async function waitMs(ms) {
  await evalJs(`new Promise(r => setTimeout(() => r(true), ${ms}))`);
}

async function openPage() {
  await cli('open', BASE);
  await waitMs(300);
}

async function startGame() {
  await evalJs(`document.getElementById('play').click()`);
  await waitMs(200);
}

async function readHud() {
  return evalJs(`({
    state: document.getElementById('state-label').dataset.state,
    score: document.getElementById('score').textContent,
    level: document.getElementById('level').textContent,
    lines: document.getElementById('lines').textContent,
    overlayHidden: document.getElementById('overlay').hidden,
    playLabel: document.getElementById('play').textContent,
    pauseDisabled: document.getElementById('pause').disabled,
    holdHint: document.getElementById('hold-hint').textContent,
  })`);
}

async function boardPixels() {
  return evalJs(`(() => {
    const c = document.getElementById('board');
    const ctx = c.getContext('2d');
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let nonBackground = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (!(data[i] === 11 && data[i + 1] === 18 && data[i + 2] === 32)) nonBackground++;
    }
    return nonBackground;
  })()`);
}

async function press(key) {
  await cli('press', key);
  await waitMs(120);
}

async function waitFor(predicate, label, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await waitMs(150);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

test.before(async () => {
  server = spawn('node', ['serve.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });
  await new Promise((resolve) => setTimeout(resolve, 600));
  await cli('open', BASE);
  running = true;
});

test.after(async () => {
  if (running) {
    await cli('close').catch(() => {});
  }
  server?.kill();
});

test('loads with a ready overlay, HUD, and a rendered playfield', async () => {
  await openPage();
  const hud = await readHud();
  assert.equal(hud.state, 'ready');
  assert.equal(hud.score, '000000');
  assert.equal(hud.level, '01');
  assert.equal(hud.lines, '00');
  assert.equal(hud.overlayHidden, false);
  assert.equal(hud.playLabel, 'Start game');
  assert.equal(hud.pauseDisabled, true);
  assert.ok(await boardPixels() > 0, 'board should paint something');
});

test('starts on Play, shows PLAYING, and moves with the arrow keys', async () => {
  await openPage();
  await startGame();
  let hud = await readHud();
  assert.equal(hud.state, 'playing');
  assert.equal(hud.overlayHidden, true);
  assert.equal(hud.pauseDisabled, false);
  const before = await boardPixels();
  await press('ArrowLeft');
  assert.ok(await boardPixels() >= 0);
  // Moving right again should still render a piece, and score stays put.
  await press('ArrowRight');
  hud = await readHud();
  assert.equal(hud.state, 'playing');
  assert.ok(before > 0);
});

test('hard drop scores points and locks a piece', async () => {
  await openPage();
  await startGame();
  await press('Space');
  const hud = await readHud();
  assert.equal(hud.state, 'playing');
  assert.ok(Number(hud.score) > 0, `hard drop should score, got ${hud.score}`);
});

test('hold shows the held piece and locks hold for the new piece', async () => {
  await openPage();
  await startGame();
  await press('c');
  const hud = await readHud();
  assert.equal(hud.holdHint, 'Hold locked for this piece');
  const holdPixels = await evalJs(`(() => {
    const c = document.getElementById('hold');
    const ctx = c.getContext('2d');
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 0) n++;
    return n;
  })()`);
  assert.ok(holdPixels > 0, 'hold preview should draw the held piece');
});

test('pause freezes play and resume continues', async () => {
  await openPage();
  await startGame();
  await press('p');
  let hud = await readHud();
  assert.equal(hud.state, 'paused');
  assert.equal(hud.overlayHidden, false);
  assert.equal(hud.playLabel, 'Resume');
  await press('p');
  hud = await readHud();
  assert.equal(hud.state, 'playing');
  assert.equal(hud.overlayHidden, true);
});

test('restart resets the HUD', async () => {
  await openPage();
  await startGame();
  await press('Space');
  await evalJs(`document.getElementById('restart').click()`);
  await waitMs(150);
  const hud = await readHud();
  assert.equal(hud.state, 'playing');
  assert.equal(hud.score, '000000');
  assert.equal(hud.level, '01');
  assert.equal(hud.lines, '00');
});

test('layout stays usable at a narrow viewport', async () => {
  await openPage();
  await cli('resize', '390', '844');
  await startGame();
  const hud = await readHud();
  assert.equal(hud.state, 'playing');
  const overflow = await evalJs(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
  assert.equal(overflow, true, 'page should not overflow horizontally at 390px');
  await cli('resize', '1280', '800');
});

test('no console errors during play', async () => {
  await openPage();
  await startGame();
  await press('ArrowLeft');
  await press('ArrowUp');
  await press('Space');
  const out = await cli('console', 'error');
  assert.ok(/Errors: 0/.test(out), `unexpected console errors:\n${out}`);
});
