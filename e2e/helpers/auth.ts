/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';
import { waitForStablePageRender } from './navigation';

export interface ExplicitTestCredentials {
  email: string;
  password: string;
}

export type TestAccountRole =
  | 'member'
  | 'president'
  | 'vice_president'
  | 'publicity'
  | 'fs_student'
  | 'fs_teacher'
  | 'tech_admin';

export const ALL_TEST_ACCOUNT_ROLES: TestAccountRole[] = [
  'member',
  'president',
  'vice_president',
  'publicity',
  'fs_student',
  'fs_teacher',
  'tech_admin',
];

const ROLE_ENV_VARS: Record<
  TestAccountRole,
  { emailVar: string; passwordVar: string; legacyEmailVar?: string; legacyPasswordVar?: string }
> = {
  member: {
    emailVar: 'E2E_MEMBER_EMAIL',
    passwordVar: 'E2E_MEMBER_PASSWORD',
    legacyEmailVar: 'E2E_TEST_MEMBER_EMAIL',
    legacyPasswordVar: 'E2E_TEST_MEMBER_PASSWORD',
  },
  president: {
    emailVar: 'E2E_PRESIDENT_EMAIL',
    passwordVar: 'E2E_PRESIDENT_PASSWORD',
    legacyEmailVar: 'E2E_TEST_PRESIDENT_EMAIL',
    legacyPasswordVar: 'E2E_TEST_PRESIDENT_PASSWORD',
  },
  vice_president: {
    emailVar: 'E2E_VP_FS_EMAIL',
    passwordVar: 'E2E_VP_FS_PASSWORD',
    legacyEmailVar: 'E2E_TEST_VP_EMAIL',
    legacyPasswordVar: 'E2E_TEST_VP_PASSWORD',
  },
  publicity: {
    emailVar: 'E2E_PUBLICITY_EMAIL',
    passwordVar: 'E2E_PUBLICITY_PASSWORD',
    legacyEmailVar: 'E2E_TEST_PUBLICITY_EMAIL',
    legacyPasswordVar: 'E2E_TEST_PUBLICITY_PASSWORD',
  },
  fs_student: {
    emailVar: 'E2E_FS_STUDENT_EMAIL',
    passwordVar: 'E2E_FS_STUDENT_PASSWORD',
    legacyEmailVar: 'E2E_TEST_FS_STUDENT_EMAIL',
    legacyPasswordVar: 'E2E_TEST_FS_STUDENT_PASSWORD',
  },
  fs_teacher: {
    emailVar: 'E2E_FS_TEACHER_EMAIL',
    passwordVar: 'E2E_FS_TEACHER_PASSWORD',
    legacyEmailVar: 'E2E_TEST_FS_TEACHER_EMAIL',
    legacyPasswordVar: 'E2E_TEST_FS_TEACHER_PASSWORD',
  },
  tech_admin: {
    emailVar: 'E2E_TECH_ADMIN_EMAIL',
    passwordVar: 'E2E_TECH_ADMIN_PASSWORD',
    legacyEmailVar: 'E2E_TEST_TECH_ADMIN_EMAIL',
    legacyPasswordVar: 'E2E_TEST_TECH_ADMIN_PASSWORD',
  },
};

export interface RoleCredentialReadiness {
  role: TestAccountRole;
  emailVar: string;
  passwordVar: string;
  fallbackUsed: boolean;
  configured: boolean;
}

export interface SuppliedAccountReadiness {
  emailVar: 'E2E_TEST_EMAIL';
  passwordVar: 'E2E_TEST_PASSWORD';
  emailConfigured: boolean;
  passwordConfigured: boolean;
  configured: boolean;
}

export function getRoleEnvVarNames(role: TestAccountRole): { emailVar: string; passwordVar: string } {
  return { emailVar: ROLE_ENV_VARS[role].emailVar, passwordVar: ROLE_ENV_VARS[role].passwordVar };
}

