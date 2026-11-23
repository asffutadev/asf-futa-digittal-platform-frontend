import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${process.env.DEFAULT_APP_PORT || 3000}`;
const ARTIFACTS_DIR = path.resolve(process.cwd(), 'e2e', 'artifacts');

async function verifyServerReachable(url) {
  const response = await fetch(url);
  assert.ok(response.ok, `Expected ${url} to return HTTP 2xx, got ${response.status}`);
}

async function main() {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

  // 1. Connect to the running application
  await verifyServerReachable(BASE_URL);

  const launchArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
  let headedAttempt = { supported: false, reason: 'No X11/Wayland display ($DISPLAY is unset)' };

  if (process.env.TEST_HEADED === '1') {
    try {
      const headedBrowser = await chromium.launch({ headless: false, args: launchArgs });
      await headedBrowser.close();
      headedAttempt = { supported: true, reason: 'Headed browser launched cleanly' };
    } catch (err) {
      headedAttempt = {
        supported: false,
        reason: err instanceof Error ? err.message.split('\n')[0] : String(err),
      };
    }
  }

  // 2. Launch a real Chromium browser session (headless in container environment)
  const browser = await chromium.launch({
    headless: true,
    args: launchArgs,
  });

  const consoleErrors = [];
  const consoleWarnings = [];
  const pageErrors = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();

    // 12. Collect browser console errors and page errors
    page.on('console', (msg) => {
      const type = msg.type();
      if (type === 'error') {
        consoleErrors.push(msg.text());
      } else if (type === 'warning') {
        consoleWarnings.push(msg.text());
      }
    });

    page.on('pageerror', (err) => {
      pageErrors.push(err instanceof Error ? err.message : String(err));
    });

    // 3. Navigate to the application's homepage
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });

    // 4. Verify the page loads (wait for lazy-loaded PublicHome shell & header CTA)
    await page.waitForSelector('#public-desktop-portal-link', { state: 'visible', timeout: 20000 });
    await page.waitForSelector('main[data-main-content="true"]', { state: 'visible', timeout: 20000 });
    // Allow initial async CMS/media requests to settle briefly
    await page.waitForTimeout(1500);

    // 5. Capture a screenshot of homepage
    const homepageScreenshot = path.join(ARTIFACTS_DIR, '01-homepage.png');
    await page.screenshot({ path: homepageScreenshot, fullPage: false });

    // 6. Read the page title & 7. Inspect the current URL
    const homeTitle = await page.title();
    const homeUrl = page.url();
    assert.ok(homeTitle.length > 0, 'Expected non-empty document title');
    assert.ok(homeUrl.startsWith(BASE_URL), `Expected URL to start with ${BASE_URL}, got ${homeUrl}`);

    // 8. Identify visible interactive elements
    const interactiveElements = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('a, button, input, select, textarea, [role="button"]'));
      return nodes
        .filter((el) => {
          const style = window.getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            style.opacity !== '0' &&
            rect.width > 0 &&
            rect.height > 0
          );
        })
        .map((el) => ({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          text: (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60),
          href: el.getAttribute('href') || null,
        }));
    });

    assert.ok(interactiveElements.length > 0, 'Expected at least one visible interactive element on homepage');

    // 9. Click one safe navigation link ("Member App" -> /portal)
    await page.click('#public-desktop-portal-link');

    // 10. Verify that navigation occurred
    await page.waitForURL('**/portal', { timeout: 15000 });
    await page.waitForSelector('#welcome-screen', { state: 'visible', timeout: 15000 });
    const portalHeading = await page.locator('#welcome-screen h1').textContent();
    const portalUrl = page.url();
    const portalTitle = await page.title();

    assert.notEqual(portalUrl, homeUrl, 'Expected URL to change after clicking navigation link');
    assert.ok(portalUrl.endsWith('/portal'), `Expected URL to end with /portal, got ${portalUrl}`);
    assert.ok(
      portalHeading && portalHeading.includes("Anglican Students' Fellowship"),
      `Expected portal welcome heading, got: ${portalHeading}`
    );

    // 11. Capture another screenshot after navigation
    const portalScreenshot = path.join(ARTIFACTS_DIR, '02-portal-welcome.png');
    await page.screenshot({ path: portalScreenshot, fullPage: false });

    // Fail only if uncaught JS runtime exceptions occurred on the page
    assert.equal(pageErrors.length, 0, `Uncaught page errors detected: ${JSON.stringify(pageErrors)}`);

    const report = {
      status: 'PASSED',
      browserVersion: browser.version(),
      headedMode: headedAttempt,
      targetUrl: BASE_URL,
      homepage: {
        url: homeUrl,
        title: homeTitle,
        visibleInteractiveCount: interactiveElements.length,
        sampleInteractiveElements: interactiveElements.slice(0, 10),
        screenshotPath: path.relative(process.cwd(), homepageScreenshot),
      },
      afterNavigation: {
        clickedSelector: '#public-desktop-portal-link',
        url: portalUrl,
        title: portalTitle,
        headingText: portalHeading?.trim() || '',
        screenshotPath: path.relative(process.cwd(), portalScreenshot),
      },
      diagnostics: {
        pageErrorCount: pageErrors.length,
        pageErrors,
        consoleErrorCount: consoleErrors.length,
        consoleErrors,
        consoleWarningCount: consoleWarnings.length,
      },
    };

    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('BROWSER_POC_FAILED:', err);
  process.exit(1);
});
