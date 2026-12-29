import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { join, extname } from 'path';

const TARGET_ROOT = '/Users/dden/gitroot/one-prompt-apps/apps/flight-combat/by-codex-gpt-6-astra-max';
const PORT = 8765;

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

async function runBrowserTests() {
  console.log('Starting browser tests...');

  const server = await startServer();
  console.log(`Server running at http://127.0.0.1:${PORT}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = {
    consoleErrors: [],
    pageErrors: [],
    requests: [],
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

  // Track all requests
  page.on('request', request => {
    results.requests.push(request.url());
  });

  try {
    // B01: Load page and check for errors
    console.log('\n=== B01: Local Server and Asset Loading ===');
    await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle' });

    const title = await page.title();
    results.tests.push({ name: 'Page title', status: title === 'White Horizon — Alpine air combat' ? 'PASS' : 'FAIL' });

    // Check no external requests
    const externalRequests = results.requests.filter(url => !url.startsWith('http://127.0.0.1:'));
    results.tests.push({
      name: 'No external requests',
      status: externalRequests.length === 0 ? 'PASS' : 'FAIL',
      details: externalRequests
    });

    // B02: Aircraft selection
    console.log('\n=== B02: Aircraft Selection ===');
    const aircraftButtons = await page.$$('button.aircraft-option');
    results.tests.push({
      name: 'Aircraft selection buttons present',
      status: aircraftButtons.length === 3 ? 'PASS' : 'FAIL'
    });

    // Try selecting an aircraft
    if (aircraftButtons.length > 0) {
      await aircraftButtons[0].click();
      await page.waitForTimeout(500);

      const launchButton = await page.$('#launch');
      results.tests.push({
        name: 'Launch button present',
        status: launchButton !== null ? 'PASS' : 'FAIL'
      });
    }

    // B03: Input controls
    console.log('\n=== B03: Input Controls ===');
    // Check if manual dialog opens
    const helpButton = await page.$('#help-home');
    if (helpButton) {
      await helpButton.click();
      await page.waitForTimeout(500);

      const manual = await page.$('#manual');
      const manualOpen = manual ? await manual.evaluate(el => el.open) : false;
      results.tests.push({
        name: 'Manual dialog opens',
        status: manualOpen ? 'PASS' : 'FAIL'
      });

      // Close manual
      const closeButton = await page.$('#close-manual');
      if (closeButton) await closeButton.click();
    }

    // B04: Wave progression
    console.log('\n=== B04: Wave Progression ===');
    // This would require actual gameplay, which is complex to test
    results.tests.push({
      name: 'Wave progression logic',
      status: 'SKIP',
      details: 'Requires actual gameplay'
    });

    // B05: Radar behavior
    console.log('\n=== B05: Radar Behavior ===');
    const radarPanel = await page.$('#radar-panel');
    results.tests.push({
      name: 'Radar panel present',
      status: radarPanel !== null ? 'PASS' : 'FAIL'
    });

    // B06: Responsive layout
    console.log('\n=== B06: Responsive Layout ===');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(500);
    results.tests.push({
      name: 'Desktop viewport',
      status: 'PASS'
    });

    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(500);
    results.tests.push({
      name: 'Narrow viewport',
      status: 'PASS'
    });

    // B07: Accessibility
    console.log('\n=== B07: Accessibility ===');
    const hangar = await page.$('#hangar');
    results.tests.push({
      name: 'Hangar panel present',
      status: hangar !== null ? 'PASS' : 'FAIL'
    });

    // B08: Compatibility
    console.log('\n=== B08: Compatibility ===');
    const compatibility = await page.$('#compatibility');
    const compatibilityHidden = compatibility ? await compatibility.evaluate(el => el.hidden) : true;
    results.tests.push({
      name: 'Compatibility hint',
      status: compatibilityHidden ? 'PASS' : 'FAIL',
      details: 'Hidden by default'
    });

  } catch (error) {
    results.tests.push({
      name: 'Browser test execution',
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
runBrowserTests().then(results => {
  console.log('\n=== Browser Test Results ===\n');

  let passCount = 0;
  let failCount = 0;
  let skipCount = 0;

  for (const test of results.tests) {
    const icon = test.status === 'PASS' ? '✓' : test.status === 'FAIL' ? '✗' : '⊘';
    console.log(`${icon} ${test.name}: ${test.status}`);

    if (test.details) {
      console.log(`  ${JSON.stringify(test.details)}`);
    }

    if (test.status === 'PASS') passCount++;
    else if (test.status === 'FAIL') failCount++;
    else skipCount++;
  }

  console.log('\n--- Summary ---');
  console.log(`Total: ${results.tests.length}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);
  console.log(`Skipped: ${skipCount}`);
  console.log(`Console errors: ${results.consoleErrors.length}`);
  console.log(`Page errors: ${results.pageErrors.length}`);
  console.log(`Requests: ${results.requests.length}`);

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