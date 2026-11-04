# ASF FUTA DIGITAL PLATFORM
## MASTER IMPROVEMENT CHECKLIST AND PROJECT ROADMAP

**Purpose:** Maintain one authoritative record of completed work, outstanding improvements, future development, and items awaiting review.

**Working principle:** One phase at a time. Inspect, agree on scope, implement, test, review manually, accept, and update this checklist before moving forward.

---

# 1. PROJECT STATUS OVERVIEW

## Completed implementation stages

- [x] Phase 1.2: Fellowship School frontend and backend contract alignment.
- [x] Phase 2.1: Shared DataTable read-only audit.
- [x] Phase 2.2: Shared DataTable foundation and Admin Technical Logs migration.
- [x] Phase 2.3: Admin Content Library migration.
- [x] Phase 2.4: Initial migration review and scope correction.
- [x] Phase 2.5: Fellowship School Students and Teachers table migration.
- [x] Bible service authentication fallback refinement.
- [x] Phase 3.1: Impeccable and Anti-Slop design audit.
- [x] Phase 3.2A: Accessibility improvements.
- [x] Phase 3.2B: Typography and design-token unification.
- [x] Phase 3.2C: Anti-pill and component cleanup.
- [x] Phase 3.3A: Responsive experience and layout audit.
- [x] Phase 3.3B.1: Fellowship School responsive tables.
- [x] Phase 3.3B.2: Home screen desktop layout refinement.

*Completion here reflects reported implementation and our acceptance of the reports. It does not mean every screen has been independently re-audited.*

## Current stage

- [ ] Phase 3.3B.3: Bible Reader read-only responsive UX audit.
- [ ] Review and approve audit findings.
- [ ] Approve the minimal implementation scope.
- [ ] Implement and test the approved changes.
- [ ] Manually review the updated Bible Reader.

## Major unfinished area

- [ ] Publicity Coordinator dashboard and its associated functionality.

This remains deliberately reserved for a dedicated audit and implementation programme. It is not part of the current work.

---

# 2. PHASE 3: DESIGN, RESPONSIVENESS AND USER EXPERIENCE

## A. Bible Reader

**Status: Audit requested, awaiting Gemini's report.**

- [ ] Review the actual Bible Reader architecture.
- [ ] Inventory all existing reader controls and their functions.
- [ ] Identify header crowding and mobile layout issues.
- [ ] Review book and chapter navigation.
- [ ] Review Scripture reading typography and spacing.
- [ ] Review translation selection and search, if present.
- [ ] Review audio or text-to-speech controls, if present.
- [ ] Review touch targets and accessibility.
- [ ] Review sticky header behaviour.
- [ ] Review desktop and tablet layouts.
- [ ] Identify any interactions at risk of breaking.
- [ ] Agree on the smallest justified implementation scope.
- [ ] Implement approved improvements only.
- [ ] Run TypeScript, tests, and production build.
- [ ] Review actual browser rendering on mobile, tablet, and desktop.
- [ ] Test all existing reader interactions.
- [ ] Accept the completed phase.

## B. Navigation and touch-target refinement

**Status: Pending. Previously identified by the responsive audit.**

- [ ] Audit member navigation on desktop.
- [ ] Investigate the desktop navigation gap where BottomNav is hidden and AdminSidebar is not visible.
- [ ] Determine whether member navigation needs a persistent desktop navigation solution.
- [ ] Review NavigationDrawer close-button target.
- [ ] Review AdminHeader hamburger target.
- [ ] Review PublicHeader navigation link targets on touch devices.
- [ ] Review role indicator sizing.
- [ ] Review interactive controls that are smaller than the established target dimensions.
- [ ] Check keyboard navigation and focus visibility.
- [ ] Implement only approved, necessary changes.
- [ ] Regression-test member and administrative navigation.

## C. Fellowship School responsive tables

**Status: Implementation reported complete. Visual review still to be confirmed.**

- [x] AdminFSStudents mobile-card implementation.
- [x] AdminFSTeachers mobile-card implementation.
- [x] Preserve existing table functionality and actions.
- [x] Add and update related tests.
- [ ] Manually inspect student cards on mobile.
- [ ] Manually inspect teacher cards on mobile.
- [ ] Verify status, class, session, and other important information remains visible.
- [ ] Verify withdraw and remove actions.
- [ ] Verify confirmation dialogs.
- [ ] Verify desktop table rendering remains correct.
- [ ] Record visual acceptance.

## D. Home screen layout

**Status: Implementation and visual review accepted.**

- [x] Expand desktop content composition.
- [x] Introduce responsive desktop grouping.
- [x] Preserve mobile single-column layout.
- [x] Preserve existing navigation and service actions.
- [x] Add Home screen tests.
- [x] Review desktop rendering.
- [x] Review mobile rendering.
- [x] Accept visual result.

No further changes unless a new issue is identified.

## E. Other responsive improvements

**Status: Pending investigation after the priority stages.**

