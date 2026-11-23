/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, expect } from '../fixtures/auth.fixture';
import { captureEvidenceScreenshot, navigateToRoute, waitForStablePageRender } from '../helpers';

const TARGET_ENV_LABEL = process.env.E2E_TARGET_BUILD === 'production' ? 'production' : 'development';

test.describe('Phase 4 Finding D Investigation: WelcomeBack Callback Behavior', () => {
  test(`Missing token scenario behavior (${TARGET_ENV_LABEL})`, async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;
    await page.setViewportSize({ width: 1280, height: 800 });

    let verifyCallCount = 0;
    await page.route('**/api/auth/verify', async (route) => {
      verifyCallCount += 1;
      await route.abort();
    });

    await navigateToRoute(page, '/welcome-back', '#welcome-back-screen');
    // Wait beyond WelcomeBack's 400ms timer so behavior settles cleanly
    await page.waitForTimeout(1_000);

    const isErrorCardVisible = await page.locator('#auth-error-card').isVisible();
    const screenText = (await page.locator('#welcome-back-screen').textContent())?.trim() || '';

    await captureEvidenceScreenshot(
      page,
      `finding-d-missing-token-${TARGET_ENV_LABEL}.png`,
      testInfo
    );
    await testInfo.attach(`finding-d-missing-token-${TARGET_ENV_LABEL}.json`, {
      body: Buffer.from(
        JSON.stringify(
          {
            environment: TARGET_ENV_LABEL,
            verifyCallCount,
            isErrorCardVisible,
            screenText,
          },
          null,
          2
        ),
        'utf8'
      ),
      contentType: 'application/json',
    });

    // Missing token must never call /api/auth/verify
    expect(verifyCallCount).toBe(0);

    if (TARGET_ENV_LABEL === 'development') {
      // Development React <StrictMode> stalls permanently in "Validating security credentials..."
      expect(isErrorCardVisible).toBe(false);
      expect(screenText).toContain('Validating security credentials...');
    } else {
      // Production build (without StrictMode double-mount) transitions properly to #auth-error-card
      expect(isErrorCardVisible).toBe(true);
      expect(screenText).toContain('Magic link token is missing');
      await expect(page.locator('#return-to-signin-btn')).toBeVisible();
    }

    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });

  test(`Controlled invalid-token scenario without touching live Render (${TARGET_ENV_LABEL})`, async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;
    await page.setViewportSize({ width: 1280, height: 800 });

    let interceptedVerifyCalls = 0;
    await page.route('**/api/auth/verify', async (route) => {
      interceptedVerifyCalls += 1;
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: {
            code: 'INVALID_TOKEN',
            message: 'Simulated local invalid-token rejection for Finding D audit.',
          },
        }),
      });
    });

    await page.goto('/welcome-back?token=local-controlled-probe&email=probe@example.invalid', {
      waitUntil: 'domcontentloaded',
    });
    await waitForStablePageRender(page, '#welcome-back-screen');
    await page.waitForTimeout(1_000);

    const urlSearchAfterLoad = new URL(page.url()).search;
    const isErrorCardVisible = await page.locator('#auth-error-card').isVisible();
    const screenText = (await page.locator('#welcome-back-screen').textContent())?.trim() || '';

    await captureEvidenceScreenshot(
      page,
      `finding-d-invalid-token-${TARGET_ENV_LABEL}.png`,
      testInfo
    );
    await testInfo.attach(`finding-d-invalid-token-${TARGET_ENV_LABEL}.json`, {
      body: Buffer.from(
        JSON.stringify(
          {
            environment: TARGET_ENV_LABEL,
            urlSearchAfterLoad,
            interceptedVerifyCalls,
            isErrorCardVisible,
            screenText,
          },
          null,
          2
        ),
        'utf8'
      ),
      contentType: 'application/json',
    });

    // URL token scrubbing runs synchronously before timer in both builds
    expect(urlSearchAfterLoad).toBe('');

    if (TARGET_ENV_LABEL === 'development') {
      // Mount 1's uncancelled 400ms timer STILL executes POST /api/auth/verify once,
      // and then `isSubscribed === false` discards both success and error state updates,
      // leaving the UI permanently frozen on "Validating security credentials...".
      expect(interceptedVerifyCalls).toBe(1);
      expect(isErrorCardVisible).toBe(false);
      expect(screenText).toContain('Validating security credentials...');
    } else {
      // Production build executes /api/auth/verify cleanly and shows #auth-error-card
      expect(interceptedVerifyCalls).toBe(1);
      expect(isErrorCardVisible).toBe(true);
      expect(screenText).toContain('Simulated local invalid-token rejection for Finding D audit.');
    }

    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });
});
