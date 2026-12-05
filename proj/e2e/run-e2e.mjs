import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';
// Si no se define CHROMIUM_EXECUTABLE_PATH, Playwright usa el Chromium que instala
// `npx playwright install chromium`.
const CHROMIUM_EXECUTABLE = process.env.CHROMIUM_EXECUTABLE_PATH || undefined;

async function run() {
  const browser = await chromium.launch({
    ...(CHROMIUM_EXECUTABLE ? { executablePath: CHROMIUM_EXECUTABLE } : {}),
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  });
  const page = await context.newPage();

  const pageErrors = [];
  page.on('pageerror', (err) => {
    pageErrors.push(String(err));
  });

  try {
    console.log('[E2E] 1. Loading landing / ModeSelector...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForSelector('[data-testid="enter-info-mode"]', { timeout: 15000 });

    console.log('[E2E] 2. Testing ES <-> EN i18n toggle...');
    await page.click('[data-testid="lang-btn-en"]');
    await page.waitForFunction(
      () => document.documentElement.lang === 'en',
      null,
      { timeout: 5000 },
    );
    await page.click('[data-testid="lang-btn-es"]');
    await page.waitForFunction(
      () => document.documentElement.lang === 'es',
      null,
      { timeout: 5000 },
    );

    console.log('[E2E] 3. Entering Information Mode and exploring McMurdo...');
    await page.click('[data-testid="enter-info-mode"]');
    await page.waitForSelector('[data-testid="nav-link-explorar"]', { timeout: 15000 });
    await page.click('[data-testid="nav-link-explorar"]');

    await page.waitForSelector('#explorer-site-select', { timeout: 15000 });
    await page.selectOption('#explorer-site-select', 'mcmurdo');
    const selectedValue = await page.$eval('#explorer-site-select', (el) => el.value);
    assert.equal(selectedValue, 'mcmurdo', 'Expected explorer site selector to switch to mcmurdo');

    await page.waitForSelector('[data-testid="gemini-assistant-panel"]', { timeout: 10000 });

    console.log('[E2E] 4. Verifying Split Comparison slider...');
    await page.click('[data-testid="nav-link-comparacion"]');
    await page.waitForSelector('[data-testid="split-comparison-slider"]', { timeout: 10000 });

    console.log('[E2E] 5. Verifying Reports & PDF export...');
    await page.click('[data-testid="nav-link-informes"]');
    await page.waitForSelector('[data-testid="export-mission-pdf-btn"]', { timeout: 10000 });

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 15000 }),
      page.click('[data-testid="export-mission-pdf-btn"]'),
    ]);
    const filename = download.suggestedFilename();
    assert.ok(filename.endsWith('.pdf'), `Expected PDF download, got: ${filename}`);
    await page.waitForSelector('[data-testid="pdf-export-success"]', { timeout: 10000 });

    console.log('[E2E] 6. Verifying Teacher Mode & Quiz...');
    await page.click('[data-testid="nav-link-docente"]');
    await page.waitForSelector('h2', { timeout: 10000 });

    console.log('[E2E] 7. Switching to Game Mode and verifying all 9 destination cards...');
    await page.click('[data-testid="info-return-selector"]');
    await page.waitForSelector('[data-testid="enter-game-mode"]', { timeout: 10000 });
    await page.click('[data-testid="enter-game-mode"]');

    await page.waitForSelector('[data-testid^="dest-card-"]', { timeout: 15000 });
    const cardCount = await page.$$eval('[data-testid^="dest-card-"]', (els) => els.length);
    assert.equal(cardCount, 9, `Expected 9 playable destination cards, got ${cardCount}`);

    assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);
    console.log(`[E2E] PASSED: i18n, Explorer, Gemini Panel, Split Comparison, PDF (${filename}), Teacher Mode, and 9 Game Destinations.`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('[E2E] FAILED:', err);
  process.exit(1);
});