- [ ] Review modal behaviour on short mobile screens.
- [ ] Review modal scrolling and keyboard accessibility.
- [ ] Review administrative stat-card wrapping on small screens.
- [ ] Review remaining responsive table implementations.
- [ ] Review inconsistent container widths where they create actual usability problems.
- [ ] Check horizontal overflow across important screens.
- [ ] Check responsive behaviour at tablet breakpoints.
- [ ] Avoid changing good editorial reading widths simply to fill desktop space.

---

# 3. DESIGN SYSTEM AND VISUAL CONSISTENCY

**Status: Core refinement stages reported complete. Future work should be evidence-driven.**

- [x] Consolidate typography direction.
- [x] Establish consistent brand colour usage.
- [x] Unify design tokens.
- [x] Introduce tabular numerals where appropriate.
- [x] Refine status badges.
- [x] Reduce excessive pill styling.
- [x] Remove unnecessary decorative elements in audited components.
- [x] Improve component consistency in completed migration areas.

Remaining checks:

- [ ] Review important screens for inconsistent use of the approved tokens.
- [ ] Identify remaining hardcoded colours that create genuine inconsistency.
- [ ] Review heading hierarchy and typography.
- [ ] Review inconsistent spacing and border radii.
- [ ] Check contrast in actual rendered states.
- [ ] Check hover, focus, active, disabled, and loading states.
- [ ] Confirm that icons are consistent and meaningful.
- [ ] Remove any remaining non-functional decorative controls if identified.
- [ ] Avoid a second global redesign without evidence.

---

# 4. ACCESSIBILITY

**Status: Accessibility phase reported complete. Continued regression checks required.**

- [x] Initial accessibility refinement.
- [x] Improve interactive target sizing in audited areas.
- [x] Improve text contrast in audited areas.
- [x] Establish focus-visible styling.
- [ ] Review keyboard navigation across important user journeys.
- [ ] Review screen-reader labels on important controls.
- [ ] Check form error associations.
- [ ] Review reduced-motion support.
- [ ] Check all modal focus behaviours.
- [ ] Review new responsive controls for accessibility regressions.
- [ ] Perform a broader accessibility review when the main UX stages are complete.

---

# 5. PERFORMANCE AND FRONTEND STABILITY

**Status: Previously identified opportunities, not yet approved for implementation.**

The earlier audit reported a large JavaScript bundle and no route-level lazy splitting. These findings need a focused technical review before any optimization work.

- [ ] Re-establish the current production build baseline.
- [ ] Analyze the actual bundle composition.
- [ ] Identify the largest dependencies and route chunks.
- [ ] Investigate route-level code splitting opportunities.
- [ ] Evaluate lazy loading for appropriate screens.
- [ ] Review unnecessary rerenders in important components.
- [ ] Investigate expensive visual effects through profiling rather than assumptions.
- [ ] Review event listener and observer cleanup.
- [ ] Review image loading and asset optimization.
- [ ] Measure performance before and after any approved optimization.
- [ ] Confirm that lazy loading does not break navigation or initial rendering.

Do not optimize blindly or remove dependencies without understanding their usage.

---

# 6. SHARED COMPONENTS AND DATA TABLES

**Status: Shared foundation and several migrations reported complete.**

- [x] Shared DataTable foundation.
- [x] Admin Technical Logs migration.
- [x] Admin Content Library migration.
- [x] Admin Members migration.
- [x] Fellowship School Students migration.
- [x] Fellowship School Teachers migration.
- [ ] Review remaining screens for duplicated table implementations.
- [ ] Identify opportunities for further shared-component adoption.
- [ ] Check sorting, pagination, loading, empty, and error states.
- [ ] Ensure mobile-card and desktop-table representations remain consistent.
- [ ] Avoid migrating screens merely for uniformity when the existing implementation is already appropriate.

---

# 7. FELLOWSHIP SCHOOL FUNCTIONALITY

**Status: Backend contract alignment and several frontend migrations reported complete.**

- [x] Academic session contract alignment.
- [x] Admission administration alignment.
- [x] Student administration alignment.
- [x] Class management contract alignment.
- [x] Teacher assignment and removal alignment.
- [x] Student detail and export alignment.
- [x] Manual PDF upload and metadata alignment.
- [x] VP-only administrative access alignment.
- [ ] Perform a complete end-to-end Fellowship School workflow review.
- [ ] Verify admission submission and review.
- [ ] Verify class creation and editing.
- [ ] Verify student assignment and withdrawal.
- [ ] Verify teacher assignment and removal.
- [ ] Verify class finalization and graduate handling.
- [ ] Verify student and class exports.
- [ ] Verify manual PDF upload and retrieval.
- [ ] Verify permission boundaries using the actual application.
- [ ] Confirm all workflows work against the production backend.

Do not change established backend contracts without a separately approved requirement.

---

# 8. PUBLICITY COORDINATOR DASHBOARD

**Status: NOT STARTED. RESERVED FOR A DEDICATED PROGRAMME.**

This is a major outstanding area. It must not be treated as a small responsive cleanup.

