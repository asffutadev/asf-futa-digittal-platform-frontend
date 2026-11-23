/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, expect } from '../fixtures/auth.fixture';
import {
  captureEvidenceScreenshot,
  expectProtectedRouteBlocked,
  fillRegistrationForm,
  getVisibleFeedback,
  navigateToRoute,
  probeReadOnlyApiStatus,
  waitForStablePageRender,
} from '../helpers';

test.describe('Phase 3 Authentication & User-Journey Readiness', () => {
  test('Registration UI exposes required/optional fields, live departments, and validates safely without submitting', async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;

    await navigateToRoute(page, '/portal', '#welcome-screen');
    await page.getByRole('button', { name: 'Create Account' }).click();

    await page.waitForURL('**/register');
    await waitForStablePageRender(page, '#register-form');

    // Verify all required and optional inputs exist
    await expect(page.locator('#register-name-input')).toBeVisible();
    await expect(page.locator('#register-email-input')).toBeVisible();
    await expect(page.locator('#register-gender-input')).toBeVisible();
    await expect(page.locator('#register-password-input')).toBeVisible();
    await expect(page.locator('#register-dept-input')).toBeVisible();
    await expect(page.locator('#register-level-input')).toBeVisible();
    await expect(page.locator('#register-duration-input')).toBeVisible();
    await expect(page.locator('#register-phone-input')).toBeVisible();
    await expect(page.locator('#register-subgroup-input')).toBeVisible();

    const subgroupSelectTag = await page
      .locator('#register-subgroup-input')
      .evaluate((el) => el.tagName);
    expect(subgroupSelectTag).toBe('SELECT');

    const subgroupOptionValues = await page
      .locator('#register-subgroup-input option')
      .evaluateAll((opts) => opts.map((o) => o.getAttribute('value') ?? ''));
    expect(subgroupOptionValues).toEqual([
      '',
      'Bible Study',
      'Prayer',
      'Drama',
      'Organizing',
      'Choir',
      'Church Mission',
      'Academic',
      'Evangelism/Follow-up',
      'Publicity',
    ]);

    // Wait for /api/departments fetch to settle
    await expect
      .poll(async () => page.locator('#register-dept-input option').count(), { timeout: 15_000 })
      .toBeGreaterThan(1);

    // Program duration shows for undergraduate levels and hides for Alumni / Postgraduate
    await page.locator('#register-level-input').selectOption('Alumni');
    await expect(page.locator('#register-duration-input')).toHaveCount(0);
    await page.locator('#register-level-input').selectOption('100 Level');
    await expect(page.locator('#register-duration-input')).toBeVisible();

    // Sequential client-side validation checks (must not submit to backend)
    const submitBtn = page.locator('#register-submit-btn');

    await submitBtn.click();
    expect((await getVisibleFeedback(page)).registerError).toContain('Please enter your full name.');

    await fillRegistrationForm(page, { name: 'Readiness Probe User', subgroup: 'Church Mission' });
    await expect(page.locator('#register-subgroup-input')).toHaveValue('Church Mission');
    await submitBtn.click();
    expect((await getVisibleFeedback(page)).registerError).toContain('Please enter your email address.');

    await fillRegistrationForm(page, { email: 'invalid@domain' });
    await submitBtn.click();
    expect((await getVisibleFeedback(page)).registerError).toContain('Please enter a valid email address.');

    await fillRegistrationForm(page, { email: 'readiness.probe@example.invalid' });
    await submitBtn.click();
    expect((await getVisibleFeedback(page)).registerError).toContain('Please select your gender.');

    await fillRegistrationForm(page, { gender: 'Male' });
    await submitBtn.click();
    expect((await getVisibleFeedback(page)).registerError).toContain('Please enter a password.');

    await fillRegistrationForm(page, { password: 'short' });
    await submitBtn.click();
    expect((await getVisibleFeedback(page)).registerError).toContain('Password must be at least 8 characters long.');

    await fillRegistrationForm(page, { password: 'ValidLengthPassword123' });
    // Intentionally leave department empty so handleSubmit halts before any POST /api/auth/register
    await submitBtn.click();
    expect((await getVisibleFeedback(page)).registerError).toContain('Please select your academic department.');
    await expect(page).toHaveURL(/\/register$/);

    await captureEvidenceScreenshot(page, 'auth-01-register-desktop.png', testInfo);

    // Check mobile viewport layout metrics and screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileMetrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    await captureEvidenceScreenshot(page, 'auth-01b-register-mobile.png', testInfo);
    await testInfo.attach('register-mobile-metrics.json', {
      body: Buffer.from(JSON.stringify(mobileMetrics, null, 2), 'utf8'),
      contentType: 'application/json',
    });

    expect(mobileMetrics.scrollWidth).toBeLessThanOrEqual(mobileMetrics.clientWidth);
    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });

  test('Sign-In passwordless mode toggle, /check-email, and /welcome-back token scrubbing work cleanly', async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;

    // Inspect Sign-In mobile layout & passwordless mode switch (no network dispatch)
    await page.setViewportSize({ width: 390, height: 844 });
    await navigateToRoute(page, '/sign-in', '#signin-form');

    await expect(page.locator('#signin-forgot-password-note')).toContainText('Contact the Publicity Coordinator.');
    await captureEvidenceScreenshot(page, 'auth-02-signin-mobile.png', testInfo);

    const signInMobileMetrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(signInMobileMetrics.scrollWidth).toBeLessThanOrEqual(signInMobileMetrics.clientWidth);

    await page.locator('#signin-switch-to-magic-link').click();
    await expect(page.locator('#signin-password-input')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Get Magic Link' })).toBeVisible();

    await page.locator('#signin-switch-to-password').click();
    await expect(page.locator('#signin-password-input')).toBeVisible();

    // Check-Email informational state
    await page.setViewportSize({ width: 1280, height: 800 });
    await navigateToRoute(page, '/check-email', '#check-email-screen');
    await expect(page.getByRole('heading', { name: 'Check Your Inbox' })).toBeVisible();
    await expect(page.locator('#check-email-back-btn')).toBeVisible();
    await captureEvidenceScreenshot(page, 'auth-03-check-email.png', testInfo);

    // /welcome-back?token=... immediately scrubs sensitive query params from browser URL bar.
    // Intercept /api/auth/verify locally so no invented token is ever dispatched to live Render.
    // Note (Finding D): In Vite React <StrictMode> dev mode, WelcomeBack.tsx uses `hasExecutedRef` + `isSubscribed`
    // in a single mount effect, causing Mount 1's async delay cleanup to silence Mount 1 while Mount 2 returns early.
    await page.route('**/api/auth/verify', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          error: { code: 'INVALID_TOKEN', message: 'Verification link is invalid or expired.' },
        }),
      });
    });

    await page.goto('/welcome-back?token=readiness-url-scrub-check&email=probe@example.invalid', {
      waitUntil: 'domcontentloaded',
    });
    await waitForStablePageRender(page, '#welcome-back-screen');
    await expect.poll(() => new URL(page.url()).search).toBe('');
    await expect(page.locator('#welcome-back-screen')).toContainText('Validating security credentials...');
    await captureEvidenceScreenshot(page, 'auth-03b-welcome-back-strictmode.png', testInfo);

    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });

  test('Unauthenticated access blocks member, FS, and admin routes plus read-only protected API probes', async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;

    // Protected member & Fellowship School routes
    for (const protectedMemberRoute of ['/home', '/profile', '/fs', '/fs/materials']) {
      await expectProtectedRouteBlocked(page, protectedMemberRoute, {
        expectedRedirectPath: '/',
        forbiddenSelector: '#hamburger-menu-trigger, #fs-home-screen, #fs-materials-screen',
      });
    }

    // Protected executive / admin routes redirect unauthenticated users directly to /sign-in
    for (const protectedAdminRoute of [
      '/admin',
      '/admin/dashboard',
      '/admin/analytics',
      '/admin/content',
      '/admin/fs/students',
      '/admin/system-health',
    ]) {
      await expectProtectedRouteBlocked(page, protectedAdminRoute, {
        expectedRedirectPath: '/sign-in',
        forbiddenSelector: '#asf-admin-app-root',
      });
    }

    // Reloading at /sign-in after an unauthenticated /admin/* redirect must stay on /sign-in cleanly
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForStablePageRender(page, '#signin-form');
    await expect(page).toHaveURL((url) => url.pathname === '/sign-in');
    await expect(page.locator('#asf-admin-app-root')).toHaveCount(0);

    // Read-only API authorization probes verifying backend rejects unauthenticated session calls with 401
    const meStatus = await probeReadOnlyApiStatus(page, '/api/auth/me');
    const membersStatus = await probeReadOnlyApiStatus(page, '/api/members');
    const fsRosterStatus = await probeReadOnlyApiStatus(page, '/api/fs/students');

    await testInfo.attach('unauthenticated-api-probes.json', {
      body: Buffer.from(
        JSON.stringify(
          {
            '/api/auth/me': meStatus,
            '/api/members': membersStatus,
            '/api/fs/students': fsRosterStatus,
          },
          null,
          2
        ),
        'utf8'
      ),
      contentType: 'application/json',
    });

    expect(meStatus.status).toBe(401);
    expect(membersStatus.status).toBe(401);
    expect([401, 403]).toContain(fsRosterStatus.status);
    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });

  test('Portal welcome screen renders cleanly on mobile (390x844) without horizontal overflow', async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;

    await page.setViewportSize({ width: 390, height: 844 });
    await navigateToRoute(page, '/portal', '#welcome-screen');

    await expect(page.getByRole('button', { name: 'Sign In to Portal' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create Account' })).toBeVisible();

    const portalMobileMetrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));

    await captureEvidenceScreenshot(page, 'auth-04-portal-mobile.png', testInfo);
    await testInfo.attach('portal-mobile-metrics.json', {
      body: Buffer.from(JSON.stringify(portalMobileMetrics, null, 2), 'utf8'),
      contentType: 'application/json',
    });

    expect(portalMobileMetrics.scrollWidth).toBeLessThanOrEqual(portalMobileMetrics.clientWidth);
    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });
});
