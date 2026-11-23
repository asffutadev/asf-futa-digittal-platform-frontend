/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AdminRouteGuard } from '../../../components/admin/AdminRouteGuard';
import { AdminLeadership } from '../AdminLeadership';
import { AdminSettings } from '../AdminSettings';
import { AdminLayout } from '../AdminLayout';
import { AdminMembers } from '../AdminMembers';
import { AdminPresidentAnalytics } from '../AdminPresidentAnalytics';
import { AdminPresidentDashboard } from '../AdminPresidentDashboard';
import { AdminGovernance } from '../AdminGovernance';
import { AdminGovernanceDetail } from '../AdminGovernanceDetail';
import { AdminEvents } from '../AdminEvents';
import { DevToolsDrawer } from '../../../dev/DevToolsDrawer';
import { APP_CONFIG } from '../../../config/app.config';
import { computeEffectivePermissions, OFFICES_REGISTRY } from '../../../data/adminData';
import { presidentService } from '../../../services/president/president.service';
import { departmentService } from '../../../services/departments/department.service';
import { eventsService } from '../../../services/events/events.service';
import { academicSessionsService } from '../../../services/academicSessions/academicSessions.service';
import { governanceService } from '../../../services/governance/governance.service';
import { bibleService } from '../../../services/bible/bible.service';
import { authService } from '../../../services/auth/auth.service';
import { apiClient } from '../../../services/api/client';

let mockOutletContext: any = {
  activeRole: 'President / Executive',
  activeMember: {
    id: 'pres-1',
    name: 'Test President',
    email: 'pres@example.com',
    role: 'President / Executive',
  },
  userRoles: ['President / Executive'],
  hasPermission: (perm: string) =>
    Boolean(computeEffectivePermissions('President / Executive')[perm]),
  leadershipRoles: [],
  members: [],
  contentItems: [],
  updateLeadershipRole: vi.fn(),
  updateMemberOverrides: vi.fn(),
  updateMemberRole: vi.fn(),
  updateMemberLevel: vi.fn(),
  updateMemberSubgroup: vi.fn(),
  toggleMemberStatus: vi.fn(),
  addAuditLog: vi.fn(),
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => mockOutletContext,
  };
});