/**
 * Reads runtime-supplied dedicated test credentials from E2E_TEST_EMAIL / E2E_TEST_PASSWORD
 * without assuming any role prior to backend /api/auth/me confirmation.
 */
export function getConfiguredTestCredentials(): ExplicitTestCredentials | null {
  const email = process.env.E2E_TEST_EMAIL?.trim();
  const password = process.env.E2E_TEST_PASSWORD;

  if (!email || !password) {
    return null;
  }

  return { email, password };
}

/**
 * Returns sanitized readiness flags for E2E_TEST_EMAIL and E2E_TEST_PASSWORD.
 */
export function getSuppliedAccountReadiness(): SuppliedAccountReadiness {
  const emailConfigured = Boolean(process.env.E2E_TEST_EMAIL?.trim());
  const passwordConfigured = Boolean(process.env.E2E_TEST_PASSWORD);
  return {
    emailVar: 'E2E_TEST_EMAIL',
    passwordVar: 'E2E_TEST_PASSWORD',
    emailConfigured,
    passwordConfigured,
    configured: emailConfigured && passwordConfigured,
  };
}

/**
 * Reads explicit role-scoped credentials from environment variables.
 * Never infers role from E2E_TEST_EMAIL/E2E_TEST_PASSWORD and never fabricates accounts.
 */
export function getRoleCredentials(role: TestAccountRole): ExplicitTestCredentials | null {
  const mapping = ROLE_ENV_VARS[role];
  const email = process.env[mapping.emailVar]?.trim();
  const password = process.env[mapping.passwordVar];

  if (email && password) {
    return { email, password };
  }

  if (mapping.legacyEmailVar && mapping.legacyPasswordVar) {
    const legacyEmail = process.env[mapping.legacyEmailVar]?.trim();
    const legacyPassword = process.env[mapping.legacyPasswordVar];
    if (legacyEmail && legacyPassword) {
      return { email: legacyEmail, password: legacyPassword };
    }
  }

  return null;
}

/**
 * Returns sanitized credential readiness booleans without exposing any credential strings.
 */
export function getRoleReadinessSummary(): RoleCredentialReadiness[] {
  return ALL_TEST_ACCOUNT_ROLES.map((role) => {
    const { emailVar, passwordVar, legacyEmailVar, legacyPasswordVar } = ROLE_ENV_VARS[role];
    const directConfigured = Boolean(process.env[emailVar]?.trim() && process.env[passwordVar]);
    const fallbackConfigured =
      !directConfigured &&
      Boolean(legacyEmailVar && legacyPasswordVar && process.env[legacyEmailVar]?.trim() && process.env[legacyPasswordVar]);
    return {
      role,
      emailVar,
      passwordVar,
      fallbackUsed: fallbackConfigured,
      configured: directConfigured || fallbackConfigured,
    };
  });
}

/**
 * Returns the gitignored Playwright storageState file path for a test role.
 */
export function getAuthStateFilePath(role: TestAccountRole): string {
  return path.resolve(process.cwd(), 'e2e', '.auth', `${role}.json`);
}

/**
 * Ensures e2e/.auth exists and removes any saved storageState file for a role.
 */
export function clearAuthStateFile(role: TestAccountRole): void {
  const target = getAuthStateFilePath(role);
  if (fs.existsSync(target)) {
    fs.unlinkSync(target);
  }
}

/**
 * Signs in through the real /sign-in UI using explicitly supplied test credentials.
 */
