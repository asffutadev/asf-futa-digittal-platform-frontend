/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const DEFAULT_PORT = process.env.DEFAULT_APP_PORT || '3000';
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${DEFAULT_PORT}`;
const CONTAINER_HEADLESS_SHELL = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
const RESOLVED_EXECUTABLE_PATH =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (fs.existsSync(CONTAINER_HEADLESS_SHELL) ? CONTAINER_HEADLESS_SHELL : undefined);

export default defineConfig({
  testDir: './e2e/tests',
  outputDir: './e2e/test-results',

  // Run sequentially by default to avoid resource contention in headless container runtime
  fullyParallel: false,
  workers: process.env.CI ? 1 : 1,
  retries: process.env.CI ? 1 : 0,

  timeout: 90_000,
  expect: {
    timeout: 10_000,
  },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'e2e/reports/html', open: 'never' }],
    ['json', { outputFile: 'e2e/reports/results.json' }],
  ],

  use: {
    baseURL: BASE_URL,
    // Headless is required in the AI Studio container environment (no X11/Wayland display)
    headless: true,
    launchOptions: {
      ...(RESOLVED_EXECUTABLE_PATH ? { executablePath: RESOLVED_EXECUTABLE_PATH } : {}),
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],

  webServer: {
    command: `npm run dev -- --port ${DEFAULT_PORT} --host 0.0.0.0`,
    url: BASE_URL,
    // Reuse the active Vite server already running inside AI Studio Build Mode
    reuseExistingServer: process.env.PLAYWRIGHT_NO_REUSE !== 'true',
    timeout: 60_000,
  },
});
