/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { expect, type Page } from '@playwright/test';

/**
 * Waits for the React SPA root and any Suspense route loading boundary to settle.
 */
export async function waitForStablePageRender(
  page: Page,
  readySelector?: string,
  timeout = 20_000
): Promise<void> {
  await page.waitForLoadState('domcontentloaded');
  await page.locator('#root').waitFor({ state: 'attached', timeout });

  // Wait for lazy-route fallback spinner status if present during initial chunk fetch
  const suspenseFallback = page.getByText('Please wait, loading requested page content');
  if (await suspenseFallback.count()) {
    await suspenseFallback.first().waitFor({ state: 'hidden', timeout }).catch(() => {
      // If page transitioned quickly before count settled, continue to explicit ready check
    });
  }

  if (readySelector) {
    await page.locator(readySelector).first().waitFor({ state: 'visible', timeout });
  }
}

/**
 * Navigates to an application route path and waits for stable rendering.
 */
export async function navigateToRoute(
  page: Page,
  routePath: string,
  readySelector?: string
): Promise<void> {
  await page.goto(routePath, { waitUntil: 'domcontentloaded' });
  await waitForStablePageRender(page, readySelector);
}

/**
 * Opens the public homepage and verifies header navigation is visible.
 */
export async function openHomepage(page: Page): Promise<void> {
  await navigateToRoute(page, '/', 'main[data-main-content="true"]');
  await expect(page.getByRole('link', { name: 'ASF FUTA Home' })).toBeVisible();
}

/**
 * Navigates from homepage to /portal via the real Member App CTA
 * (supports both desktop header link and mobile menu drawer).
 */
export async function navigateToPortalFromHomepage(page: Page): Promise<void> {
  const desktopPortalLink = page.locator('#public-desktop-portal-link');
  if (await desktopPortalLink.isVisible()) {
    await desktopPortalLink.click();
  } else {
    const mobileMenuTrigger = page.getByRole('button', { name: 'Open navigation menu' });
    await expect(mobileMenuTrigger).toBeVisible();
    await mobileMenuTrigger.click();
    const mobilePortalLink = page.locator('#public-mobile-portal-link');
    await expect(mobilePortalLink).toBeVisible();
    await mobilePortalLink.click();
  }

  await page.waitForURL('**/portal');
  await waitForStablePageRender(page, '#welcome-screen');
}

/**
 * Verifies that accessing a protected route while unauthenticated does not
 * expose protected UI and redirects per application route guards.
 */
export async function expectProtectedRouteBlocked(
  page: Page,
  protectedPath: string,
  options: { expectedRedirectPath?: string; forbiddenSelector?: string } = {}
): Promise<string> {
  const expectedPath = options.expectedRedirectPath ?? '/';
  await page.goto(protectedPath, { waitUntil: 'domcontentloaded' });
  await waitForStablePageRender(page);

  await expect(page).toHaveURL((url) => url.pathname === expectedPath, {
    timeout: 15_000,
  });

  if (options.forbiddenSelector) {
    await expect(page.locator(options.forbiddenSelector)).toHaveCount(0);
  }

  return page.url();
}