export async function loginWithCredentials(
  page: Page,
  credentials: ExplicitTestCredentials
): Promise<void> {
  if (!credentials.email || !credentials.password) {
    throw new Error('Explicit test credentials (email and password) are required for loginWithCredentials().');
  }

  await page.goto('/sign-in', { waitUntil: 'domcontentloaded' });
  await waitForStablePageRender(page, '#signin-form');

  await page.getByLabel('Email Address', { exact: true }).fill(credentials.email);
  await page.getByLabel('Password', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();

  // Expect navigation to /home on valid credentials, or fail with visible error text if rejected
  const outcome: { ok: true } | { ok: false; message: string } = await Promise.race([
    page.waitForURL('**/home', { timeout: 20_000 }).then(() => ({ ok: true as const })),
    page
      .locator('#signin-error-msg')
      .waitFor({ state: 'visible', timeout: 20_000 })
      .then(async () => ({
        ok: false as const,
        message: (await page.locator('#signin-error-msg').textContent())?.trim() || 'Unknown login error',
      })),
  ]);

  if (!outcome.ok && 'message' in outcome) {
    throw new Error(`Sign-in failed with visible UI error: ${outcome.message}`);
  }
}

/**
 * Authenticates via /sign-in UI using explicit environment credentials for the requested role.
 * Throws immediately with clear variable names if credentials are missing.
 */
export async function loginAsRole(page: Page, role: TestAccountRole): Promise<void> {
  const credentials = getRoleCredentials(role);
  if (!credentials) {
    const { emailVar, passwordVar } = ROLE_ENV_VARS[role];
    throw new Error(
      `Missing explicit test credentials for role "${role}". Configure ${emailVar} and ${passwordVar}.`
    );
  }

  await loginWithCredentials(page, credentials);
}

/**
 * Logs out from the authenticated member shell via the NavigationDrawer.
 */
export async function logoutFromMemberPortal(page: Page): Promise<void> {
  const menuTrigger = page.getByRole('button', { name: 'Open navigation drawer' });
  await expect(menuTrigger).toBeVisible();
  await menuTrigger.click();

  const logoutTrigger = page.getByRole('button', { name: 'Log Out' });
  await expect(logoutTrigger).toBeVisible();
  await logoutTrigger.click();

  const confirmButton = page.locator('#drawer-logout-confirm');
  await expect(confirmButton).toBeVisible();

  const logoutResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/api/auth/logout') && res.request().method() === 'POST',
    { timeout: 15_000 }
  );

  await confirmButton.click();

  const logoutResponse = await logoutResponsePromise;
  expect([200, 204]).toContain(logoutResponse.status());

  await page.waitForURL((url) => url.pathname === '/', { timeout: 15_000 });
}

export interface RegistrationFormInput {
  name?: string;
  email?: string;
  gender?: 'Male' | 'Female' | '';
  password?: string;
  departmentId?: string;
  level?: string;
  programDurationYears?: 4 | 5;
  phoneNumber?: string;
  subgroup?: string;
}

/**
 * Populates registration form inputs via their real UI labels/IDs without submitting.
 */
export async function fillRegistrationForm(
  page: Page,
  input: RegistrationFormInput
): Promise<void> {
  if (input.name !== undefined) {
    await page.locator('#register-name-input').fill(input.name);
  }
  if (input.email !== undefined) {
    await page.locator('#register-email-input').fill(input.email);
  }
  if (input.gender !== undefined) {
    await page.locator('#register-gender-input').selectOption(input.gender);
  }
  if (input.password !== undefined) {
    await page.locator('#register-password-input').fill(input.password);
  }
  if (input.level !== undefined) {
    await page.locator('#register-level-input').selectOption(input.level);
  }
  if (input.programDurationYears !== undefined) {
    const durationSelect = page.locator('#register-duration-input');
    if (await durationSelect.isVisible()) {
      await durationSelect.selectOption(String(input.programDurationYears));
    }
  }
  if (input.departmentId !== undefined) {
    await page.locator('#register-dept-input').selectOption(input.departmentId);
  }
  if (input.phoneNumber !== undefined) {
    await page.locator('#register-phone-input').fill(input.phoneNumber);
  }
  if (input.subgroup !== undefined) {
    await page.locator('#register-subgroup-input').selectOption(input.subgroup);
  }
}

