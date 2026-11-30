/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminDashboard } from '../AdminDashboard';
import { AdminPublicityDashboard } from '../AdminPublicityDashboard';
import { AdminFSAdmissions } from '../AdminFSAdmissions';
import { FSMaterials } from '../../FSMaterials';
import { announcementsService } from '../../../services/announcements/announcements.service';
import { eventsService } from '../../../services/events/events.service';
import { fsService } from '../../../services/fs/fs.service';
import { APP_CONFIG } from '../../../config/app.config';
import { computeEffectivePermissions, initialAdminContent, initialAdminMembers } from '../../../data/adminData';
import { PermissionKey } from '../../../types/adminTypes';

const mockNavigate = vi.fn();
let mockOutletContext: any = {};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useOutletContext: () => mockOutletContext,
  };
});

describe('Phase 7A.3 Remediation: Dashboards, FS Admissions Classes, FSMaterials & DevTools Config', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  describe('Technical Administrator Dashboard (Fix 4)', () => {
    it('does not display unauthorized member or seeded content KPI cards and renders truthful technical summary', () => {
      const techPerms = computeEffectivePermissions('Technical Administrator');
      mockOutletContext = {
        activeRole: 'Technical Administrator',
        contentItems: initialAdminContent,
        members: initialAdminMembers,
        hasPermission: (key: PermissionKey) => Boolean(techPerms[key]),
      };

      render(
        <MemoryRouter>
          <AdminDashboard />
        </MemoryRouter>
      );

      expect(document.getElementById('admin-dashboard-screen')).toBeInTheDocument();
      expect(screen.getByText(/Technical Operations Workspace/i)).toBeInTheDocument();
      expect(screen.getAllByText(/technical_head/i).length).toBeGreaterThan(0);
      expect(document.getElementById('tech-admin-telemetry-status')).toHaveTextContent('Unavailable (Not Configured)');

      // Must NOT render unauthorized member or seeded content KPIs
      expect(screen.queryByText(/Registered Members/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Published Content/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Pending Review/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Pending Administrative Items/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Biblical Foundations of Covenant Unions/i)).not.toBeInTheDocument();

      // Authorized technical modules are present
      expect(document.getElementById('tech-module-health')).toBeInTheDocument();
      expect(document.getElementById('tech-module-logs')).toBeInTheDocument();
      expect(document.getElementById('tech-module-config')).toBeInTheDocument();
    });
  });

  describe('Publicity Coordinator Dashboard (Fix 4)', () => {
    beforeEach(() => {
      const pubPerms = computeEffectivePermissions('Publicity Coordinator');
      mockOutletContext = {
        activeRole: 'Publicity Coordinator',
        contentItems: initialAdminContent,
        members: [],
        hasPermission: (key: PermissionKey) => Boolean(pubPerms[key]),
      };
    });

    it('renders loading state then populates counts from live announcementsService and eventsService without seeded content', async () => {
      let resolveAnnouncements!: (val: any) => void;
      const getAnnSpy = vi.spyOn(announcementsService, 'getAnnouncements').mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveAnnouncements = resolve;
          })
      );
      vi.spyOn(eventsService, 'getEvents').mockResolvedValue([
        {
          id: 'evt-live-1',
          title: 'Live Sunday Fellowship',
          category: 'Fellowship',
          description: null,
          location: 'Main Auditorium',
          startTime: '2026-11-22T09:00:00.000Z',
          endTime: null,
          speaker: null,
          speakerRole: null,
          mode: 'In-Person',
          theme: null,
          imageUrl: null,
          status: 'Active',
          createdBy: 'pub-1',
          createdAt: '2026-11-01T00:00:00.000Z',
          updatedAt: '2026-11-01T00:00:00.000Z',
        },
      ]);

      render(
        <MemoryRouter>
          <AdminPublicityDashboard />
        </MemoryRouter>
      );

      expect(document.getElementById('publicity-announcements-loading')).toBeInTheDocument();
      expect(document.getElementById('publicity-published-badge')).toHaveTextContent('Loading...');
      expect(screen.queryByText(/Semester Prayer Retreat Announcement/i)).not.toBeInTheDocument();

      resolveAnnouncements([
        {
          id: 'ann-live-1',
          title: 'Live Campus Prayer Week',
          excerpt: 'Join us daily.',
          content: 'Join us daily at 5pm.',
          category: 'Fellowship',
          publishedAt: '2026-11-18T10:00:00.000Z',
          author: 'Publicity Coordinator',
          status: 'Published',
        },
        {
          id: 'ann-live-2',
          title: 'Draft Midterm Notice',
          excerpt: 'Draft',
          content: 'Draft',
          category: 'General',
          publishedAt: '2026-11-19T10:00:00.000Z',
          author: 'Publicity Coordinator',
          status: 'Draft',
        },
        {
          id: 'ann-live-3',
          title: 'Pending Choir Audition',
          excerpt: 'Pending',
          content: 'Pending',
          category: 'Service',
          publishedAt: '2026-11-19T11:00:00.000Z',
          author: 'Publicity Coordinator',
          status: 'Pending Review',
        },
      ]);

      await waitFor(() => {
        expect(document.getElementById('publicity-published-count')).toHaveTextContent('1');
      });

      expect(getAnnSpy).toHaveBeenCalledTimes(1);
      expect(document.getElementById('publicity-pending-count')).toHaveTextContent('1');
      expect(document.getElementById('publicity-draft-count')).toHaveTextContent('1');
      expect(document.getElementById('publicity-events-count')).toHaveTextContent('1');
      expect(document.getElementById('publicity-published-badge')).toHaveTextContent('1 Published');
      expect(screen.getByText('Live Campus Prayer Week')).toBeInTheDocument();
      expect(screen.queryByText(/Semester Prayer Retreat Announcement/i)).not.toBeInTheDocument();
    });

    it('renders explicit empty state with zero counts when live announcements response is empty', async () => {
      vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([]);
      vi.spyOn(eventsService, 'getEvents').mockResolvedValue([]);

      render(
        <MemoryRouter>
          <AdminPublicityDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(document.getElementById('publicity-announcements-empty')).toBeInTheDocument();
      });

      expect(document.getElementById('publicity-published-count')).toHaveTextContent('0');
      expect(document.getElementById('publicity-published-badge')).toHaveTextContent('0 Published');
      expect(screen.queryByText(/Semester Prayer Retreat Announcement/i)).not.toBeInTheDocument();
    });

    it('renders accessible error alert and retry button when live announcement fetch fails without seeded fallback', async () => {
      const getAnnSpy = vi
        .spyOn(announcementsService, 'getAnnouncements')
        .mockRejectedValueOnce(new Error('503 Service Unavailable'))
        .mockResolvedValueOnce([]);
      vi.spyOn(eventsService, 'getEvents').mockResolvedValue([]);

      render(
        <MemoryRouter>
          <AdminPublicityDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        const errAlert = document.getElementById('publicity-dashboard-error');
        expect(errAlert).toBeInTheDocument();
        expect(errAlert).toHaveTextContent('503 Service Unavailable');
      });

      expect(document.getElementById('publicity-published-count')).toHaveTextContent('Unavailable');
      expect(screen.queryByText(/Semester Prayer Retreat Announcement/i)).not.toBeInTheDocument();

      fireEvent.click(document.getElementById('publicity-retry-btn')!);

      await waitFor(() => {
        expect(getAnnSpy).toHaveBeenCalledTimes(2);
        expect(document.getElementById('publicity-announcements-empty')).toBeInTheDocument();
      });
    });

    it('does not fetch announcements when announcements.view permission is absent', async () => {
      const getAnnSpy = vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([]);
      const getEvtSpy = vi.spyOn(eventsService, 'getEvents').mockResolvedValue([]);
      mockOutletContext = {
        activeRole: 'Publicity Coordinator',
        contentItems: [],
        members: [],
        hasPermission: () => false,
      };

      render(
        <MemoryRouter>
          <AdminPublicityDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(getAnnSpy).not.toHaveBeenCalled();
        expect(getEvtSpy).not.toHaveBeenCalled();
      });
    });

    it('exposes Bible Study upload & edit module to Publicity Coordinator and navigates to /admin/bible-study', async () => {
      vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([]);
      vi.spyOn(eventsService, 'getEvents').mockResolvedValue([]);

      const pubPerms = computeEffectivePermissions('Publicity Coordinator');
      expect(pubPerms['bibleStudy.view']).toBe(true);
      expect(pubPerms['bibleStudy.create']).toBe(true);
      expect(pubPerms['bibleStudy.edit']).toBe(true);
      expect(pubPerms['bibleStudy.import']).toBe(true);
      expect(pubPerms['bibleStudy.publish']).toBe(true);

      render(
        <MemoryRouter>
          <AdminPublicityDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(document.getElementById('publicity-bible-study-badge')).not.toHaveTextContent('Loading...');
      });

      const bsCard = document.getElementById('publicity-module-bible-study');
      expect(bsCard).toBeInTheDocument();
      expect(bsCard).toHaveTextContent(/Upload & Edit Bible Study/i);

      fireEvent.click(bsCard!);
      expect(mockNavigate).toHaveBeenCalledWith('/admin/bible-study');
    });
  });

  describe('AdminFSAdmissions Active Class Dropdown Filtering (Fix 2)', () => {
    it('excludes archived classes (including Teachers Class 1794817645826 with status Archived) from approval dropdown', async () => {
      APP_CONFIG.features.useMockServices = false;

      vi.spyOn(fsService, 'getAdminAdmissions').mockResolvedValue([
        {
          id: 'adm-pending-1',
          userId: 'usr-pending-1',
          applicantName: 'Pending Applicant',
          applicantEmail: 'pending@example.com',
          applicantLevel: '100 Level',
          testimony: 'My testimony',
          status: 'Pending',
          assignedClassId: null,
          reviewedBy: null,
          reviewedAt: null,
          reviewNotes: null,
          createdAt: '2026-10-01T00:00:00.000Z',
        },
      ]);

      vi.spyOn(fsService, 'getClasses').mockResolvedValue([
        // Simulate raw normalized objects from fsService.getClasses
        {
          id: 'cls-archived-teachers',
          name: 'Teachers Class 1794817645826',
          academicSession: '2025/2026',
          isActive: false,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'cls-active-alpha',
          name: 'Cohort Alpha Active',
          academicSession: '2025/2026',
          isActive: true,
          createdAt: '2026-02-01T00:00:00.000Z',
        },
      ]);

      render(
        <MemoryRouter>
          <AdminFSAdmissions />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Pending Applicant')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /View Dossier/i }));

      await waitFor(() => {
        expect(document.getElementById('fs-assigned-class-id-select')).toBeInTheDocument();
      });

      const select = document.getElementById('fs-assigned-class-id-select') as HTMLSelectElement;
      const optionTexts = Array.from(select.options).map((o) => o.text);

      expect(select.value).toBe('cls-active-alpha');
      expect(optionTexts.some((t) => t.includes('Cohort Alpha Active'))).toBe(true);
      expect(optionTexts.some((t) => t.includes('Teachers Class 1794817645826'))).toBe(false);
    });
  });

  describe('FSMaterials Copy & Production DevTools Config (Fix 5)', () => {
    it('displays user-facing enrollment/assignment authorization copy instead of internal GET /api/fs/manual endpoint wording', () => {
      render(
        <MemoryRouter>
          <FSMaterials />
        </MemoryRouter>
      );

      const screenEl = document.getElementById('fs-materials-screen')!;
      expect(screenEl).toHaveTextContent(
        'Access to FS materials is verified securely using your enrollment or teaching assignment.'
      );
      expect(screenEl).not.toHaveTextContent('GET /api/fs/manual');
      expect(screenEl).not.toHaveTextContent('/api/fs/manual');
    });

    it('disables DevTools simulations by default unless VITE_ENABLE_DEV_TOOLS is explicitly "true"', () => {
      expect(APP_CONFIG.features.enableDevSimulations).toBe(false);
    });
  });
});
