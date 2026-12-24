import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

let server;
let browser;
let url;

before(async () => {
  server = spawn(process.execPath, ['serve.mjs'], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  url = await new Promise((resolve, reject) => {
    server.stdout.once('data', data => resolve(data.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]));
    server.once('error', reject);
    server.once('exit', code => reject(new Error(`Preview server exited with code ${code}`)));
  });
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.kill();
});

async function openGame(t, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  t.after(() => assert.deepEqual(errors, [], 'No browser errors'));
  await page.addInitScript(() => { Math.random = () => .5; });
  await page.clock.install({ time: new Date('2026-12-24T12:00:00Z') });
  await page.goto(url);
  await page.clock.pauseAt(new Date('2026-12-24T12:00:01Z'));
  await page.locator('#play').waitFor();
  return page;
}

async function paintedCells(page) {
  return page.locator('#board').evaluate(canvas => {
    const context = canvas.getContext('2d');
    const points = [];
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 10; x++) {
        const [r, g, b] = context.getImageData(Math.floor((x + .5) * canvas.width / 10), Math.floor((y + .5) * canvas.height / 20), 1, 1).data;
        if (r + g + b > 350) points.push([x, y]);
      }
    }
    return points;
  });
}

test('launches cleanly and supports keyboard start, hold, pause, resume, and restart', async t => {
  const page = await openGame(t);
  assert.equal(await page.title(), 'Tetris — Astra Arcade');
  assert.equal(await page.locator('#pause').isDisabled(), true);
  await page.screenshot({ path: fileURLToPath(new URL('../screenshot.png', import.meta.url)), fullPage: true });
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#overlay').isHidden(), true);
  assert.equal(await page.locator('#board').evaluate(node => node === document.activeElement), true);
  await page.keyboard.press('c');
  const held = await page.locator('#hold').getAttribute('aria-label');
  assert.match(held, /Held piece: .*unavailable/);
  await page.keyboard.press('c');
  assert.equal(await page.locator('#hold').getAttribute('aria-label'), held);
  await page.keyboard.press('Space');
  assert.ok(Number(await page.locator('#score').textContent()) > 0);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#overlay-title').textContent(), 'On pause.');
  const frozen = await page.locator('#board').evaluate(canvas => canvas.toDataURL());
  const score = await page.locator('#score').textContent();
  await page.clock.runFor(3000);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#board').evaluate(canvas => canvas.toDataURL()), frozen);
  assert.equal(await page.locator('#score').textContent(), score);
  await page.keyboard.press('p');
  assert.equal(await page.locator('#overlay').isHidden(), true);
  await page.locator('#restart').click();
  assert.equal(await page.locator('#score').textContent(), '000000');
  assert.equal(await page.locator('#hold').getAttribute('aria-label'), 'Hold is empty');
  assert.equal(await page.locator('#board').evaluate(node => node === document.activeElement), true);
});

test('keyboard movement, rotation, repeat, soft drop, and hard drop change the rendered board', async t => {
  const page = await openGame(t);
  await page.locator('#play').click();
  await page.clock.runFor(900);
  const original = await paintedCells(page);
  assert.equal(original.length, 4);
  await page.keyboard.press('ArrowLeft');
  assert.deepEqual(await paintedCells(page), original.map(([x, y]) => [x - 1, y]));
  await page.keyboard.press('ArrowUp');
  const rotated = await paintedCells(page);
  assert.notDeepEqual(rotated, original.map(([x, y]) => [x - 1, y]));
  await page.keyboard.press('z');
  assert.deepEqual(await paintedCells(page), original.map(([x, y]) => [x - 1, y]));
  await page.keyboard.down('ArrowLeft');
  await page.clock.runFor(500);
  await page.keyboard.up('ArrowLeft');
  assert.equal(Math.min(...(await paintedCells(page)).map(([x]) => x)), 0);
  await page.keyboard.down('ArrowDown');
  await page.clock.runFor(150);
  await page.keyboard.up('ArrowDown');
  const softScore = Number(await page.locator('#score').textContent());
  assert.ok(softScore >= 4);
  await page.keyboard.press('Space');
  assert.ok(Number(await page.locator('#score').textContent()) > softScore);
  assert.ok((await paintedCells(page)).some(([, y]) => y === 19));
});

test('losing focus pauses and does not retain a held direction after resuming', async t => {
  const page = await openGame(t);
  await page.locator('#play').click();
  await page.keyboard.down('ArrowLeft');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  assert.equal(await page.locator('#pause-label').textContent(), 'Resume');
  await page.keyboard.up('ArrowLeft');
  await page.locator('#play').click();
  const before = await paintedCells(page);
  await page.clock.runFor(200);
  assert.deepEqual(await paintedCells(page), before);
});

test('stacking to the top shows game over and Enter starts a fresh game', async t => {
  const page = await openGame(t);
  await page.keyboard.press('Enter');
  for (let i = 0; i < 30 && await page.locator('#overlay').isHidden(); i++) {
    await page.keyboard.press('Space');
    if (i === 5) await page.screenshot({ path: join(tmpdir(), 'tetris-astra-gameplay.png'), fullPage: true });
  }
  assert.equal(await page.locator('#overlay-title').textContent(), 'Nice run.');
  assert.equal(await page.locator('#pause').isDisabled(), true);
  assert.match(await page.locator('#overlay-copy').textContent(), /points · .*lines · level/);
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#overlay').isHidden(), true);
  assert.equal(await page.locator('#score').textContent(), '000000');
});

test('mobile layout fits and touch buttons can move, rotate, hold, and drop', async t => {
  const page = await openGame(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.locator('#play').tap();
  await page.clock.runFor(900);
  const before = await paintedCells(page);
  await page.locator('[data-action="left"]').tap();
  assert.deepEqual(await paintedCells(page), before.map(([x, y]) => [x - 1, y]));
  await page.locator('[data-action="rotateRight"]').tap();
  assert.notDeepEqual(await paintedCells(page), before.map(([x, y]) => [x - 1, y]));
  await page.locator('[data-action="hold"]').tap();
  assert.match(await page.locator('#hold').getAttribute('aria-label'), /Held piece:/);
  await page.locator('[data-action="hardDrop"]').tap();
  assert.ok(Number(await page.locator('#score').textContent()) > 0);
  await page.screenshot({ path: join(tmpdir(), 'tetris-astra-mobile.png'), fullPage: true });
  await page.locator('#pause').tap();
  assert.equal(await page.locator('#overlay-title').textContent(), 'On pause.');
});

test('320 px and landscape layouts avoid horizontal overflow; controls remain keyboard accessible', async t => {
  const page = await openGame(t, { viewport: { width: 320, height: 740 } });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await page.locator('#play').isVisible(), true);
  await page.screenshot({ path: join(tmpdir(), 'tetris-astra-narrow.png'), fullPage: true });
  await page.locator('#play').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#overlay').isHidden(), true);
  await page.locator('[data-action="hold"]').focus();
  await page.keyboard.press('Enter');
  assert.match(await page.locator('#hold').getAttribute('aria-label'), /Held piece:/);
  await page.setViewportSize({ width: 844, height: 390 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.locator('#pause').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#overlay-title').textContent(), 'On pause.');
});
