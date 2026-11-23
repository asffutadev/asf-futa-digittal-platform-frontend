/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { test, expect } from '../fixtures/auth.fixture';
import {
  captureEvidenceScreenshot,
  fetchSanitizedAuthMe,
  getRoleCredentials,
  getRoleEnvVarNames,
  logoutFromMemberPortal,
  navigateToRoute,
  probeReadOnlyApiStatus,
  waitForStablePageRender,
  type SafeApiProbeResult,
  type TestAccountRole,
} from '../helpers';

interface RoleJourneySpec {
  role: TestAccountRole;
  label: string;
  expectAdminAccess: boolean;
  expectedAdminWorkspace?: string;
  expectedDashboardMarkerSelector?: string;
  expectedDashboardMarkerText?: string;
  allowedAdminRoutes: string[];
  deniedAdminRoutes: string[];
  probeOnlyAdminRoutes: string[];
  expectManualAccess: boolean;
  readOnlyAllowedApis: string[];
  readOnlyDeniedApis: string[];
  probeOnlyApis: string[];
}

const ROLE_JOURNEYS: RoleJourneySpec[] = [
  {
    role: 'member',
    label: 'Ordinary Member',
    expectAdminAccess: false,
    allowedAdminRoutes: [],
    deniedAdminRoutes: [
      '/admin/dashboard',
      '/admin/analytics',
      '/admin/fs/students',
      '/admin/content',
      '/admin/governance',
      '/admin/system-health',
    ],
    probeOnlyAdminRoutes: [],
    expectManualAccess: false,
    readOnlyAllowedApis: ['/api/auth/me', '/api/departments', '/api/events', '/api/announcements'],
    readOnlyDeniedApis: [
      '/api/fs/students',
      '/api/fs/admissions/admin',
      '/api/president/analytics',
      '/api/president/governance/requests',
      '/api/content/website/draft',
      '/api/fs/manual/info',
    ],
    probeOnlyApis: ['/api/members', '/api/academic-sessions'],
  },
  {
    role: 'president',
    label: 'President / Executive',
    expectAdminAccess: true,
    expectedAdminWorkspace: 'President / Executive',
    expectedDashboardMarkerSelector: '#asf-admin-app-root',
    expectedDashboardMarkerText: 'Presidential Leadership Workspace',
    allowedAdminRoutes: [
      '/admin/analytics',
      '/admin/governance',
      '/admin/handover',
      '/admin/members',
      '/admin/programs',
    ],
    deniedAdminRoutes: [
      '/admin/fs/students',
      '/admin/fs/admissions',
      '/admin/fs/classes',
      '/admin/fs/teachers',
      '/admin/fs/materials',
      '/admin/system-health',
      '/admin/logs',
      '/admin/system-configuration',
      '/admin/website-content',
    ],
    probeOnlyAdminRoutes: [],
    expectManualAccess: false,
    readOnlyAllowedApis: [
      '/api/auth/me',
      '/api/president/analytics',
      '/api/president/roster',
      '/api/president/governance/requests',
    ],
    readOnlyDeniedApis: ['/api/fs/students', '/api/fs/admissions/admin', '/api/fs/manual/info'],
    probeOnlyApis: ['/api/members', '/api/content/website/draft', '/api/academic-sessions'],
  },
  {
    role: 'vice_president',
    label: 'Vice President / FS Coordinator',
    expectAdminAccess: true,
    expectedAdminWorkspace: 'VP / FS Coordinator',
    expectedDashboardMarkerSelector: '#fs-coordinator-dashboard',
    expectedDashboardMarkerText: 'Fellowship School Command Center',
    allowedAdminRoutes: [
      '/admin/fs/students',
      '/admin/fs/admissions',
      '/admin/fs/classes',
      '/admin/fs/teachers',
      '/admin/fs/materials',
    ],
    deniedAdminRoutes: [
      '/admin/governance',
      '/admin/handover',
      '/admin/leadership',
      '/admin/content',
      '/admin/media',
      '/admin/system-health',
      '/admin/logs',
      '/admin/system-configuration',
      '/admin/analytics',
    ],
    probeOnlyAdminRoutes: [],
    expectManualAccess: true,
    readOnlyAllowedApis: [
      '/api/auth/me',
      '/api/fs/students',
      '/api/fs/admissions/admin',
      '/api/fs/classes',
      '/api/fs/teachers',
      '/api/fs/academic-sessions',
    ],
    readOnlyDeniedApis: [
      '/api/president/analytics',
      '/api/president/governance/requests',
      '/api/content/website/draft',
    ],
    probeOnlyApis: ['/api/fs/manual/info', '/api/members'],
  },
  {
    role: 'publicity',
    label: 'Publicity Coordinator',
    expectAdminAccess: true,
    expectedAdminWorkspace: 'Publicity Coordinator',
    expectedDashboardMarkerSelector: '#publicity-coordinator-workspace',
    expectedDashboardMarkerText: 'PUBLICITY WORKSPACE',
    allowedAdminRoutes: [
      '/admin/content',
      '/admin/events',
      '/admin/media',
      '/admin/website-content',
      '/admin/members',
    ],
    deniedAdminRoutes: [
      '/admin/fs/students',
      '/admin/fs/admissions',
      '/admin/governance',
      '/admin/handover',
      '/admin/leadership',
      '/admin/system-health',
      '/admin/logs',
      '/admin/system-configuration',
      '/admin/analytics',
    ],
    probeOnlyAdminRoutes: [],
    expectManualAccess: false,
    readOnlyAllowedApis: [
      '/api/auth/me',
      '/api/announcements',
      '/api/content/website/draft',
      '/api/events',
      '/api/members',
    ],
    readOnlyDeniedApis: [
      '/api/fs/students',
      '/api/fs/admissions/admin',
      '/api/president/analytics',
      '/api/president/governance/requests',
      '/api/fs/manual/info',
    ],
    probeOnlyApis: [],
  },
  {
    role: 'fs_student',
    label: 'Fellowship School Student',
    expectAdminAccess: false,
    allowedAdminRoutes: [],
    deniedAdminRoutes: [
      '/admin/dashboard',
      '/admin/fs/students',
      '/admin/fs/admissions',
      '/admin/governance',
      '/admin/system-health',
    ],
    probeOnlyAdminRoutes: [],
    expectManualAccess: true,
    readOnlyAllowedApis: ['/api/auth/me', '/api/departments'],
    readOnlyDeniedApis: [
      '/api/fs/students',
      '/api/fs/admissions/admin',
      '/api/president/analytics',
      '/api/president/governance/requests',
      '/api/content/website/draft',
    ],
    probeOnlyApis: ['/api/fs/manual/info', '/api/members'],
  },
  {
    role: 'fs_teacher',
    label: 'Fellowship School Teacher',
    expectAdminAccess: false,
    allowedAdminRoutes: [],
    deniedAdminRoutes: [
      '/admin/dashboard',
      '/admin/fs/students',
      '/admin/fs/teachers',
      '/admin/governance',
      '/admin/system-health',
    ],
    probeOnlyAdminRoutes: [],
    expectManualAccess: true,
    readOnlyAllowedApis: ['/api/auth/me', '/api/departments'],
    readOnlyDeniedApis: [
      '/api/fs/students',
      '/api/fs/admissions/admin',
      '/api/president/analytics',
      '/api/president/governance/requests',
      '/api/content/website/draft',
    ],
    probeOnlyApis: ['/api/fs/manual/info', '/api/members'],
  },
  {
    role: 'tech_admin',
    label: 'Technical Administrator',
    expectAdminAccess: true,
    expectedAdminWorkspace: 'Technical Administrator',
    expectedDashboardMarkerSelector: '#admin-dashboard-screen',
    expectedDashboardMarkerText: 'Technical Administrator',
    allowedAdminRoutes: [
      '/admin/system-health',
      '/admin/logs',
      '/admin/system-configuration',
    ],
    deniedAdminRoutes: [
      '/admin/fs/students',
      '/admin/fs/admissions',
      '/admin/governance',
      '/admin/handover',
      '/admin/leadership',
      '/admin/content',
      '/admin/media',
      '/admin/website-content',
      '/admin/members',
      '/admin/analytics',
    ],
    probeOnlyAdminRoutes: [],
    expectManualAccess: false,
    readOnlyAllowedApis: ['/api/auth/me', '/api/departments'],
    readOnlyDeniedApis: [
      '/api/fs/students',
      '/api/fs/admissions/admin',
      '/api/president/analytics',
      '/api/president/governance/requests',
      '/api/content/website/draft',
      '/api/fs/manual/info',
    ],
    probeOnlyApis: ['/api/academic-sessions', '/api/members'],
  },
];

