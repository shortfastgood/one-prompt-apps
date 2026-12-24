// Browser interaction tests using Playwright from the repository root
// dev dependency. Starts its own static server.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };

function startServer() {
  return new Promise((done) => {
    const server = createServer(async (request, response) => {
      try {
        const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        const file = resolve(root, `.${path === '/' ? '/index.html' : path}`);
        if (!file.startsWith(root + sep)) {
          response.writeHead(403).end('Forbidden');
          return;
        }
        const content = await readFile(file);
        response.writeHead(200, { 'Content-Type': `${types[extname(file)] || 'application/octet-stream'}; charset=utf-8` });
        response.end(content);
      } catch {
        response.writeHead(404).end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => done(server));
  });
}

let server;
let browser;
let baseUrl;
const errors = [];

test.before(async () => {
  server = await startServer();
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});

test.after(async () => {
  await browser.close();
  await new Promise((done) => server.close(done));
});

async function newPage() {
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto(baseUrl);
  return page;
}

test('startup shows the start overlay and stats', async () => {
  const page = await newPage();
  try {
    assert.equal(await page.locator('#overlay-title').textContent(), 'Tetris');
    assert.equal(await page.locator('#overlay').isVisible(), true);
    assert.equal(await page.locator('#score').textContent(), '0');
    assert.equal(await page.locator('#level').textContent(), '1');
  } finally {
    await page.close();
  }
});

test('enter starts the game and hides the overlay', async () => {
  const page = await newPage();
  try {
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
    assert.equal(await page.locator('#overlay').isVisible(), false);
  } finally {
    await page.close();
  }
});

test('keyboard movement, rotation, hold, and drop work', async () => {
  const page = await newPage();
  try {
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('KeyC');
    await page.keyboard.press('Space');
    // After a hard drop the score must have grown (drop + line potential).
    await page.waitForFunction(() => Number(document.getElementById('score').textContent) > 0);
  } finally {
    await page.close();
  }
});

test('pause and resume via keyboard and button', async () => {
  const page = await newPage();
  try {
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
    await page.keyboard.press('KeyP');
    await page.waitForFunction(() => document.getElementById('overlay-title').textContent === 'Paused');
    assert.equal(await page.locator('#pause-btn').textContent(), 'Resume');
    await page.locator('#pause-btn').click();
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
  } finally {
    await page.close();
  }
});

test('game over and restart flow', async () => {
  const page = await newPage();
  try {
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
    // Hard drop repeatedly until the board tops out.
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Space');
      const over = await page.evaluate(() => document.getElementById('overlay-title').textContent);
      if (over === 'Game over') break;
    }
    assert.equal(await page.locator('#overlay-title').textContent(), 'Game over');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
    assert.equal(await page.locator('#score').textContent(), '0');
  } finally {
    await page.close();
  }
});

test('losing focus pauses the game', async () => {
  const page = await newPage();
  try {
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.waitForFunction(() => document.getElementById('overlay-title').textContent === 'Paused');
  } finally {
    await page.close();
  }
});

test('no browser errors during a session', async () => {
  const page = await newPage();
  try {
    await page.keyboard.press('Enter');
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Space');
    }
    await page.waitForTimeout(300);
  } finally {
    await page.close();
  }
  assert.deepEqual(errors, []);
});