describe('Phase 7B.1.1 President Workspace Remediation Suite', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;
  const originalDevSim = APP_CONFIG.features.enableDevSimulations;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    APP_CONFIG.features.useMockServices = false;
    APP_CONFIG.features.enableDevSimulations = false;

    mockOutletContext = {
      activeRole: 'President / Executive',
      activeMember: {
        id: 'pres-1',
        name: 'Test President',
        email: 'pres@example.com',
        role: 'President / Executive',
      },
      userRoles: ['President / Executive'],
      hasPermission: (perm: string) =>
        Boolean(computeEffectivePermissions('President / Executive')[perm]),
      leadershipRoles: [],
      members: [],
      contentItems: [],
      updateLeadershipRole: vi.fn(),
      updateMemberOverrides: vi.fn(),
      updateMemberRole: vi.fn(),
      updateMemberLevel: vi.fn(),
      updateMemberSubgroup: vi.fn(),
      toggleMemberStatus: vi.fn(),
      addAuditLog: vi.fn(),
    };

    vi.spyOn(departmentService, 'getDepartments').mockResolvedValue([]);
    vi.spyOn(bibleService, 'getTranslations').mockResolvedValue([
      { id: 'kjv', name: 'King James Version', shortName: 'KJV', isPrebundled: true, isDefault: true },
    ]);
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
    APP_CONFIG.features.enableDevSimulations = originalDevSim;
  });

  describe('Finding A1-A3: Leadership & Settings Access Control + Live Store Isolation', () => {
    it('strips leadership and academicSessions permissions from President in OFFICES_REGISTRY and blocks /admin/leadership and /admin/settings via AdminRouteGuard', () => {
      const presidentOffice = OFFICES_REGISTRY.find(
        (office) => office.name === 'President / Executive'
      );
      expect(presidentOffice).toBeDefined();
      expect(presidentOffice?.defaultPermissions).not.toContain('leadership.view');
      expect(presidentOffice?.defaultPermissions).not.toContain('leadership.manage');
      expect(presidentOffice?.defaultPermissions).not.toContain(
        'system.academicSessions.manage'
      );

      const presPerms = computeEffectivePermissions('President / Executive');
      expect(presPerms['leadership.view']).toBe(false);
      expect(presPerms['leadership.manage']).toBe(false);
      expect(presPerms['system.academicSessions.manage']).toBe(false);

      const { unmount } = render(
        <MemoryRouter initialEntries={['/admin/leadership']}>
          <AdminRouteGuard
            requiredPermission="leadership.view"
            moduleName="Executive Leadership & Appointments"
          >
            <div>SECRET_LEADERSHIP_VIEW</div>
          </AdminRouteGuard>
        </MemoryRouter>
      );
      expect(screen.queryByText('SECRET_LEADERSHIP_VIEW')).not.toBeInTheDocument();
      expect(document.getElementById('admin-access-denied-screen')).toBeInTheDocument();
      unmount();

      render(
        <MemoryRouter initialEntries={['/admin/settings']}>
          <AdminRouteGuard
            disallowedRoles={['President / Executive']}
            moduleName="Platform Settings & Configuration"
            requiredScope="Technical Administration & Operations"
          >
            <div>SECRET_SETTINGS_VIEW</div>
          </AdminRouteGuard>
        </MemoryRouter>
      );
      expect(screen.queryByText('SECRET_SETTINGS_VIEW')).not.toBeInTheDocument();
      expect(screen.getByText(/Platform Settings & Configuration/i)).toBeInTheDocument();
    });

    it('blocks direct AdminLeadership & AdminSettings renders for President and isolates live AdminLeadership from hardcoded mock leaders', () => {
      const { unmount } = render(
        <MemoryRouter>
          <AdminLeadership />
        </MemoryRouter>
      );
      expect(document.getElementById('admin-access-denied-screen')).toBeInTheDocument();
      expect(screen.queryByText(/Brother David Olatunji/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Sister Mary Bamidele/i)).not.toBeInTheDocument();
      unmount();

      // Even if a non-President account has leadership.view in live mode, mock leadership data must not render
      mockOutletContext = {
        ...mockOutletContext,
        activeRole: 'General Secretary',
        userRoles: ['General Secretary'],
        hasPermission: (perm: string) => perm === 'leadership.view',
      };
      const { unmount: unmountGS } = render(
        <MemoryRouter>
          <AdminLeadership />
        </MemoryRouter>
      );
      expect(document.getElementById('leadership-matrix-unavailable')).toBeInTheDocument();
      expect(screen.queryByText(/Brother David Olatunji/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Sister Mary Bamidele/i)).not.toBeInTheDocument();
      unmountGS();

      // President direct render of AdminSettings is denied
      mockOutletContext = {
        ...mockOutletContext,
        activeRole: 'President / Executive',
        userRoles: ['President / Executive'],
        hasPermission: (perm: string) =>
          Boolean(computeEffectivePermissions('President / Executive')[perm]),
      };
      render(
        <MemoryRouter>
          <AdminSettings />
        </MemoryRouter>
      );
      expect(document.getElementById('admin-access-denied-screen')).toBeInTheDocument();
      expect(screen.queryByText('2025/2026 Session')).not.toBeInTheDocument();
    });

    it('preserves Technical Administrator /admin/settings access while removing hardcoded 2025/2026 strings and fake live Save Changes mutation', async () => {
      mockOutletContext = {
        ...mockOutletContext,
        activeRole: 'Technical Administrator',
        userRoles: ['Technical Administrator'],
        hasPermission: (perm: string) =>
          Boolean(computeEffectivePermissions('Technical Administrator')[perm]),
      };

      render(
        <MemoryRouter>
          <AdminSettings />
        </MemoryRouter>
      );

      expect(screen.getByText('Settings & Platform Operations')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /General Platform/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Academic Sessions & Progression/i })).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /General Platform/i }));
      await waitFor(() => {
        expect(document.getElementById('settings-live-persistence-note')).toBeInTheDocument();
      });
      expect(screen.queryByRole('button', { name: /Save Changes/i })).not.toBeInTheDocument();
      expect(screen.queryByDisplayValue('2025/2026 Session')).not.toBeInTheDocument();
    });

    it('prevents AdminLayout from initializing or writing seeded mock admin localStorage keys in live mode', async () => {
      vi.spyOn(authService, 'getCurrentUser').mockReturnValue({
        id: 'pres-live-1',
        name: 'Live President',
        email: 'pres@example.com',
        roles: ['Member'],
        executiveOffices: [{ id: 'president', name: 'President' }],
        dashboards: ['president'],
        capabilities: [],
      } as any);
      vi.spyOn(authService, 'getMe').mockResolvedValue({
        id: 'pres-live-1',
        name: 'Live President',
        email: 'pres@example.com',
        roles: ['Member'],
        executiveOffices: [{ id: 'president', name: 'President' }],
        dashboards: ['president'],
        capabilities: [],
      } as any);

      render(
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<div data-testid="admin-child">Child OK</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId('admin-child')).toBeInTheDocument();
      });

      expect(localStorage.getItem('asf_admin_audit_logs')).toBeNull();
      expect(localStorage.getItem('asf_admin_leadership_roles')).toBeNull();
      expect(localStorage.getItem('asf_admin_system_health')).toBeNull();
      expect(localStorage.getItem('asf_admin_system_logs')).toBeNull();
      expect(localStorage.getItem('asf_admin_system_config')).toBeNull();
      expect(localStorage.getItem('asf_admin_role_assignments')).toBeNull();
      expect(localStorage.getItem('asf_admin_members')).toBeNull();
      expect(localStorage.getItem('asf_admin_content_items')).toBeNull();
    });
  });

  describe('Finding B: Canonical Office IDs, Canonical Subgroup Filter Contract & Clear Filters', () => {
    it('sends canonical office IDs and canonical "Church Mission" filter (never "Church mission") on President Roster, supports Choir/level/dept/search/combined filters, empty state, and Clear Filters', async () => {
      vi.spyOn(departmentService, 'getDepartments').mockResolvedValue([
        { id: 'computer-science', name: 'Computer Science', school: 'Computing' },
      ]);
      vi.spyOn(presidentService, 'getAnalytics').mockResolvedValue({
        totalMembers: 10,
        eventCount: 2,
        subgroupDistribution: [
          { value: 'Church mission', count: 1 },
          { value: 'Choir', count: 3 },
          { value: 'Technical Team', count: 2 },
        ],
        academicLevelDistribution: [{ value: '300 Level', count: 10 }],
        officeDistribution: [
          { id: 'president', name: 'President', count: 1 },
          { id: 'vice-president', name: 'Vice President', count: 2 },
          {
            id: 'publicity-coordinator',
            name: 'Public Relation Officer (PRO)/Publicity Coordinator',
            count: 1,
          },
        ],
      });

      const rosterSpy = vi.spyOn(presidentService, 'getRoster').mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 15,
      });

      render(
        <MemoryRouter>
          <AdminMembers />
        </MemoryRouter>
      );

      const officeSelect = await waitFor(
        () => document.getElementById('president-roster-office-filter') as HTMLSelectElement
      );
      const subgroupSelect = document.getElementById(
        'president-roster-subgroup-filter'
      ) as HTMLSelectElement;
      const levelSelect = document.getElementById(
        'president-roster-level-filter'
      ) as HTMLSelectElement;
      const deptSelect = document.getElementById(
        'president-roster-department-filter'
      ) as HTMLSelectElement;
      const searchInput = document.getElementById(
        'president-roster-search-input'
      ) as HTMLInputElement;

      await waitFor(() => {
        const subgroupOpts = Array.from(subgroupSelect.options).map((o) => ({
          value: o.value,
          text: o.textContent,
        }));
        expect(subgroupOpts.filter((o) => o.text?.toLowerCase() === 'church mission')).toHaveLength(1);
        expect(subgroupOpts.find((o) => o.text === 'Church Mission')?.value).toBe('Church Mission');
        expect(subgroupOpts.some((o) => o.value === 'Church mission')).toBe(false);
        expect(subgroupOpts).toHaveLength(10); // All Subgroups + 9 canonical subgroups
      });

      // Office filters (President & Vice President)
      fireEvent.change(officeSelect, { target: { value: 'president' } });
      await waitFor(() => {
        expect(rosterSpy).toHaveBeenCalledWith(expect.objectContaining({ office: 'president' }));
      });

      fireEvent.change(officeSelect, { target: { value: 'vice-president' } });
      await waitFor(() => {
        expect(rosterSpy).toHaveBeenCalledWith(
          expect.objectContaining({ office: 'vice-president' })
        );
      });

      // Canonical Church Mission subgroup filter (regression guard: never "Church mission")
      fireEvent.change(subgroupSelect, { target: { value: 'Church Mission' } });
      await waitFor(() => {
        expect(rosterSpy).toHaveBeenCalledWith(
          expect.objectContaining({ subgroup: 'Church Mission', office: 'vice-president' })
        );
      });
      const allCalledSubgroups = rosterSpy.mock.calls.map((c) => c[0]?.subgroup).filter(Boolean);
      expect(allCalledSubgroups).not.toContain('Church mission');

      // Choir subgroup filter still works
      fireEvent.change(subgroupSelect, { target: { value: 'Choir' } });
      await waitFor(() => {
        expect(rosterSpy).toHaveBeenCalledWith(expect.objectContaining({ subgroup: 'Choir' }));
      });

      // Academic Level, Department, and Search combined filters
      fireEvent.change(levelSelect, { target: { value: '100 Level' } });
      fireEvent.change(deptSelect, { target: { value: 'computer-science' } });
      fireEvent.change(searchInput, { target: { value: 'Ade' } });
      await waitFor(() => {
        expect(rosterSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            academicLevel: '100 Level',
            departmentId: 'computer-science',
            subgroup: 'Choir',
            office: 'vice-president',
            search: 'Ade',
          })
        );
      });

      // Empty state message renders cleanly
      expect(
        screen.getByText('No fellowship members match the active search and filter criteria.')
      ).toBeInTheDocument();

      // Clear Filters restores all fields
      const clearBtn = document.getElementById('president-roster-clear-filters-btn') as HTMLButtonElement;
      expect(clearBtn).toBeInTheDocument();
      fireEvent.click(clearBtn);

      await waitFor(() => {
        expect(officeSelect.value).toBe('');
        expect(subgroupSelect.value).toBe('');
        expect(levelSelect.value).toBe('All Academic Levels');
        expect(deptSelect.value).toBe('');
        expect(searchInput.value).toBe('');
      });
    });

    it('sends canonical "Church Mission" (never "Church mission"), Choir, and canonical office IDs on Analytics, preserves/reports unmapped legacy distribution labels, and exposes #analytics-clear-filters-btn without /api/ strings', async () => {
      const analyticsSpy = vi.spyOn(presidentService, 'getAnalytics').mockResolvedValue({
        totalMembers: 1344,
        eventCount: 5,
        subgroupDistribution: [
          { value: 'Church mission', count: 1 },
          { value: 'Choir', count: 3 },
          { value: 'Technical Team', count: 2 },
        ],
        academicLevelDistribution: [{ value: '400 Level', count: 100 }],
        officeDistribution: [
          { id: 'president', name: 'President', count: 2 },
          { id: 'vice-president', name: 'Vice President', count: 3 },
          {
            id: 'publicity-coordinator',
            name: 'Public Relation Officer (PRO)/Publicity Coordinator',
            count: 1,
          },
        ],
      });
      const rosterSpy = vi.spyOn(presidentService, 'getRoster').mockResolvedValue({
        data: [],
        total: 1344,
        page: 1,
        limit: 100,
      });
      vi.spyOn(academicSessionsService, 'getActiveSession').mockResolvedValue({
        id: '2025/2026',
        name: '2025/2026',
        isActive: true,
      } as any);

      render(
        <MemoryRouter>
          <AdminPresidentAnalytics />
        </MemoryRouter>
      );

      const subgroupSelect = await waitFor(
        () => document.getElementById('analytics-subgroup-filter') as HTMLSelectElement
      );
      const officeSelect = document.getElementById('analytics-office-filter') as HTMLSelectElement;

      await waitFor(() => {
        const opts = Array.from(subgroupSelect.options).map((o) => o.value);
        expect(opts).toContain('Church Mission');
        expect(opts).not.toContain('Church mission');
        expect(document.getElementById('analytics-unmapped-subgroups-notice')).toHaveTextContent(
          'Technical Team (2)'
        );
      });

      // Church Mission sends canonical value to both Analytics and companion Roster call
      fireEvent.change(subgroupSelect, { target: { value: 'Church Mission' } });
      await waitFor(() => {
        expect(analyticsSpy).toHaveBeenCalledWith(
          expect.objectContaining({ subgroup: 'Church Mission' })
        );
        expect(rosterSpy).toHaveBeenCalledWith(
          expect.objectContaining({ subgroup: 'Church Mission' })
        );
      });
      expect(
        analyticsSpy.mock.calls.map((c) => c[0]?.subgroup).filter(Boolean)
      ).not.toContain('Church mission');

      // Choir + office filters work cleanly
      fireEvent.change(subgroupSelect, { target: { value: 'Choir' } });
      fireEvent.change(officeSelect, { target: { value: 'vice-president' } });

      await waitFor(() => {
        expect(analyticsSpy).toHaveBeenCalledWith(
          expect.objectContaining({ subgroup: 'Choir', office: 'vice-president' })
        );
      });

      const clearBtn = document.getElementById('analytics-clear-filters-btn') as HTMLButtonElement;
      expect(clearBtn).toBeInTheDocument();
      fireEvent.click(clearBtn);

      await waitFor(() => {
        expect(officeSelect.value).toBe('');
        expect(subgroupSelect.value).toBe('');
      });

      // Finding F: no raw /api/ endpoint copy in Analytics UI
      expect(document.body.textContent || '').not.toMatch(/GET \/api\/president\/analytics/i);
    });
  });

  describe('Finding C: Governance UUID Resolution, Review Audit Fields & Legacy Safety', () => {
    it('resolves UUIDs via roster without exposing emails, shows "User identity unavailable" for unmapped UUIDs, and renders review audit fields in AdminGovernance & AdminGovernanceDetail', async () => {
      const resolvedUserUuid = '11111111-1111-1111-1111-111111111111';
      const resolvedReviewerUuid = '22222222-2222-2222-2222-222222222222';
      const unmappedUuid = '33333333-3333-3333-3333-333333333333';

      vi.spyOn(governanceService, 'getPresidentRequests').mockResolvedValue([
        {
          id: 'gov-approved-1',
          requestType: 'office_assignment',
          status: 'Approved',
          requestedBy: resolvedUserUuid,
          reviewedBy: resolvedReviewerUuid,
          reviewedAt: '2026-10-05T14:30:00Z',
          updatedAt: '2026-10-05T14:35:00Z',
          reviewNotes: 'Approved after constitutional check.',
          createdAt: '2026-10-01T09:00:00Z',
          payload: { userId: unmappedUuid, officeId: 'librarian' },
        },
        {
          id: 'gov-legacy-pending',
          requestType: 'capability_grant',
          status: 'Pending',
          requestedBy: null,
          reviewedBy: null,
          reviewedAt: null,
          reviewNotes: null,
          rejectionReason: null,
          createdAt: '2026-10-02T10:00:00Z',
          payload: { capabilityId: 'technical_head' },
        },
      ]);

      vi.spyOn(presidentService, 'getRoster').mockResolvedValue({
        data: [
          {
            id: resolvedUserUuid,
            name: 'Daniel Okonkwo',
            department: 'CSC',
            academicLevel: '400 Level',
            membershipStatus: 'Active',
            subgroup: 'Bible Study',
            executiveOffices: [],
          },
          {
            id: resolvedReviewerUuid,
            name: 'Samuel Adesina',
            department: 'EEE',
            academicLevel: '500 Level',
            membershipStatus: 'Active',
            subgroup: 'Prayer',
            executiveOffices: ['President'],
          },
        ],
        total: 2,
        page: 1,
        limit: 100,
      });

      const { unmount } = render(
        <MemoryRouter>
          <AdminGovernance />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Daniel Okonkwo')).toBeInTheDocument();
      });

      expect(screen.getByText('Samuel Adesina')).toBeInTheDocument();
      expect(screen.getAllByText('User identity unavailable').length).toBeGreaterThanOrEqual(2);
      expect(screen.getByText('Approved after constitutional check.')).toBeInTheDocument();

      // Raw UUIDs must not appear as primary actor labels
      expect(screen.queryByText(resolvedUserUuid)).not.toBeInTheDocument();
      expect(screen.queryByText(resolvedReviewerUuid)).not.toBeInTheDocument();
      expect(screen.queryByText(unmappedUuid)).not.toBeInTheDocument();

      // Inspect modal displays full review notes and audit trail
      const inspectBtn = document.getElementById('inspect-governance-gov-approved-1') as HTMLButtonElement;
      fireEvent.click(inspectBtn);
      const modal = await waitFor(() => document.getElementById('governance-inspect-modal') as HTMLElement);
      expect(within(modal).getByText('Samuel Adesina')).toBeInTheDocument();
      expect(within(modal).getByText('Approved after constitutional check.')).toBeInTheDocument();
      expect(within(modal).getByText('Librarian')).toBeInTheDocument();
      unmount();

      // Detail screen renders #governance-detail-audit-trail cleanly
      render(
        <MemoryRouter initialEntries={['/admin/governance/gov-approved-1']}>
          <Routes>
            <Route path="/admin/governance/:requestId" element={<AdminGovernanceDetail />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(document.getElementById('governance-detail-audit-trail')).toBeInTheDocument();
      });
      const trail = document.getElementById('governance-detail-audit-trail') as HTMLElement;
      expect(within(trail).getByText('Daniel Okonkwo')).toBeInTheDocument();
      expect(within(trail).getByText('Samuel Adesina')).toBeInTheDocument();
      expect(within(trail).getByText('User identity unavailable')).toBeInTheDocument();
      expect(within(trail).getByText('Approved after constitutional check.')).toBeInTheDocument();
    });
  });

  describe('Finding D & E: Events Pagination, Cancelled Program Filtering & Unified Standing KPI', () => {
    it('paginates AdminEvents accurately beyond 20 records with accurate total badge and summary', async () => {
      const makePage = (startIdx: number, count: number) =>
        Array.from({ length: count }, (_, i) => ({
          id: `evt-${startIdx + i}`,
          title: `Fellowship Program ${startIdx + i}`,
          category: 'Fellowship' as const,
          status: 'Active' as const,
          startTime: '2026-12-01T17:00:00Z',
          endTime: '2026-12-01T19:00:00Z',
          location: 'Sanctuary',
          mode: 'In-Person' as const,
          description: null,
          speaker: null,
          speakerRole: null,
          theme: null,
          imageUrl: null,
          createdBy: 'sec-1',
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
        }));

      const paginatedSpy = vi
        .spyOn(eventsService, 'getEventsPaginated')
        .mockResolvedValueOnce({
          data: makePage(1, 20),
          total: 25,
          page: 1,
          limit: 20,
        })
        .mockResolvedValueOnce({
          data: makePage(21, 5),
          total: 25,
          page: 2,
          limit: 20,
        });

      render(
        <MemoryRouter>
          <AdminEvents />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(document.getElementById('admin-events-total-badge')).toHaveTextContent('25 Programs');
      });
      expect(document.getElementById('admin-events-count-summary')).toHaveTextContent(
        'Showing 20 of 25 upcoming programs'
      );
      expect(document.getElementById('admin-events-page-indicator')).toHaveTextContent(
        'Page 1 of 2 (25 total)'
      );

      const nextBtn = document.getElementById('admin-events-next-page') as HTMLButtonElement;
      fireEvent.click(nextBtn);

      await waitFor(() => {
        expect(paginatedSpy).toHaveBeenCalledWith({
          filter: 'upcoming',
          page: 2,
          limit: 20,
        });
        expect(screen.getByText('Fellowship Program 21')).toBeInTheDocument();
      });
      expect(document.getElementById('admin-events-count-summary')).toHaveTextContent(
        'Showing 5 of 25 upcoming programs'
      );
    });

    it('excludes Cancelled programs from AdminPresidentDashboard nextProgram and aligns Membership Standing (58) with Analytics', async () => {
      const sampleRoster = [
        ...Array.from({ length: 58 }, (_, i) => ({
          id: `active-${i}`,
          name: `Active ${i}`,
          department: 'CSC',
          academicLevel: '300 Level',
          membershipStatus: 'Active',
          subgroup: 'Bible Study',
          executiveOffices: [],
        })),
        ...Array.from({ length: 42 }, (_, i) => ({
          id: `alumni-${i}`,
          name: `Alumni ${i}`,
          department: 'EEE',
          academicLevel: 'Alumni',
          membershipStatus: 'Alumni',
          subgroup: null,
          executiveOffices: [],
        })),
      ];

      vi.spyOn(presidentService, 'getAnalytics').mockResolvedValue({
        totalMembers: 1344,
        eventCount: 2,
        subgroupDistribution: [{ value: 'Bible Study', count: 256 }],
        academicLevelDistribution: [
          { value: '300 Level', count: 900 },
          { value: 'Alumni', count: 444 },
        ],
        officeDistribution: [{ id: 'president', name: 'President', count: 1 }],
      });
      vi.spyOn(presidentService, 'getRoster').mockResolvedValue({
        data: sampleRoster,
        total: 1344,
        page: 1,
        limit: 100,
      });
      vi.spyOn(academicSessionsService, 'getActiveSession').mockResolvedValue({
        id: '2025/2026',
        name: '2025/2026',
        isActive: true,
      } as any);
      vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue([
        {
          id: 'evt-cancelled',
          title: 'Cancelled Outreach Rally',
          category: 'Outreach',
          status: 'Cancelled',
          startTime: '2026-12-01T10:00:00Z',
          endTime: '2026-12-01T12:00:00Z',
          location: 'Obanla',
          mode: 'In-Person',
          description: null,
          speaker: null,
          speakerRole: null,
          theme: null,
          imageUrl: null,
          createdBy: 'sec-1',
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
        },
        {
          id: 'evt-active',
          title: 'Active Bible Teaching Night',
          category: 'Bible Study',
          status: 'Active',
          startTime: '2026-12-05T17:00:00Z',
          endTime: '2026-12-05T19:00:00Z',
          location: 'Sanctuary',
          mode: 'In-Person',
          description: null,
          speaker: null,
          speakerRole: null,
          theme: null,
          imageUrl: null,
          createdBy: 'sec-1',
          createdAt: '2026-10-01T00:00:00Z',
          updatedAt: '2026-10-01T00:00:00Z',
        },
      ]);

      const { unmount } = render(
        <MemoryRouter>
          <AdminPresidentDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(document.getElementById('president-active-standing-count')).toHaveTextContent('58');
      });
      expect(screen.getByText(/58 Active · 42 Alumni/i)).toBeInTheDocument();
      const programsList = document.getElementById('president-upcoming-programs-list') as HTMLElement;
      expect(within(programsList).getByText('Active Bible Teaching Night')).toBeInTheDocument();
      expect(within(programsList).queryByText('Cancelled Outreach Rally')).not.toBeInTheDocument();
      unmount();

      render(
        <MemoryRouter>
          <AdminPresidentAnalytics />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(document.getElementById('analytics-active-standing-count')).toHaveTextContent('58');
      });
      expect(screen.getByText(/58 Active · 42 Alumni/i)).toBeInTheDocument();
    });
  });

  describe('Finding H: DevToolsDrawer Production Gate & Non-Overlapping Position', () => {
    it('returns null when enableDevSimulations is false and anchors bottom-left when enabled', () => {
      APP_CONFIG.features.enableDevSimulations = false;
      const { container, unmount } = render(<DevToolsDrawer />);
      expect(container.firstChild).toBeNull();
      unmount();

      APP_CONFIG.features.enableDevSimulations = true;
      render(<DevToolsDrawer />);
      const toggleBtn = screen.getByTitle(/Open Developer & Simulation Controls/i);
      expect(toggleBtn.className).toContain('left-2');
      expect(toggleBtn.className).toContain('lg:left-4');
      expect(toggleBtn.className).not.toContain('right-4');
    });
  });
});
