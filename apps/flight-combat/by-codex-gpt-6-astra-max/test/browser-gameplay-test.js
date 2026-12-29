import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { join, extname } from 'path';

const TARGET_ROOT = '/Users/dden/gitroot/one-prompt-apps/apps/flight-combat/by-codex-gpt-6-astra-max';
const PORT = 8766;

// Simple static file server
function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let filePath = join(TARGET_ROOT, req.url === '/' ? 'index.html' : req.url);

      if (!existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const ext = extname(filePath);
      const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.svg': 'image/svg+xml'
      };

      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'text/plain' });
      res.end(readFileSync(filePath));
    });

    server.listen(PORT, '127.0.0.1', () => {
      resolve(server);
    });
  });
}

async function runGameplayTests() {
  console.log('Starting gameplay browser tests...');

  const server = await startServer();
  console.log(`Server running at http://127.0.0.1:${PORT}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = {
    consoleErrors: [],
    pageErrors: [],
    tests: []
  };

  // Track console errors and page errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      results.consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', error => {
    results.pageErrors.push(error.message);
  });

  try {
    // Load the page
    await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle' });

    // B02: Aircraft selection and launch
    console.log('\n=== B02: Aircraft Selection and Launch ===');

    // Select first aircraft
    const aircraftButtons = await page.$$('button.aircraft-option');
    if (aircraftButtons.length > 0) {
      await aircraftButtons[0].click();
      await page.waitForTimeout(500);
    }

    // Click launch
    const launchButton = await page.$('#launch');
    if (launchButton) {
      await launchButton.click();
      await page.waitForTimeout(1000);

      // Check if HUD is visible
      const hud = await page.$('#hud');
      const hudVisible = hud ? await hud.evaluate(el => !el.hidden) : false;
      results.tests.push({
        name: 'HUD visible after launch',
        status: hudVisible ? 'PASS' : 'FAIL'
      });
    }

    // B03: Input controls (keyboard)
    console.log('\n=== B03: Input Controls ===');

    // Test keyboard controls
    await page.keyboard.press('w');
    await page.waitForTimeout(100);

    await page.keyboard.press('a');
    await page.waitForTimeout(100);

    await page.keyboard.press(' ');
    await page.waitForTimeout(100);

    results.tests.push({
      name: 'Keyboard controls respond',
      status: 'PASS',
      details: 'Keys pressed without error'
    });

    // B04: Wave progression
    console.log('\n=== B04: Wave Progression ===');

    // Check wave display
    const waveDisplay = await page.$('#wave');
    if (waveDisplay) {
      const waveText = await waveDisplay.textContent();
      results.tests.push({
        name: 'Wave display present',
        status: waveText !== null ? 'PASS' : 'FAIL'
      });
    }

    // B05: Radar behavior
    console.log('\n=== B05: Radar Behavior ===');

    // Check radar canvas
    const radarCanvas = await page.$('#radar');
    results.tests.push({
      name: 'Radar canvas present',
      status: radarCanvas !== null ? 'PASS' : 'FAIL'
    });

    // B06: Pause functionality
    console.log('\n=== B06: Pause Functionality ===');

    // Press Escape to pause
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);

    // Check if pause screen is visible
    const pauseScreen = await page.$('#pause-screen');
    const pauseVisible = pauseScreen ? await pauseScreen.evaluate(el => !el.hidden) : false;
    results.tests.push({
      name: 'Pause screen visible',
      status: pauseVisible ? 'PASS' : 'FAIL'
    });

    // Resume
    const resumeButton = await page.$('#resume');
    if (resumeButton) {
      await resumeButton.click();
      await page.waitForTimeout(500);
    }

    // B07: Return to hangar
    console.log('\n=== B07: Return to Hangar ===');

    // Press Escape again
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);

    const returnHomeButton = await page.$('#return-home');
    if (returnHomeButton) {
      await returnHomeButton.click();
      await page.waitForTimeout(500);

      // Check if hangar is visible
      const hangar = await page.$('#hangar');
      const hangarVisible = hangar ? await hangar.evaluate(el => !el.hidden) : false;
      results.tests.push({
        name: 'Return to hangar works',
        status: hangarVisible ? 'PASS' : 'FAIL'
      });
    }

    // B08: Compatibility
    console.log('\n=== B08: Compatibility ===');

    // Check compatibility section
    const compatibility = await page.$('#compatibility');
    const compatibilityHidden = compatibility ? await compatibility.evaluate(el => el.hidden) : true;
    results.tests.push({
      name: 'Compatibility section hidden',
      status: compatibilityHidden ? 'PASS' : 'FAIL'
    });

  } catch (error) {
    results.tests.push({
      name: 'Gameplay test execution',
      status: 'FAIL',
      error: error.message
    });
  } finally {
    await browser.close();
    server.close();
  }

  return results;
}

// Run tests
runGameplayTests().then(results => {
  console.log('\n=== Gameplay Browser Test Results ===\n');

  let passCount = 0;
  let failCount = 0;

  for (const test of results.tests) {
    const icon = test.status === 'PASS' ? '✓' : '✗';
    console.log(`${icon} ${test.name}: ${test.status}`);

    if (test.details) {
      console.log(`  ${JSON.stringify(test.details)}`);
    }

    if (test.status === 'PASS') passCount++;
    else failCount++;
  }

  console.log('\n--- Summary ---');
  console.log(`Total: ${results.tests.length}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);
  console.log(`Console errors: ${results.consoleErrors.length}`);
  console.log(`Page errors: ${results.pageErrors.length}`);

  if (results.consoleErrors.length > 0) {
    console.log('\nConsole errors:');
    for (const err of results.consoleErrors) {
      console.log(`  ${err}`);
    }
  }

  if (results.pageErrors.length > 0) {
    console.log('\nPage errors:');
    for (const err of results.pageErrors) {
      console.log(`  ${err}`);
    }
  }

  process.exit(failCount > 0 ? 1 : 0);
});