export interface SafeApiProbeResult {
  endpoint: string;
  status: number;
  ok: boolean;
  contentType: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  itemCount: number | null;
}

/**
 * Safely probes a read-only GET API endpoint through the Playwright page context
 * (using the browser session cookie jar) and returns sanitized status/shape metadata
 * without exposing PII or sensitive payloads in logs or attachments.
 */
export async function probeReadOnlyApiStatus(
  page: Page,
  apiPath: string
): Promise<SafeApiProbeResult> {
  const normalizedPath = apiPath.startsWith('/api')
    ? apiPath
    : `/api${apiPath.startsWith('/') ? '' : '/'}${apiPath}`;
  const response = await page.request.get(normalizedPath);
  const contentType = response.headers()['content-type'] || null;

  let errorCode: string | null = null;
  let errorMessage: string | null = null;
  let itemCount: number | null = null;

  if (contentType && contentType.includes('application/json')) {
    try {
      const json = await response.json();
      if (json?.error?.code) errorCode = String(json.error.code);
      else if (json?.code) errorCode = String(json.code);

      if (json?.error?.message) errorMessage = String(json.error.message);
      else if (json?.message) errorMessage = String(json.message);

      if (Array.isArray(json)) itemCount = json.length;
      else if (Array.isArray(json?.data)) itemCount = json.data.length;
      else if (Array.isArray(json?.departments)) itemCount = json.departments.length;
      else if (Array.isArray(json?.data?.departments)) itemCount = json.data.departments.length;
    } catch {
      // Ignore JSON parse error for non-JSON error responses
    }
  }

  return {
    endpoint: normalizedPath,
    status: response.status(),
    ok: response.ok(),
    contentType,
    errorCode,
    errorMessage,
    itemCount,
  };
}

/**
 * Inspects visible feedback messages (validation errors or status alerts) using real selectors.
 */
export async function getVisibleFeedback(page: Page): Promise<{
  signInError: string | null;
  registerError: string | null;
  alerts: string[];
}> {
  const signInErrorLocator = page.locator('#signin-error-msg');
  const signInError = (await signInErrorLocator.isVisible())
    ? (await signInErrorLocator.textContent())?.trim() || null
    : null;

  const registerErrorLocator = page.locator('#register-error-msg');
  const registerError = (await registerErrorLocator.isVisible())
    ? (await registerErrorLocator.textContent())?.trim() || null
    : null;

  const alertLocators = page.getByRole('alert');
  const alertCount = await alertLocators.count();
  const alerts: string[] = [];

  for (let i = 0; i < alertCount; i++) {
    const item = alertLocators.nth(i);
    if (await item.isVisible()) {
      const text = (await item.textContent())?.trim();
      if (text) alerts.push(text);
    }
  }

  return { signInError, registerError, alerts };
}

export interface SanitizedAuthMeSnapshot {
  status: number;
  roles: string[];
  executiveOffices: string[];
  dashboards: string[];
  capabilities: string[];
  academicLevel: string | null;
  membershipStatus: string | null;
  accountStatus: string | null;
  fsEnrollmentStatus: string | null;
  hasAdminDashboardAccess: boolean;
  hasPresidentAccess: boolean;
  hasVicePresidentAccess: boolean;
  hasPublicityAccess: boolean;
  hasTechnicalHeadAccess: boolean;
  isFSStudent: boolean;
  isFSTeacher: boolean;
}

function normalizeClaimList(rawList: unknown): string[] {
  if (!Array.isArray(rawList)) return [];
  return Array.from(
    new Set(
      rawList
        .map((item) => {
          if (typeof item === 'string') return item.trim();
          if (item && typeof item === 'object') {
            return String(
              (item as Record<string, unknown>).id ||
                (item as Record<string, unknown>).name ||
                (item as Record<string, unknown>).dashboard ||
                (item as Record<string, unknown>).officeName ||
                (item as Record<string, unknown>).title ||
                ''
            ).trim();
          }
          return '';
        })
        .filter(Boolean)
    )
  );
}