interface AdminRouteProbeRecord {
  route: string;
  finalPath: string;
  accessDeniedVisible: boolean;
  hasAdminRoot: boolean;
  hasErrorAlert: boolean;
  headingText: string | null;
}

test.describe('Phase 7A: Seven-Role Authentication and Authorization E2E Journeys', () => {
  for (const spec of ROLE_JOURNEYS) {
    test(`${spec.label}: Login, HttpOnly cookie, /api/auth/me claims, dashboard/role authorization, cross-role isolation, persistence, responsive views, and logout`, async ({
      openAuthenticatedRoleSession,
    }, testInfo) => {
      test.setTimeout(120_000);
      const creds = getRoleCredentials(spec.role);
      const envVars = getRoleEnvVarNames(spec.role);

      test.skip(
        !creds,
        `BLOCKED: Explicit credentials not configured (${envVars.emailVar} / ${envVars.passwordVar}).`
      );

      const handle = await openAuthenticatedRoleSession(spec.role);
      const { context, page, diagnostics } = handle;

      try {
        // 1. Verify /home reached & user cache populated
        await expect(page).toHaveURL(/\/home$/);
        await waitForStablePageRender(page, '#hamburger-menu-trigger');
        const cachedUserJson = await page.evaluate(() => localStorage.getItem('asf_user_session'));
        expect(cachedUserJson).not.toBeNull();

        // 2. Verify HttpOnly cookie exists (browser cookie jar contains asf_session and document.cookie omits HttpOnly session)
        const cookies = await context.cookies();
        const sessionCookie = cookies.find((c) => c.name === 'asf_session');
        expect(sessionCookie).toBeTruthy();
        expect(sessionCookie?.httpOnly).toBe(true);

        const docCookieText = await page.evaluate(() => document.cookie);
        expect(docCookieText).not.toContain('asf_session=');

        // 3. Inspect sanitized /api/auth/me claims
        const authMe = await fetchSanitizedAuthMe(page);
        expect(authMe.status).toBe(200);
        expect(authMe.accountStatus?.toLowerCase()).toBe('active');
        expect(authMe.hasAdminDashboardAccess).toBe(spec.expectAdminAccess);

        if (spec.role === 'member') {
          expect(authMe.roles).toEqual(['Member']);
          expect(authMe.dashboards).toEqual([]);
          expect(authMe.executiveOffices).toEqual([]);
          expect(authMe.capabilities).toEqual([]);
        } else if (spec.role === 'president') {
          expect(authMe.hasPresidentAccess).toBe(true);
          expect(authMe.hasVicePresidentAccess).toBe(false);
          expect(authMe.hasPublicityAccess).toBe(false);
          expect(authMe.hasTechnicalHeadAccess).toBe(false);
        } else if (spec.role === 'vice_president') {
          expect(authMe.hasVicePresidentAccess).toBe(true);
          expect(authMe.hasPresidentAccess).toBe(false);
          expect(authMe.hasPublicityAccess).toBe(false);
          expect(authMe.hasTechnicalHeadAccess).toBe(false);
        } else if (spec.role === 'publicity') {
          expect(authMe.hasPublicityAccess).toBe(true);
          expect(authMe.hasPresidentAccess).toBe(false);
          expect(authMe.hasVicePresidentAccess).toBe(false);
          expect(authMe.hasTechnicalHeadAccess).toBe(false);
        } else if (spec.role === 'tech_admin') {
          expect(authMe.hasTechnicalHeadAccess).toBe(true);
          expect(authMe.dashboards).toEqual([]);
          expect(authMe.executiveOffices).toEqual([]);
        } else if (spec.role === 'fs_student' || spec.role === 'fs_teacher') {
          expect(authMe.roles).toEqual(['Member']);
          expect(authMe.dashboards).toEqual([]);
          expect(authMe.executiveOffices).toEqual([]);
          expect(authMe.capabilities).toEqual([]);
        }

        // 4. Reload /home and confirm /api/auth/me re-verifies session cleanly
        const meResponsePromise = page.waitForResponse(
          (res) => res.url().includes('/api/auth/me') && res.request().method() === 'GET'
        );
        await page.reload({ waitUntil: 'domcontentloaded' });
        const meResponse = await meResponsePromise;
        expect(meResponse.status()).toBe(200);
        await waitForStablePageRender(page, '#hamburger-menu-trigger');

        // 5. Verify non-localStorage reliance: clearing localStorage and reloading restores session from HttpOnly cookie
        await page.evaluate(() => localStorage.removeItem('asf_user_session'));
        const meAfterStorageWipe = page.waitForResponse(
          (res) => res.url().includes('/api/auth/me') && res.request().method() === 'GET'
        );
        await page.reload({ waitUntil: 'domcontentloaded' });
        expect((await meAfterStorageWipe).status()).toBe(200);
        await expect(page).toHaveURL(/\/home$/);
        await waitForStablePageRender(page, '#hamburger-menu-trigger');

        // 6. Verify NavigationDrawer admin portal exposure matches role authorization
        await page.locator('#hamburger-menu-trigger').click();
        await waitForStablePageRender(page, '#drawer-panel');
        const adminShortcutCount = await page.locator('#drawer-admin-shortcut-btn').count();
        expect(adminShortcutCount).toBe(spec.expectAdminAccess ? 1 : 0);
        await page.locator('#drawer-close-btn').click();
        await expect(page.locator('#drawer-panel')).toHaveCount(0);

        // Capture desktop & mobile /home screenshots and layout metrics
        await page.setViewportSize({ width: 1280, height: 800 });
        await captureEvidenceScreenshot(page, `phase7a-${spec.role}-home-desktop.png`, testInfo);
        await page.setViewportSize({ width: 390, height: 844 });
        const homeMobileLayout = await page.evaluate(() => ({
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
          overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
        }));
        expect(homeMobileLayout.overflowPx).toBe(0);
        await captureEvidenceScreenshot(page, `phase7a-${spec.role}-home-mobile.png`, testInfo);
        await page.setViewportSize({ width: 1280, height: 800 });

        // 7. Inspect /profile safely (read-only)
        await navigateToRoute(page, '/profile', '#profile-screen');
        await expect(page).toHaveURL(/\/profile$/);

        // 8. Check Foundational School member portal & manual access authorization (GET /api/fs/manual)
        await navigateToRoute(page, '/fs', '#fs-home-screen');
        await navigateToRoute(page, '/fs/materials', '#fs-materials-screen');
        const fsMaterialsText = (await page.locator('#fs-materials-screen').textContent()) || '';
        expect(fsMaterialsText).not.toContain('GET /api/fs/manual');
        expect(fsMaterialsText).toContain(
          'Access to FS materials is verified securely using your enrollment or teaching assignment.'
        );
        if (spec.role === 'fs_student' || spec.role === 'fs_teacher') {
          await captureEvidenceScreenshot(page, `phase7a-${spec.role}-fs-materials-desktop.png`, testInfo);
          await page.setViewportSize({ width: 390, height: 844 });
          await captureEvidenceScreenshot(page, `phase7a-${spec.role}-fs-materials-mobile.png`, testInfo);
          await page.setViewportSize({ width: 1280, height: 800 });
        }

        const manualStreamPromise = page.waitForResponse(
          (res) => res.url().includes('/api/fs/manual') && !res.url().includes('/info') && res.request().method() === 'GET'
        );
        await page.locator('#fs-open-official-pdf-btn').click();
        const manualStreamRes = await manualStreamPromise;
        const manualStreamStatus = manualStreamRes.status();
        let manualStreamCode: string | null = null;
        try {
          const json = await manualStreamRes.json();
          manualStreamCode = json?.error?.code || json?.code || null;
        } catch {
          // non-JSON or binary response
        }

        let fsMaterialsOutcomePath: string;
        if (spec.expectManualAccess) {
          // Authorized FS roles pass 403 and hit 404 MANUAL_NOT_FOUND (no PDF uploaded yet on Render)
          expect([200, 404]).toContain(manualStreamStatus);
          if (manualStreamStatus === 404) {
            await expect(page.getByRole('alert')).toContainText(
              'Fellowship School manual PDF has not been uploaded'
            );
          }
          fsMaterialsOutcomePath = new URL(page.url()).pathname;
          expect(fsMaterialsOutcomePath).toBe('/fs/materials');
        } else {
          // Unauthorized members get 403 MANUAL_ACCESS_DENIED and are redirected to /fs/restricted
          expect(manualStreamStatus).toBe(403);
          await page.waitForURL('**/fs/restricted', { timeout: 10_000 });
          await waitForStablePageRender(page, '#fs-restricted-screen');
          fsMaterialsOutcomePath = new URL(page.url()).pathname;
        }

        // 9. Backend read-only authorization probes
        const apiProbeResults: Record<string, SafeApiProbeResult> = {};
        for (const allowedPath of spec.readOnlyAllowedApis) {
          const probe = await probeReadOnlyApiStatus(page, allowedPath);
          apiProbeResults[allowedPath] = probe;
          expect(probe.status, `Expected 200 on ${allowedPath} for ${spec.role}`).toBe(200);
        }
        for (const deniedPath of spec.readOnlyDeniedApis) {
          const probe = await probeReadOnlyApiStatus(page, deniedPath);
          apiProbeResults[deniedPath] = probe;
          expect([401, 403], `Expected 401/403 on ${deniedPath} for ${spec.role}`).toContain(probe.status);
        }
        for (const probePath of spec.probeOnlyApis) {
          const probe = await probeReadOnlyApiStatus(page, probePath);
          apiProbeResults[probePath] = probe;
          if (probePath === '/api/fs/manual/info' && spec.expectManualAccess) {
            expect([200, 404]).toContain(probe.status);
          }
        }

        // 9b. Verify backend field-level directory privacy scoping on GET /api/members?page=1&limit=2 (keys only, zero PII logging)
        const membersDirectoryProbe = await page.evaluate(async () => {
          const res = await fetch('/api/members?page=1&limit=2', { credentials: 'include' });
          const json = await res.json().catch(() => null);
          const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
          const keys = list.length > 0 && list[0] && typeof list[0] === 'object' ? Object.keys(list[0]).sort() : [];
          return { status: res.status, count: list.length, keys };
        });
        expect(membersDirectoryProbe.status).toBe(200);
        if (membersDirectoryProbe.count > 0) {
          const isElevatedDirectoryRole = spec.role === 'president' || spec.role === 'publicity';
          if (isElevatedDirectoryRole) {
            expect(membersDirectoryProbe.keys).toContain('email');
          } else {
            expect(membersDirectoryProbe.keys).not.toContain('email');
            expect(membersDirectoryProbe.keys).not.toContain('phoneNumber');
            expect(membersDirectoryProbe.keys).not.toContain('accountStatus');
          }
        }

        // 10. Admin workspace, sidebar nav items, multi-viewport responsiveness, data fidelity, and cross-role route guards
        let adminSidebarItems: string[] = [];
        let adminMobileLayout: { clientWidth: number; scrollWidth: number; overflowPx: number } | null = null;
        const adminResponsiveMatrix: Array<{
          width: number;
          height: number;
          clientWidth: number;
          scrollWidth: number;
          overflowPx: number;
          backBtnVisible: boolean;
          backBtnWithinViewport: boolean;
        }> = [];
        const allowedRouteResults: AdminRouteProbeRecord[] = [];
        const deniedRouteResults: AdminRouteProbeRecord[] = [];
        const probeOnlyRouteResults: AdminRouteProbeRecord[] = [];

        if (spec.expectAdminAccess) {
          await page.goto('/admin/dashboard', { waitUntil: 'domcontentloaded' });
          await waitForStablePageRender(page, '#asf-admin-app-root');
          await expect(page).toHaveURL(/\/admin\/dashboard/);

          if (spec.expectedAdminWorkspace) {
            await expect(page.locator('#asf-admin-app-root')).toContainText(spec.expectedAdminWorkspace);
          }
          if (spec.expectedDashboardMarkerSelector) {
            await waitForStablePageRender(page, spec.expectedDashboardMarkerSelector);
          }
          if (spec.expectedDashboardMarkerText) {
            await expect(page.locator('#asf-admin-app-root')).toContainText(
              spec.expectedDashboardMarkerText
            );
          }

          adminSidebarItems = await page
            .locator('aside[aria-label="Administrative navigation"] nav button')
            .allTextContents();
          adminSidebarItems = adminSidebarItems.map((t) => t.trim()).filter(Boolean);

          if (spec.role === 'president') {
            await expect(page.locator('#president-portal-workspace')).toContainText('Active Student', { timeout: 15_000 });
            await expect(page.locator('#president-portal-workspace')).not.toContainText('0 active · 100 other standing');
            await expect(page.locator('#president-portal-workspace')).not.toContainText('Unspecified');
          }

          if (spec.role === 'vice_president') {
            await expect(page.locator('#fs-coordinator-dashboard')).toContainText('Enrolled FS Students', { timeout: 15_000 });
            const fsDashText = (await page.locator('#fs-coordinator-dashboard').textContent()) || '';
            expect(fsDashText).not.toContain('GET /api/fs/admissions/admin');
            expect(fsDashText).not.toContain('GET /api/fs/students');
            expect(fsDashText).not.toContain('POST /api/fs/manual');
          }

          if (spec.role === 'tech_admin') {
            await expect(page.locator('#tech-admin-telemetry-status')).toContainText('Unavailable (Not Configured)', {
              timeout: 15_000,
            });
            const techDashText = (await page.locator('#admin-dashboard-screen').textContent()) || '';
            expect(techDashText).toContain('technical_head');
            expect(techDashText).not.toContain('Registered Members');
            expect(techDashText).not.toContain('Published Content');
            expect(techDashText).not.toContain('Pending Review');
            expect(techDashText).not.toContain('Biblical Foundations of Covenant Unions');
          }

          if (spec.role === 'publicity') {
            await expect(page.locator('#publicity-published-count')).not.toHaveText('—', { timeout: 15_000 });
            await expect(page.locator('#publicity-dashboard-error')).toHaveCount(0);
            const liveAnnStats = await page.evaluate(async () => {
              const res = await fetch('/api/announcements', { credentials: 'include' });
              const json = await res.json().catch(() => null);
              const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
              const publishedCount = list.filter(
                (item: { status?: string }) => String(item?.status || '').toLowerCase() === 'published'
              ).length;
              const hasSeededTitle = list.some(
                (item: { title?: string }) => item?.title === 'Semester Prayer Retreat Announcement'
              );
              return { status: res.status, total: list.length, publishedCount, hasSeededTitle };
            });
            expect(liveAnnStats.status).toBe(200);
            await expect(page.locator('#publicity-published-count')).toHaveText(String(liveAnnStats.publishedCount));
            if (!liveAnnStats.hasSeededTitle) {
              const pubDashText = (await page.locator('#publicity-coordinator-workspace').textContent()) || '';
              expect(pubDashText).not.toContain('Semester Prayer Retreat Announcement');
            }
          }

          // Desktop & Mobile screenshots of Admin Dashboard + 5-viewport responsive layout & #back-to-member-app-btn bounds check
          const ADMIN_VIEWPORTS = [
            { width: 375, height: 812 },
            { width: 390, height: 844 },
            { width: 430, height: 932 },
            { width: 768, height: 1024 },
            { width: 1280, height: 800 },
          ];
          for (const vp of ADMIN_VIEWPORTS) {
            await page.setViewportSize(vp);
            const metrics = await page.evaluate(() => {
              const btn = document.getElementById('back-to-member-app-btn');
              const rect = btn ? btn.getBoundingClientRect() : null;
              return {
                clientWidth: document.documentElement.clientWidth,
                scrollWidth: document.documentElement.scrollWidth,
                overflowPx: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
                backBtnVisible: Boolean(btn && rect && rect.width > 0 && rect.height > 0),
                backBtnWithinViewport: Boolean(
                  rect && rect.left >= 0 && rect.right <= document.documentElement.clientWidth + 1
                ),
              };
            });
            adminResponsiveMatrix.push({ width: vp.width, height: vp.height, ...metrics });
            expect(
              metrics.scrollWidth,
              `Horizontal overflow on ${spec.role} admin dashboard at ${vp.width}x${vp.height}`
            ).toBeLessThanOrEqual(metrics.clientWidth);
            expect(
              metrics.backBtnVisible,
              `#back-to-member-app-btn not visible on ${spec.role} at ${vp.width}x${vp.height}`
            ).toBe(true);
            expect(
              metrics.backBtnWithinViewport,
              `#back-to-member-app-btn clipped outside viewport on ${spec.role} at ${vp.width}x${vp.height}`
            ).toBe(true);

            if (vp.width === 375) {
              await captureEvidenceScreenshot(page, `phase7a-${spec.role}-admin-mobile-375.png`, testInfo);
            } else if (vp.width === 390) {
              adminMobileLayout = {
                clientWidth: metrics.clientWidth,
                scrollWidth: metrics.scrollWidth,
                overflowPx: metrics.overflowPx,
              };
              await captureEvidenceScreenshot(page, `phase7a-${spec.role}-admin-mobile.png`, testInfo);
            } else if (vp.width === 1280) {
              await captureEvidenceScreenshot(page, `phase7a-${spec.role}-admin-desktop.png`, testInfo);
            }
          }

          // Verify allowed routes for this admin role render without #admin-access-denied-screen
          for (const route of spec.allowedAdminRoutes) {
            const academicSessionsRequests: number[] = [];
            const onResp = (res: import('@playwright/test').Response) => {
              try {
                if (new URL(res.url()).pathname === '/api/academic-sessions' && res.request().method() === 'GET') {
                  academicSessionsRequests.push(res.status());
                }
              } catch {
                // ignore malformed URL
              }
            };
            page.on('response', onResp);

            await page.goto(route, { waitUntil: 'domcontentloaded' });
            await waitForStablePageRender(page, '#asf-admin-app-root');

            if (spec.role === 'vice_president' && route === '/admin/fs/admissions') {
              await waitForStablePageRender(page, '#fs-admissions-screen');
              const classesSummary = await page.evaluate(async () => {
                const res = await fetch('/api/fs/classes', { credentials: 'include' });
                const json = await res.json().catch(() => null);
                const list = Array.isArray(json?.data)
                  ? json.data
                  : Array.isArray(json?.classes)
                  ? json.classes
                  : Array.isArray(json)
                  ? json
                  : [];
                const activeCount = list.filter((c: { isActive?: unknown; status?: unknown }) => {
                  if (typeof c?.isActive === 'boolean') return c.isActive;
                  return String(c?.status || '').trim().toLowerCase() === 'active';
                }).length;
                const archivedCount = list.filter(
                  (c: { status?: unknown }) => String(c?.status || '').trim().toLowerCase() === 'archived'
                ).length;
                const hasTeachersArchived = list.some(
                  (c: { name?: string }) => c?.name === 'Teachers Class 1794817645826'
                );
                return { status: res.status, total: list.length, activeCount, archivedCount, hasTeachersArchived };
              });
              expect(classesSummary.status).toBe(200);
              expect(classesSummary.activeCount).toBeGreaterThan(0);

              // Read-only dropdown check: open a Pending admission dossier if one exists and close without submitting
              await page.locator('#fs-admissions-status-filter').selectOption('Pending');
              await page.waitForTimeout(400);
              const pendingCardCount = await page.locator('[id^="fs-admission-card-"]').count();
              if (pendingCardCount > 0) {
                await page.locator('[id^="fs-admission-card-"]').first().click();
                await waitForStablePageRender(page, '#fs-application-dossier-modal');
                const optionTexts = await page.locator('#fs-assigned-class-id-select option').allTextContents();
                expect(optionTexts.length).toBe(classesSummary.activeCount + 1);
                expect(optionTexts.join(' | ')).not.toContain('Teachers Class 1794817645826');
                await page.locator('#fs-dossier-close-btn').click();
                await expect(page.locator('#fs-application-dossier-modal')).toHaveCount(0);
              }
            }

            if (spec.role === 'president' && route === '/admin/analytics') {
              await waitForStablePageRender(page, '#president-analytics-screen');
              await expect(page.locator('#analytics-total-members')).not.toHaveText('0', { timeout: 15_000 });
              const analyticsText = (await page.locator('#president-analytics-screen').textContent()) || '';
              expect(analyticsText).not.toContain('Unspecified');
              expect(analyticsText).toContain('Bible Study');
              expect(analyticsText).toContain('Active Student');
              expect(academicSessionsRequests).toEqual([]);
              await page.setViewportSize({ width: 1280, height: 800 });
              await captureEvidenceScreenshot(page, 'phase7a-president-analytics-desktop.png', testInfo);
              await page.setViewportSize({ width: 390, height: 844 });
              await captureEvidenceScreenshot(page, 'phase7a-president-analytics-mobile.png', testInfo);
              await page.setViewportSize({ width: 1280, height: 800 });
            }

            page.off('response', onResp);

            const accessDeniedVisible = await page
              .locator('#admin-access-denied-screen')
              .isVisible()
              .catch(() => false);
            const headingText = (
              await page.locator('#asf-admin-app-root h1, #asf-admin-app-root h2').first().textContent().catch(() => null)
            )?.trim() || null;

            expect(accessDeniedVisible, `Expected ${route} to be allowed for ${spec.role}`).toBe(false);
            allowedRouteResults.push({
              route,
              finalPath: new URL(page.url()).pathname,
              accessDeniedVisible,
              hasAdminRoot: true,
              hasErrorAlert: false,
              headingText,
            });
          }

          // Verify cross-role denied routes show #admin-access-denied-screen
          for (const route of spec.deniedAdminRoutes) {
            await page.goto(route, { waitUntil: 'domcontentloaded' });
            await waitForStablePageRender(page, '#asf-admin-app-root');
            const accessDeniedVisible = await page
              .locator('#admin-access-denied-screen')
              .isVisible()
              .catch(() => false);
            const headingText = (
              await page.locator('#asf-admin-app-root h1, #asf-admin-app-root h2').first().textContent().catch(() => null)
            )?.trim() || null;

            expect(accessDeniedVisible, `Expected ${route} to render #admin-access-denied-screen for ${spec.role}`).toBe(
              true
            );
            deniedRouteResults.push({
              route,
              finalPath: new URL(page.url()).pathname,
              accessDeniedVisible,
              hasAdminRoot: true,
              hasErrorAlert: false,
              headingText,
            });
          }

          // Probe routes with known frontend guard gaps/discrepancies and record exact DOM state
          for (const route of spec.probeOnlyAdminRoutes) {
            await page.goto(route, { waitUntil: 'domcontentloaded' });
            await waitForStablePageRender(page, '#asf-admin-app-root');
            // Allow transient backend call on unguarded page to settle briefly
            await page.waitForTimeout(600);
            const accessDeniedVisible = await page
              .locator('#admin-access-denied-screen')
              .isVisible()
              .catch(() => false);
            const hasErrorAlert = (await page.locator('[role="alert"]').count()) > 0;
            const headingText = (
              await page.locator('#asf-admin-app-root h1, #asf-admin-app-root h2').first().textContent().catch(() => null)
            )?.trim() || null;

            probeOnlyRouteResults.push({
              route,
              finalPath: new URL(page.url()).pathname,
              accessDeniedVisible,
              hasAdminRoot: true,
              hasErrorAlert,
              headingText,
            });
          }

          // Return to member shell before logout
          await navigateToRoute(page, '/home', '#hamburger-menu-trigger');
        } else {
          // Non-admin roles must be redirected away from ALL /admin/* routes back to /home
          for (const route of spec.deniedAdminRoutes) {
            await page.goto(route, { waitUntil: 'domcontentloaded' });
            await expect(page).toHaveURL(/\/home$/, { timeout: 15_000 });
            await waitForStablePageRender(page, '#hamburger-menu-trigger');
            await expect(page.locator('#asf-admin-app-root')).toHaveCount(0);
            deniedRouteResults.push({
              route,
              finalPath: new URL(page.url()).pathname,
              accessDeniedVisible: false,
              hasAdminRoot: false,
              hasErrorAlert: false,
              headingText: null,
            });
          }
        }

        // 11. Real UI logout flow + post-logout protection across protected routes & browser Back button
        const logoutRequestPromise = page.waitForResponse(
          (res) => res.url().includes('/api/auth/logout') && res.request().method() === 'POST'
        );
        await logoutFromMemberPortal(page);
        const logoutResponse = await logoutRequestPromise;
        expect([200, 204]).toContain(logoutResponse.status());

        const postLogoutStorage = await page.evaluate(() => ({
          userSession: localStorage.getItem('asf_user_session'),
          authToken: localStorage.getItem('asf_auth_token'),
        }));
        expect(postLogoutStorage.userSession).toBeNull();
        expect(postLogoutStorage.authToken).toBeNull();

        const postLogoutMe = await probeReadOnlyApiStatus(page, '/api/auth/me');
        expect(postLogoutMe.status).toBe(401);

        // Revisit member home and protected dashboard after logout
        await page.goto('/home', { waitUntil: 'domcontentloaded' });
        await expect(page).toHaveURL((url) => url.pathname === '/');
        await expect(page.locator('#hamburger-menu-trigger')).toHaveCount(0);

        const protectedDashboardToRevisit = spec.expectAdminAccess
          ? '/admin/dashboard'
          : '/fs/materials';
        const expectedProtectedRedirectPath = spec.expectAdminAccess ? '/sign-in' : '/';
        await page.goto(protectedDashboardToRevisit, { waitUntil: 'domcontentloaded' });
        await expect(page).toHaveURL((url) => url.pathname === expectedProtectedRedirectPath);
        await expect(page.locator('#asf-admin-app-root')).toHaveCount(0);
        await expect(page.locator('#fs-materials-screen')).toHaveCount(0);

        await page.goBack();
        await expect(page.locator('#hamburger-menu-trigger')).toHaveCount(0);
        await expect(page.locator('#asf-admin-app-root')).toHaveCount(0);

        // 12. For President, verify post-redirect sign-in restoration: /admin/analytics -> /sign-in -> sign in -> lands on /admin/analytics -> logout cleanly
        if (spec.role === 'president' && creds) {
          await page.goto('/admin/analytics', { waitUntil: 'domcontentloaded' });
          await waitForStablePageRender(page, '#signin-form');
          await expect(page).toHaveURL((url) => url.pathname === '/sign-in');

          await page.getByLabel('Email Address', { exact: true }).fill(creds.email);
          await page.getByLabel('Password', { exact: true }).fill(creds.password);
          await page.getByRole('button', { name: 'Sign In', exact: true }).click();

          await page.waitForURL('**/admin/analytics', { timeout: 20_000 });
          await waitForStablePageRender(page, '#president-analytics-screen');
          await expect(page).toHaveURL(/\/admin\/analytics$/);

          await navigateToRoute(page, '/home', '#hamburger-menu-trigger');
          await logoutFromMemberPortal(page);
          const restoredLogoutMe = await probeReadOnlyApiStatus(page, '/api/auth/me');
          expect(restoredLogoutMe.status).toBe(401);
        }

        await testInfo.attach(`${spec.role}-phase7a-verification.json`, {
          body: Buffer.from(
            JSON.stringify(
              {
                role: spec.role,
                label: spec.label,
                authMe,
                membersDirectoryKeys: membersDirectoryProbe,
                homeMobileLayout,
                adminMobileLayout,
                adminResponsiveMatrix,
                adminSidebarItems,
                fsManualCheck: {
                  status: manualStreamStatus,
                  code: manualStreamCode,
                  outcomePath: fsMaterialsOutcomePath,
                },
                apiProbeResults,
                allowedRouteResults,
                deniedRouteResults,
                probeOnlyRouteResults,
                postLogoutMeStatus: postLogoutMe.status,
              },
              null,
              2
            ),
            'utf8'
          ),
          contentType: 'application/json',
        });
        await diagnostics.attachToTestInfo(testInfo, `${spec.role}-diagnostics.json`);
        expect(diagnostics.getReport().pageErrors).toEqual([]);
      } finally {
        await handle.cleanup();
      }
    });
  }
});
