# Playwright E2E Testing Framework

## Directory Layout
- `playwright.config.ts`: Root Playwright Test configuration (`chromium`, headless, reuses running Vite dev server on `http://127.0.0.1:3000`).
- `e2e/fixtures/`: Reusable Playwright test fixtures (`auth.fixture.ts` providing clean `unauthenticatedSession` and role-scoped `openAuthenticatedRoleSession`).
- `e2e/tests/`: Playwright `@playwright/test` spec files (isolated from Vitest/jsdom, which targets `src/**/*.{test,spec}.{ts,tsx}`):
  - `smoke.spec.ts`: Core unauthenticated homepage, `/portal`, `/sign-in` client validation, catch-all redirect, and unauthenticated route guards.
  - `auth-readiness.spec.ts`: Safe non-mutating registration validation, `/api/departments` load check, `/check-email`, URL token scrub check, and mobile overflow metrics.
  - `live-render-verification.spec.ts`: Read-only Render backend connectivity checks, sanitized credential readiness matrix, and desktop/mobile auth screen captures.
  - `supplied-account-auth.spec.ts`: First-priority verification of runtime-supplied `E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` that inspects `/api/auth/me` dynamically without assuming any role beforehand.
  - `role-auth-journeys.spec.ts`: Credential-gated, non-destructive Login, `HttpOnly` cookie, reload persistence, RBAC read-only API/route boundary, responsive views, and Logout journeys across the 7 target roles.
  - `finding-d-verification.spec.ts`: Cross-environment verification of `WelcomeBack.tsx` (`StrictMode` dev vs. production preview build) using missing-token and locally intercepted invalid-token checks.
- `e2e/helpers/`: Reusable helpers (`navigation.ts`, `auth.ts`, `browserErrors.ts`).
- `e2e/browser-poc.mjs`: Initial standalone Playwright Node.js proof-of-capability script (`npm run test:e2e:poc`).
- `e2e/artifacts/`: Preserved proof-of-capability screenshots.
- `e2e/reports/` & `e2e/test-results/`: Gitignored Playwright HTML/JSON reports, failure screenshots, traces, videos, and evidence screenshots.
- `e2e/.auth/`: Gitignored directory for optional runtime Playwright `storageState` files.

## Environment Constraints
- **Headless Only:** The AI Studio container has no X11/Wayland display server (`$DISPLAY` is unset) and no Xvfb, so `headless: true` with `--no-sandbox --disable-dev-shm-usage` is enforced.
- **Target URL:** Defaults to `http://127.0.0.1:3000` (local Vite server proxying `/api` to `https://asf-digital-platform-backend.onrender.com`) rather than external `APP_URL`. Override via `PLAYWRIGHT_BASE_URL` if testing a local production preview server (`vite preview`).

## Live Render Safety Rules (Mandatory)
All automated tests against Render MUST remain strictly non-destructive unless explicitly provisioning dedicated E2E test accounts with authorized credentials:
- Do NOT register unverified test accounts repeatedly or pollute real fellowship rosters.
- Do NOT submit invented magic-link verification tokens to `/api/auth/verify` (use `page.route` local interception for invalid-token UI checks).
- Do NOT mutate real member profiles, roles, offices, passwords, announcements, events, or media records.
- Do NOT log or commit credentials, cookies, tokens, or user PII responses.

## Commands
- `npm run test:e2e` - Run all `@playwright/test` E2E specs against the Vite dev server (`http://127.0.0.1:3000`).
- `npm run test:e2e:debug` - Run specs sequentially with `--trace=on` and list reporter output.
- `npm run test:e2e:report` - Serve the generated HTML report (`e2e/reports/html`).
- `npm run test:e2e:poc` - Run the standalone proof-of-capability Node script.

## Authenticated Test Credentials Configuration
Never commit or hardcode real credentials. Authenticated tests read isolated dedicated E2E credentials strictly at runtime from these environment variable pairs:
- First-Priority Supplied Account (role verified dynamically via `/api/auth/me`): `E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD`
- Ordinary Member: `E2E_MEMBER_EMAIL` / `E2E_MEMBER_PASSWORD`
- President / Executive: `E2E_PRESIDENT_EMAIL` / `E2E_PRESIDENT_PASSWORD`
- VP / FS Coordinator: `E2E_VP_FS_EMAIL` / `E2E_VP_FS_PASSWORD`
- Publicity Coordinator: `E2E_PUBLICITY_EMAIL` / `E2E_PUBLICITY_PASSWORD`
- Fellowship School Student: `E2E_FS_STUDENT_EMAIL` / `E2E_FS_STUDENT_PASSWORD`
- Fellowship School Teacher: `E2E_FS_TEACHER_EMAIL` / `E2E_FS_TEACHER_PASSWORD`
- Technical Administrator: `E2E_TECH_ADMIN_EMAIL` / `E2E_TECH_ADMIN_PASSWORD`

If an account's environment variables are absent, that test is marked skipped/blocked (`BLOCKED`) and is never mocked or reported as passed.
