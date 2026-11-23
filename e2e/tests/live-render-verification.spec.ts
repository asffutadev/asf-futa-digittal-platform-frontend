/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, expect } from '../fixtures/auth.fixture';
import {
  captureEvidenceScreenshot,
  getRoleReadinessSummary,
  getSuppliedAccountReadiness,
  navigateToRoute,
  probeReadOnlyApiStatus,
} from '../helpers';

test.describe('Phase 4 Live Render Connectivity & Screen Readiness', () => {
  test('Render backend responds with expected read-only and unauthenticated HTTP behavior', async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;

    // 1. Unauthenticated /api/auth/me must return 401 (expected contract, not a backend failure)
    const authMe = await probeReadOnlyApiStatus(page, '/api/auth/me');
    expect(authMe.status).toBe(401);

    // 2. Public read-only /api/departments must be reachable and return department records
    const departments = await probeReadOnlyApiStatus(page, '/api/departments');
    expect(departments.status).toBe(200);
    expect(departments.itemCount).toBeGreaterThan(0);

    // 3. Protected member roster endpoints must reject unauthenticated callers cleanly
    const members = await probeReadOnlyApiStatus(page, '/api/members');
    expect(members.status).toBe(401);

    // 4. Protected FS admin endpoints must reject unauthenticated callers cleanly
    const fsStudents = await probeReadOnlyApiStatus(page, '/api/fs/students');
    const fsAdmissions = await probeReadOnlyApiStatus(page, '/api/fs/admissions/admin');
    expect([401, 403]).toContain(fsStudents.status);
    expect([401, 403]).toContain(fsAdmissions.status);

    // 5. Known Finding B read-only check: public hero background media placement status
    const heroMedia = await probeReadOnlyApiStatus(page, '/api/media/placements/public.hero.background');

    // 6. Sanitized credential readiness matrix (booleans & variable names only, zero secrets)
    const suppliedAccountReadiness = getSuppliedAccountReadiness();
    const roleReadiness = getRoleReadinessSummary();

    await testInfo.attach('render-connectivity-report.json', {
      body: Buffer.from(
        JSON.stringify(
          {
            endpoints: {
              authMe,
              departments,
              members,
              fsStudents,
              fsAdmissions,
              heroMedia,
            },
            suppliedAccountReadiness,
            roleReadiness,
          },
          null,
          2
        ),
        'utf8'
      ),
      contentType: 'application/json',
    });

    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });

  test('Capture desktop & mobile screenshots for authentication screens (/portal, /sign-in, /check-email)', async ({
    unauthenticatedSession,
  }, testInfo) => {
    const { page, diagnostics } = unauthenticatedSession;

    // Desktop 1280x800 checks
    await page.setViewportSize({ width: 1280, height: 800 });

    await navigateToRoute(page, '/portal', '#welcome-screen');
    await captureEvidenceScreenshot(page, 'phase4-portal-desktop.png', testInfo);

    await navigateToRoute(page, '/sign-in', '#signin-form');
    await captureEvidenceScreenshot(page, 'phase4-signin-desktop.png', testInfo);

    // Mobile 390x844 checks for /check-email & /welcome-back
    await page.setViewportSize({ width: 390, height: 844 });

    await navigateToRoute(page, '/check-email', '#check-email-screen');
    const checkEmailMobile = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(checkEmailMobile.scrollWidth).toBeLessThanOrEqual(checkEmailMobile.clientWidth);
    await captureEvidenceScreenshot(page, 'phase4-check-email-mobile.png', testInfo);

    await navigateToRoute(page, '/welcome-back', '#welcome-back-screen');
    const welcomeBackMobile = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(welcomeBackMobile.scrollWidth).toBeLessThanOrEqual(welcomeBackMobile.clientWidth);
    await captureEvidenceScreenshot(page, 'phase4-welcome-back-mobile.png', testInfo);

    expect(diagnostics.getReport().pageErrors).toEqual([]);
  });
});
