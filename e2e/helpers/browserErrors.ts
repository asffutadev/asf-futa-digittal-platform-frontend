/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';

export interface HttpFailureRecord {
  url: string;
  status: number;
  method: string;
}

export interface BrowserErrorReport {
  consoleErrors: string[];
  consoleWarnings: string[];
  pageErrors: string[];
  httpFailures: HttpFailureRecord[];
}

export interface BrowserErrorCollector {
  getReport: () => BrowserErrorReport;
  attachToTestInfo: (testInfo: TestInfo, label?: string) => Promise<void>;
}

/**
 * Attaches listeners to capture browser console errors/warnings,
 * uncaught JS page errors, and failed HTTP responses (>= 400).
 * Never suppresses errors silently.
 */
export function attachBrowserErrorCollector(page: Page): BrowserErrorCollector {
  const consoleErrors: string[] = [];
  const consoleWarnings: string[] = [];
  const pageErrors: string[] = [];
  const httpFailures: HttpFailureRecord[] = [];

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

  page.on('response', (res) => {
    if (res.status() >= 400) {
      httpFailures.push({
        url: res.url(),
        status: res.status(),
        method: res.request().method(),
      });
    }
  });

  return {
    getReport: (): BrowserErrorReport => ({
      consoleErrors: [...consoleErrors],
      consoleWarnings: [...consoleWarnings],
      pageErrors: [...pageErrors],
      httpFailures: [...httpFailures],
    }),
    attachToTestInfo: async (testInfo: TestInfo, label = 'browser-diagnostics.json') => {
      const report = {
        consoleErrors: [...consoleErrors],
        consoleWarnings: [...consoleWarnings],
        pageErrors: [...pageErrors],
        httpFailures: [...httpFailures],
      };
      await testInfo.attach(label, {
        body: Buffer.from(JSON.stringify(report, null, 2), 'utf8'),
        contentType: 'application/json',
      });
    },
  };
}

/**
 * Captures a PNG screenshot into e2e/reports/screenshots/ and optionally
 * attaches it to the Playwright HTML report via testInfo.
 */
export async function captureEvidenceScreenshot(
  page: Page,
  filename: string,
  testInfo?: TestInfo,
  options: { fullPage?: boolean } = {}
): Promise<string> {
  const screenshotsDir = path.resolve(process.cwd(), 'e2e', 'reports', 'screenshots');
  fs.mkdirSync(screenshotsDir, { recursive: true });
  const targetPath = path.join(screenshotsDir, filename.endsWith('.png') ? filename : `${filename}.png`);

  await page.screenshot({
    path: targetPath,
    fullPage: options.fullPage ?? false,
  });

  if (testInfo) {
    await testInfo.attach(filename, {
      path: targetPath,
      contentType: 'image/png',
    });
  }

  return targetPath;
}
