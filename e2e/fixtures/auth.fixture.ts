/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import { test as base, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import {
  attachBrowserErrorCollector,
  type BrowserErrorCollector,
} from '../helpers/browserErrors';
import {
  getAuthStateFilePath,
  getRoleCredentials,
  loginWithCredentials,
  probeReadOnlyApiStatus,
  type TestAccountRole,
} from '../helpers/auth';

export interface RoleSessionHandle {
  role: TestAccountRole;
  context: BrowserContext;
  page: Page;
  diagnostics: BrowserErrorCollector;
  cleanup: () => Promise<void>;
}

export interface AuthTestFixtures {
  /**
   * Fresh unauthenticated context and page with clean cookies and localStorage,
   * wired with BrowserErrorCollector diagnostics.
   */
  unauthenticatedSession: {
    context: BrowserContext;
    page: Page;
    diagnostics: BrowserErrorCollector;
  };
  /**
   * Factory that provisions an isolated BrowserContext authenticated for a specific
   * test role using explicit environment credentials and optional gitignored storageState.
   * Throws clearly if credentials for the requested role are not configured.
   */
  openAuthenticatedRoleSession: (
    role: TestAccountRole,
    options?: { persistStorageState?: boolean; viewport?: { width: number; height: number } }
  ) => Promise<RoleSessionHandle>;
}

async function createCleanContext(
  browser: Browser,
  viewport?: { width: number; height: number },
  storageStatePath?: string
): Promise<BrowserContext> {
  const baseURL =
    process.env.PLAYWRIGHT_BASE_URL ||
    `http://127.0.0.1:${process.env.DEFAULT_APP_PORT || '3000'}`;

  return browser.newContext({
    baseURL,
    viewport: viewport ?? { width: 1280, height: 800 },
    ...(storageStatePath ? { storageState: storageStatePath } : {}),
  });
}

export const test = base.extend<AuthTestFixtures>({
  unauthenticatedSession: async ({ browser }, use, testInfo) => {
    const context = await createCleanContext(browser);
    await context.clearCookies();
    const page = await context.newPage();
    const diagnostics = attachBrowserErrorCollector(page);

    try {
      await use({ context, page, diagnostics });
    } finally {
      await diagnostics.attachToTestInfo(testInfo, 'unauthenticated-diagnostics.json').catch(() => {});
      await context.close();
    }
  },

  openAuthenticatedRoleSession: async ({ browser }, use) => {
    const activeHandles: RoleSessionHandle[] = [];

    await use(async (role, options = {}) => {
      const credentials = getRoleCredentials(role);
      const statePath = getAuthStateFilePath(role);
      const persist = options.persistStorageState ?? false;

      let context: BrowserContext;
      let page: Page;
      let reusedValidState = false;

      // Attempt reuse only when storageState file exists and live /api/auth/me confirms session validity
      if (persist && fs.existsSync(statePath)) {
        context = await createCleanContext(browser, options.viewport, statePath);
        page = await context.newPage();
        await page.goto('/', { waitUntil: 'domcontentloaded' });
        const meProbe = await probeReadOnlyApiStatus(page, '/api/auth/me');
        if (meProbe.status === 200) {
          reusedValidState = true;
        } else {
          await context.close();
        }
      }

      if (!reusedValidState) {
        if (!credentials) {
          throw new Error(
            `Authenticated E2E session blocked for role "${role}": no explicit test credentials configured in environment variables.`
          );
        }

        context = await createCleanContext(browser, options.viewport);
        page = await context.newPage();
        await loginWithCredentials(page, credentials);

        if (persist) {
          fs.mkdirSync(path.dirname(statePath), { recursive: true });
          await context.storageState({ path: statePath });
        }
      }

      const diagnostics = attachBrowserErrorCollector(page!);
      const handle: RoleSessionHandle = {
        role,
        context: context!,
        page: page!,
        diagnostics,
        cleanup: async () => {
          await context!.close();
        },
      };

      activeHandles.push(handle);
      return handle;
    });

    for (const handle of activeHandles) {
      await handle.cleanup().catch(() => {});
    }
  },
});

export { expect };
