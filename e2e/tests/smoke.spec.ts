/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, expect } from '@playwright/test';
import {
  attachBrowserErrorCollector,
  captureEvidenceScreenshot,
  expectProtectedRouteBlocked,
  getVisibleFeedback,
  navigateToPortalFromHomepage,
  navigateToRoute,
  openHomepage,
  waitForStablePageRender,
} from '../helpers';

test.describe('ASF Digital Platform - Initial E2E Smoke Suite', () => {
  test('1-3. Homepage loads with correct title and visible public navigation (desktop & mobile)', async ({ page }, testInfo) => {
    const diagnostics = attachBrowserErrorCollector(page);

    await openHomepage(page);
    await expect(page).toHaveTitle("ASF Digital Platform - Anglican Students' Fellowship");

    const desktopNav = page.getByRole('navigation', { name: 'Public Navigation' });
    await expect(desktopNav).toBeVisible();
    await expect(desktopNav.getByRole('button', { name: 'About ASF' })).toBeVisible();
    await expect(desktopNav.getByRole('button', { name: 'Schedule' })).toBeVisible();
    await expect(desktopNav.getByRole('button', { name: 'Life at ASF' })).toBeVisible();
    await expect(desktopNav.getByRole('button', { name: 'Visit Us' })).toBeVisible();
    await expect(page.getByRole('banner').getByRole('link', { name: 'Member App' })).toBeVisible();

    await captureEvidenceScreenshot(page, 'smoke-01-homepage-desktop.png', testInfo);

    // Verify responsive mobile layout (390x844) menu trigger & all 5 viewports have 0px horizontal overflow
    const HOMEPAGE_VIEWPORTS = [
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ];

    const viewportMetrics: Array<{
      viewport: string;
      clientWidth: number;
      scrollWidth: number;
      overflowPx: number;
    }> = [];

    for (const vp of HOMEPAGE_VIEWPORTS) {
      await page.setViewportSize(vp);
      if (vp.width < 768) {
        const mobileMenuTrigger = page.getByRole('button', { name: 'Open navigation menu' });
        await expect(mobileMenuTrigger).toBeVisible();
      }
      const metrics = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      }));
      viewportMetrics.push({ viewport: `${vp.width}x${vp.height}`, ...metrics });
      expect(
        metrics.scrollWidth,
        `Homepage horizontal overflow detected at ${vp.width}x${vp.height}`
      ).toBeLessThanOrEqual(metrics.clientWidth);

      if (vp.width === 390) {
        await captureEvidenceScreenshot(page, 'smoke-01b-homepage-mobile.png', testInfo);
      } else if (vp.width === 768) {
        await captureEvidenceScreenshot(page, 'smoke-01c-homepage-tablet-768.png', testInfo);
      }
    }

    const report = diagnostics.getReport();
    await testInfo.attach('homepage-layout-metrics.json', {
      body: Buffer.from(JSON.stringify(viewportMetrics, null, 2), 'utf8'),
      contentType: 'application/json',
    });
    await diagnostics.attachToTestInfo(testInfo, 'homepage-diagnostics.json');
    expect(report.pageErrors).toEqual([]);
  });

  test('4-5. Member App navigation opens Portal Welcome screen', async ({ page }, testInfo) => {
    const diagnostics = attachBrowserErrorCollector(page);

    await openHomepage(page);
    await navigateToPortalFromHomepage(page);

    await expect(page).toHaveURL(/\/portal$/);
    await expect(page.getByRole('heading', { level: 1, name: "Anglican Students' Fellowship" })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Arise, Shine!' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign In to Portal' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create Account' })).toBeVisible();

    await captureEvidenceScreenshot(page, 'smoke-02-portal-welcome.png', testInfo);

    const report = diagnostics.getReport();
    await diagnostics.attachToTestInfo(testInfo, 'portal-diagnostics.json');
    expect(report.pageErrors).toEqual([]);
  });

  test('6. Login interface is accessible from Portal and validates client inputs safely', async ({ page }, testInfo) => {
    const diagnostics = attachBrowserErrorCollector(page);

    await navigateToRoute(page, '/portal', '#welcome-screen');
    await page.getByRole('button', { name: 'Sign In to Portal' }).click();

    await page.waitForURL('**/sign-in');
    await waitForStablePageRender(page, '#signin-form');

    await expect(page.getByRole('heading', { level: 1, name: 'Sign In to Portal' })).toBeVisible();

    const emailInput = page.getByLabel('Email Address', { exact: true });
    const passwordInput = page.getByLabel('Password', { exact: true });
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute('type', 'password');

    // Verify password visibility toggle works
    const toggleBtn = page.getByRole('button', { name: 'Show password' });
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'password');

    // Verify client-side validation feedback without sending credentials to backend
    const signInSubmitBtn = page.getByRole('button', { name: 'Sign In', exact: true });
    await signInSubmitBtn.click();
    let feedback = await getVisibleFeedback(page);
    expect(feedback.signInError).toContain('Please enter your email address.');

    await emailInput.fill('syntax-check@example.invalid');
    await signInSubmitBtn.click();
    feedback = await getVisibleFeedback(page);
    expect(feedback.signInError).toContain('Please enter your password.');

    await expect(page.getByRole('button', { name: /Sign in with Magic Link/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create Account' })).toBeVisible();

    await captureEvidenceScreenshot(page, 'smoke-03-signin-validation.png', testInfo);

    const report = diagnostics.getReport();
    await diagnostics.attachToTestInfo(testInfo, 'signin-diagnostics.json');
    expect(report.pageErrors).toEqual([]);
  });

  test('7. Unknown routes redirect cleanly to / per catch-all router configuration', async ({ page }, testInfo) => {
    const diagnostics = attachBrowserErrorCollector(page);

    await page.goto('/this-route-does-not-exist-e2e', { waitUntil: 'domcontentloaded' });
    await waitForStablePageRender(page, 'main[data-main-content="true"]');

    await expect(page).toHaveURL((url) => url.pathname === '/');
    await expect(page.getByRole('link', { name: 'ASF FUTA Home' })).toBeVisible();

    await captureEvidenceScreenshot(page, 'smoke-04-unknown-route-redirect.png', testInfo);

    const report = diagnostics.getReport();
    await diagnostics.attachToTestInfo(testInfo, 'unknown-route-diagnostics.json');
    expect(report.pageErrors).toEqual([]);
  });

  test('8. Protected member and admin routes block unauthenticated access', async ({ page }, testInfo) => {
    const diagnostics = attachBrowserErrorCollector(page);

    await expectProtectedRouteBlocked(page, '/home', {
      expectedRedirectPath: '/',
      forbiddenSelector: '#hamburger-menu-trigger',
    });

    await expectProtectedRouteBlocked(page, '/admin/dashboard', {
      expectedRedirectPath: '/sign-in',
      forbiddenSelector: '#asf-admin-app-root',
    });

    const report = diagnostics.getReport();
    await diagnostics.attachToTestInfo(testInfo, 'protected-routes-diagnostics.json');
    expect(report.pageErrors).toEqual([]);
  });
});