- [ ] Obtain explicit authorization to begin the Publicity Coordinator programme.
- [ ] Conduct a dedicated read-only audit.
- [ ] Understand the actual Publicity Coordinator role and responsibilities.
- [ ] Review the existing backend contract and permissions.
- [ ] Review existing dashboard functionality and unfinished areas.
- [ ] Identify missing workflows.
- [ ] Identify broken or incomplete interactions.
- [ ] Review data requirements and integrations.
- [ ] Review the dashboard's design and responsive behaviour.
- [ ] Create a prioritized remediation plan.
- [ ] Agree on implementation phases.
- [ ] Implement one approved phase at a time.
- [ ] Test all Publicity Coordinator workflows.
- [ ] Review the dashboard visually.
- [ ] Perform role and permission regression checks.
- [ ] Obtain final acceptance.

**Important restriction:** Until explicit authorization, do not inspect, open, read, test, screenshot, assess, audit, or modify:

`src/screens/admin/AdminPublicityDashboard.tsx`

Also do not inspect or modify its exclusively associated styles, tests, helpers, or implementation.

---

# 9. FINAL QUALITY ASSURANCE AND RELEASE READINESS

**Status: To be performed progressively and consolidated before a major release.**

- [ ] Confirm TypeScript checks pass.
- [ ] Confirm the full test suite passes.
- [ ] Confirm production build succeeds.
- [ ] Review lint results using actual project scripts.
- [ ] Review console errors and warnings in the browser.
- [ ] Check network failures and failed requests.
- [ ] Check authentication and session behaviour.
- [ ] Check role-based access restrictions.
- [ ] Test primary member journeys.
- [ ] Test administrative journeys.
- [ ] Test Fellowship School journeys.
- [ ] Test Bible Reader journeys.
- [ ] Test mobile, tablet, and desktop layouts.
- [ ] Review all manually modified screens.
- [ ] Review Git diff and unexpected file changes.
- [ ] Confirm no unintended backend or API changes.
- [ ] Confirm no prohibited dashboard changes.
- [ ] Record known limitations and outstanding issues.
- [ ] Prepare final implementation and verification report.

---

# 10. OUR IMPLEMENTATION RULES

Every future phase must follow this workflow:

1. **Understand:** Establish the actual problem and user impact.
2. **Inspect:** Read relevant code, dependencies, existing patterns, and documentation.
3. **Audit:** Identify confirmed problems and separate assumptions.
4. **Scope:** Agree on precisely which files and behaviours may change.
5. **Implement:** Make only the approved changes.
6. **Verify:** Run relevant tests, TypeScript, build, and other existing checks.
7. **Review:** Inspect actual browser rendering where possible.
8. **Regression-test:** Confirm existing functionality remains intact.
9. **Report:** List changed files, test results, limitations, and manual review instructions.
10. **Accept:** Obtain approval before moving to the next phase.

Additional rules:

- No unnecessary redesigns.
- No unrelated refactoring.
- No invented APIs or project files.
- No removal of working features to simplify implementation.
- No claiming browser verification when only automated tests were run.
- No skipping manual screen review.
- No moving to the next phase without approval.
- No changes to the reserved Publicity Coordinator dashboard without explicit authorization.
- No em dashes in generated text.
- Use existing project conventions and Lucide icons.

---

# 11. CHANGE AND PROGRESS LOG

Use this section to record each accepted phase.

| Phase | Description | Implementation | Visual review | Final status |
|---|---|---|---|---|
| 1.2 | FS contract alignment | Complete | Not separately recorded | Accepted |
| 2.1-2.5 | Shared DataTable work | Complete | Partial / not fully recorded | Accepted |
| Bible service | Authentication fallback | Complete | Not applicable | Accepted |
| 3.1 | Design audit | Complete | Audit | Accepted |
| 3.2A | Accessibility | Complete | Reported | Accepted |
| 3.2B | Typography and tokens | Complete | Pending broader review | Accepted |
| 3.2C | Anti-pill cleanup | Complete | Pending broader review | Accepted |
| 3.3A | Responsive audit | Complete | Audit | Accepted |
| 3.3B.1 | FS responsive tables | Complete | Manual review to confirm | Implementation accepted |
| 3.3B.2 | Home desktop layout | Complete | Reviewed | Visually accepted |
| 3.3B.3 | Bible Reader | Awaiting audit | Pending | Not started |
| 3.3B.4 | Navigation and touch targets | Not started | Pending | Not started |
| Publicity | Dedicated dashboard programme | Reserved | Pending | Not started |

---

# 12. CURRENT NEXT ACTION

Our immediate sequence is:

1. Receive Gemini's Phase 3.3B.3 Bible Reader audit.
2. Review the report and challenge unsupported recommendations.
3. Agree on the exact implementation scope.
4. Implement the approved Bible Reader improvements.
5. Test and manually review the Bible Reader.
6. Update this master checklist.
7. Proceed to navigation and touch-target refinement.
8. Continue with the remaining responsive and performance investigations.
9. Plan the dedicated Publicity Coordinator dashboard programme when authorized.
10. Complete final quality assurance and release readiness.

**This checklist is our central project tracker. New findings should be added here, assigned a priority, and scheduled into a deliberate phase rather than becoming scattered implementation requests.**