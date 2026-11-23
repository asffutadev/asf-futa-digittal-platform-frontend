/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, expect } from '../fixtures/auth.fixture';
import {
  captureEvidenceScreenshot,
  fetchSanitizedAuthMe,
  getConfiguredTestCredentials,
  loginWithCredentials,
  logoutFromMemberPortal,
  navigateToRoute,
  probeReadOnlyApiStatus,
  waitForStablePageRender,
} from '../helpers';

test.describe('Phase 4B First Priority: Supplied Test Account Verification (E2E_TEST_EMAIL / E2E_TEST_PASSWORD)', () => {
  test('Authenticate supplied account, inspect real /api/auth/me claims, check session persistence, guards, responsive views, and logout', async ({
    unauthenticatedSession,
  }, testInfo) => {
    const credentials = getConfiguredTestCredentials();

    test.skip(
      !credentials,
      'BLOCKED: E2E_TEST_EMAIL and E2E_TEST_PASSWORD are not configured in the runtime environment.'
    );

    const { context, page, diagnostics } = unauthenticatedSession;

    // 1. Sign in through the real /sign-in screen without assuming any role beforehand
    await loginWithCredentials(page, credentials!);
    await expect(page).toHaveURL(/\/home$/);
    await waitForStablePageRender(page, '#hamburger-menu-trigger');

    // 2. Verify HttpOnly asf_session cookie is present and hidden from document.cookie
    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.name === 'asf_session');
    expect(sessionCookie).toBeTruthy();
    expect(sessionCookie?.httpOnly).toBe(true);

    const docCookieText = await page.evaluate(() => document.cookie);
    expect(docCookieText).not.toContain('asf_session=');

    // 3. Query /api/auth/me directly and extract sanitized authorization claims
    const authMe = await fetchSanitizedAuthMe(page);
    expect(authMe.status).toBe(200);
    expect(authMe.roles.length).toBeGreaterThan(0);

    // 4. Desktop 1280x800 and mobile 390x844 inspection on /home
    await page.setViewportSize({ width: 1280, height: 800 });
    await captureEvidenceScreenshot(page, 'phase4b-supplied-home-desktop.png', testInfo);

    await page.setViewportSize({ width: 390, height: 844 });
    const homeMobileLayout = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(homeMobileLayout.scrollWidth).toBeLessThanOrEqual(homeMobileLayout.clientWidth);
    await captureEvidenceScreenshot(page, 'phase4b-supplied-home-mobile.png', testInfo);

    // Restore desktop viewport for persistence checks
    await page.setViewportSize({ width: 1280, height: 800 });

    // 5. Reload /home and verify GET /api/auth/me re-verifies session
    const reloadMePromise = page.waitForResponse(
      (res) => res.url().includes('/api/auth/me') && res.request().method() === 'GET'
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    expect((await reloadMePromise).status()).toBe(200);
    await waitForStablePageRender(page, '#hamburger-menu-trigger');

    // 6. Verify non-localStorage reliance: wipe localStorage and reload from HttpOnly cookie
    await page.evaluate(() => localStorage.removeItem('asf_user_session'));
    const wipeReloadMePromise = page.waitForResponse(
      (res) => res.url().includes('/api/auth/me') && res.request().method() === 'GET'
    );
    await page.reload({ waitUntil: 'domcontentloaded' });
    expect((await wipeReloadMePromise).status()).toBe(200);
    await expect(page).toHaveURL(/\/home$/);

    // 7. Navigate to /profile and capture desktop & mobile views
    await navigateToRoute(page, '/profile');
    await expect(page).toHaveURL(/\/profile$/);
    await captureEvidenceScreenshot(page, 'phase4b-supplied-profile-desktop.png', testInfo);

    await page.setViewportSize({ width: 390, height: 844 });
    await captureEvidenceScreenshot(page, 'phase4b-supplied-profile-mobile.png', testInfo);
    await page.setViewportSize({ width: 1280, height: 800 });

    // 8. Check Fellowship School member portal readiness (/fs) read-only
    await page.goto('/fs', { waitUntil: 'domcontentloaded' });
    const fsResolvedPath = new URL(page.url()).pathname;

    // 9. Verify frontend & backend authorization boundaries dynamically from /api/auth/me claims
    const apiProbes: Record<string, unknown> = {};
    apiProbes['/api/departments'] = await probeReadOnlyApiStatus(page, '/api/departments');
    expect((apiProbes['/api/departments'] as { status: number }).status).toBe(200);

    const fsStudentsProbe = await probeReadOnlyApiStatus(page, '/api/fs/students');
    apiProbes['/api/fs/students'] = fsStudentsProbe;
    if (authMe.hasVicePresidentAccess) {
      expect(fsStudentsProbe.status).toBe(200);
    } else {
      expect([401, 403]).toContain(fsStudentsProbe.status);
    }

    const presidentAnalyticsProbe = await probeReadOnlyApiStatus(page, '/api/president/analytics');
    apiProbes['/api/president/analytics'] = presidentAnalyticsProbe;
    if (authMe.hasPresidentAccess) {
      expect(presidentAnalyticsProbe.status).toBe(200);
    } else {
      expect([401, 403]).toContain(presidentAnalyticsProbe.status);
    }

    const membersProbe = await probeReadOnlyApiStatus(page, '/api/members');
    apiProbes['/api/members'] = membersProbe;
    if (authMe.hasPublicityAccess || authMe.hasTechnicalHeadAccess) {
      expect(membersProbe.status).toBe(200);
    }

    if (authMe.hasAdminDashboardAccess) {
      await page.goto('/admin/dashboard', { waitUntil: 'domcontentloaded' });
      await waitForStablePageRender(page, '#asf-admin-app-root');
      await expect(page).toHaveURL(/\/admin\/dashboard/);
      await captureEvidenceScreenshot(page, 'phase4b-supplied-admin-desktop.png', testInfo);

      await page.setViewportSize({ width: 390, height: 844 });
      await captureEvidenceScreenshot(page, 'phase4b-supplied-admin-mobile.png', testInfo);
      await page.setViewportSize({ width: 1280, height: 800 });

      await navigateToRoute(page, '/home', '#hamburger-menu-trigger');
    } else {
      await page.goto('/admin/dashboard', { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/\/home$/);
      await expect(page.locator('#asf-admin-app-root')).toHaveCount(0);
    }

    // 10. Real UI logout and Back-button protection
    await navigateToRoute(page, '/home', '#hamburger-menu-trigger');
    const logoutPromise = page.waitForResponse(
      (res) => res.url().includes('/api/auth/logout') && res.request().method() === 'POST'
    );
    await logoutFromMemberPortal(page);
    expect([200, 204]).toContain((await logoutPromise).status());

    const postLogoutStorage = await page.evaluate(() => ({
      userSession: localStorage.getItem('asf_user_session'),
      authToken: localStorage.getItem('asf_auth_token'),
    }));
    expect(postLogoutStorage.userSession).toBeNull();
    expect(postLogoutStorage.authToken).toBeNull();

    await page.goto('/home', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL((url) => url.pathname === '/');

    await page.goBack();
    await expect(page.locator('#hamburger-menu-trigger')).toHaveCount(0);

    await testInfo.attach('supplied-account-auth-report.json', {
      body: Buffer.from(
        JSON.stringify(
          {
            authMe,
            fsResolvedPath,
            homeMobileLayout,
            apiProbes,
          },
          null,
          2
        ),
        'utf8'
      ),
      contentType: 'application/json',
    });
    await diagnostics.attachToTestInfo(testInfo, 'supplied-account-diagnostics.json');
    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });
});