/**
 * Queries GET /api/auth/me through the browser cookie jar and strips all PII
 * (no user ID, email, name, phoneNumber, tokens, or session cookie strings).
 */
export async function fetchSanitizedAuthMe(page: Page): Promise<SanitizedAuthMeSnapshot> {
  const response = await page.request.get('/api/auth/me');
  const status = response.status();

  if (!response.ok()) {
    return {
      status,
      roles: [],
      executiveOffices: [],
      dashboards: [],
      capabilities: [],
      academicLevel: null,
      membershipStatus: null,
      accountStatus: null,
      fsEnrollmentStatus: null,
      hasAdminDashboardAccess: false,
      hasPresidentAccess: false,
      hasVicePresidentAccess: false,
      hasPublicityAccess: false,
      hasTechnicalHeadAccess: false,
      isFSStudent: false,
      isFSTeacher: false,
    };
  }

  const rawData = await response.json();
  const rawUser = rawData?.data?.user || rawData?.data || rawData?.user || rawData || {};

  const roles = normalizeClaimList(rawUser.roles ?? (rawUser.role ? [rawUser.role] : []));
  const executiveOffices = normalizeClaimList(rawUser.executiveOffices);
  const dashboards = normalizeClaimList(rawUser.dashboards);
  const capabilities = normalizeClaimList(rawUser.capabilities);

  const lowerDashboards = dashboards.map((d) => d.toLowerCase());
  const lowerOffices = executiveOffices.map((o) => o.toLowerCase());
  const lowerCaps = capabilities.map((c) => c.toLowerCase());
  const lowerRoles = roles.map((r) => r.toLowerCase());

  const hasPresidentAccess =
    lowerDashboards.includes('president') || lowerOffices.includes('president');
  const hasVicePresidentAccess =
    lowerDashboards.includes('vice-president') ||
    lowerOffices.includes('vice president') ||
    lowerOffices.includes('vice-president');
  const hasPublicityAccess =
    lowerDashboards.includes('publicity') ||
    lowerOffices.some((o) => o.includes('publicity') || o.includes('public relation'));
  const hasTechnicalHeadAccess =
    lowerCaps.includes('technical_head') || lowerCaps.includes('technical_admin');

  const hasAdminDashboardAccess =
    hasPresidentAccess ||
    hasVicePresidentAccess ||
    hasPublicityAccess ||
    hasTechnicalHeadAccess;

  const fsEnrollmentObj = rawUser.fsEnrollment || rawUser.fellowshipSchool || null;
  const fsEnrollmentStatus =
    typeof fsEnrollmentObj === 'string'
      ? fsEnrollmentObj
      : fsEnrollmentObj && typeof fsEnrollmentObj === 'object'
      ? String(fsEnrollmentObj.status || fsEnrollmentObj.role || 'present')
      : null;

  const isFSStudent =
    lowerRoles.some((r) => r === 'fs student' || r === 'fs_student') ||
    lowerCaps.some((c) => c === 'fs_student');
  const isFSTeacher =
    lowerRoles.some((r) => r === 'fs teacher' || r === 'fs_teacher') ||
    lowerCaps.some((c) => c === 'fs_teacher');

  return {
    status,
    roles,
    executiveOffices,
    dashboards,
    capabilities,
    academicLevel: rawUser.academicLevel ? String(rawUser.academicLevel) : null,
    membershipStatus: rawUser.membershipStatus ? String(rawUser.membershipStatus) : null,
    accountStatus: rawUser.accountStatus ? String(rawUser.accountStatus) : null,
    fsEnrollmentStatus,
    hasAdminDashboardAccess,
    hasPresidentAccess,
    hasVicePresidentAccess,
    hasPublicityAccess,
    hasTechnicalHeadAccess,
    isFSStudent,
    isFSTeacher,
  };
}

