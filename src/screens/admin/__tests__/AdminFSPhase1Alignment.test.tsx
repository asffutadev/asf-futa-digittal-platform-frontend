/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  resolveUserAdminRoles,
  resolveAdminPortalRoles,
  hasFSAdminAccess,
} from '../../../types/adminTypes';
import { computeEffectivePermissions } from '../../../data/adminData';
import { AdminSidebar } from '../../../components/admin/AdminSidebar';
import { AdminRouteGuard } from '../../../components/admin/AdminRouteGuard';
import { AdminFSCoordinatorDashboard } from '../AdminFSCoordinatorDashboard';
import { AdminFSStudents } from '../AdminFSStudents';
import { AdminFSMaterials } from '../AdminFSMaterials';
import { AdminFSClasses } from '../AdminFSClasses';
import { AdminFSTeachers } from '../AdminFSTeachers';
import { AdminLayout } from '../AdminLayout';
import { fsService } from '../../../services/fs/fs.service';
import { authService } from '../../../services/auth/auth.service';
import { APP_CONFIG } from '../../../config/app.config';
import { Routes, Route, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../config/routes.config';

describe('VP & Fellowship School Phase 1 Alignment', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;
  const originalEnableDevSim = APP_CONFIG.features.enableDevSimulations;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    APP_CONFIG.features.useMockServices = originalUseMock;
    APP_CONFIG.features.enableDevSimulations = originalEnableDevSim;
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
    APP_CONFIG.features.enableDevSimulations = originalEnableDevSim;
  });

  describe('1. Access Control & Role Boundaries (VP, President, Publicity, Technical Admin)', () => {
    it('grants FS admin permissions ONLY to VP / FS Coordinator, and denies FS admin permissions to Technical Administrator, President, and Publicity Coordinator', () => {
      const vpPerms = computeEffectivePermissions('VP / FS Coordinator');
      const techAdminPerms = computeEffectivePermissions('Technical Administrator');
      const presidentPerms = computeEffectivePermissions('President / Executive');
      const publicityPerms = computeEffectivePermissions('Publicity Coordinator');

      // VP has all FS permissions
      expect(vpPerms['fs.students.view']).toBe(true);
      expect(vpPerms['fs.admissions.review']).toBe(true);
      expect(vpPerms['fs.materials.manage']).toBe(true);

      // Technical Administrator has NO FS permissions, only technicalAdmin
      expect(Object.keys(techAdminPerms).some(k => k.startsWith('fs.') && Boolean(techAdminPerms[k as keyof typeof techAdminPerms]))).toBe(false);
      expect(techAdminPerms['system.technicalAdmin']).toBe(true);

      // President does NOT have any FS permissions
      expect(Object.keys(presidentPerms).some(k => k.startsWith('fs.') && Boolean(presidentPerms[k as keyof typeof presidentPerms]))).toBe(false);

      // Publicity Coordinator does NOT have any FS permissions
      expect(Object.keys(publicityPerms).some(k => k.startsWith('fs.') && Boolean(publicityPerms[k as keyof typeof publicityPerms]))).toBe(false);
    });

    it('authorizes FS access strictly from Vice President dashboard/office and denies Technical Administrator, President, and Publicity Coordinator', () => {
      const vpSession = {
        dashboards: ['vice-president'],
        capabilities: [],
      };
      const presidentSession = {
        dashboards: ['president'],
        capabilities: [],
      };
      const techHeadPresidentSession = {
        dashboards: ['president'],
        capabilities: ['technical_head'],
      };
      const techHeadOnlySession = {
        dashboards: [],
        capabilities: ['technical_head'],
      };
      const tamperedLocalRoleSession = {
        dashboards: [],
        capabilities: [],
        role: 'VP / FS Coordinator',
      };

      expect(hasFSAdminAccess(vpSession)).toBe(true);
      expect(hasFSAdminAccess(presidentSession)).toBe(false);
      expect(hasFSAdminAccess(techHeadPresidentSession)).toBe(false);
      expect(hasFSAdminAccess(techHeadOnlySession)).toBe(false);
      // When authoritative dashboards array is present and empty, tampered role string must not grant FS access
      expect(hasFSAdminAccess(tamperedLocalRoleSession)).toBe(false);
    });

    it('keeps Technical Administrator separate from normal admin dashboards in resolveUserAdminRoles while allowing portal entry as Technical Administrator via resolveAdminPortalRoles without FS access', () => {
      const techOnlySession = {
        dashboards: [],
        capabilities: ['technical_head'],
      };
      // Technical Head capability is not one of the 3 normal admin dashboards (President, VP, Publicity)
      expect(resolveUserAdminRoles(techOnlySession)).toEqual([]);
      // It resolves Technical Administrator for portal entry (Academic Sessions), but does NOT grant FS access
      expect(resolveAdminPortalRoles(techOnlySession)).toEqual(['Technical Administrator']);
      expect(hasFSAdminAccess(techOnlySession)).toBe(false);

      // Verify a user with both President dashboard and technical_head capability gets both roles
      const dualSession = {
        dashboards: ['president'],
        capabilities: ['technical_head'],
      };
      expect(resolveUserAdminRoles(dualSession)).toEqual(['President / Executive']);
      expect(resolveAdminPortalRoles(dualSession)).toEqual(['President / Executive', 'Technical Administrator']);
    });

    it('allows a user with capabilities: ["technical_head"] and dashboards: [] to enter /admin as Technical Administrator while denying access to /admin/fs/classes', async () => {
      APP_CONFIG.features.useMockServices = false;
      APP_CONFIG.features.enableDevSimulations = false;
      const techOnlyUser = {
        id: 'usr-tech-only',
        name: 'Tech Head Member',
        email: 'tech@futa.edu.ng',
        department: 'Computer Science',
        academicLevel: '400 Level',
        roles: ['Member'],
        dashboards: [],
        capabilities: ['technical_head'],
      };
      localStorage.setItem('asf_user_session', JSON.stringify(techOnlyUser));
      vi.spyOn(authService, 'getMe').mockResolvedValue(techOnlyUser as any);
      vi.spyOn(fsService, 'getClasses').mockResolvedValue([]);
      vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue([]);

      render(
        <MemoryRouter initialEntries={['/admin/fs/classes']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route
                path="fs/classes"
                element={
                  <AdminRouteGuard
                    requiredPermission="fs.classes.manage"
                    moduleName="FS Classes"
                    requiredScope="Fellowship School Classes & Finalization"
                  >
                    <AdminFSClasses />
                  </AdminRouteGuard>
                }
              />
            </Route>
            <Route path="/home" element={<div>Member Home Redirect</div>} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('Technical Administrator').length).toBeGreaterThan(0);
      });
      expect(screen.queryByText('Member Home Redirect')).not.toBeInTheDocument();
      expect(screen.getByText(/Restricted Executive Module/i)).toBeInTheDocument();
      expect(screen.queryByText('Create Class')).not.toBeInTheDocument();
    });

    it('denies AdminLayout and FS route access when /api/auth/me fails with a network error even if localStorage["asf_user_session"] is tampered with VP, President, Publicity, or technical_head privileges', async () => {
      APP_CONFIG.features.useMockServices = false;
      const tamperedSession = {
        id: 'usr-tampered',
        name: 'Tampered Offline User',
        email: 'tampered@futa.edu.ng',
        department: 'Computer Science',
        academicLevel: '300 Level',
        roles: ['VP / FS Coordinator', 'Technical Administrator', 'President / Executive'],
        role: 'VP / FS Coordinator',
        dashboards: ['vice-president', 'president', 'publicity'],
        executiveOffices: [{ id: 'vice-president', name: 'Vice President' }],
        capabilities: ['technical_head'],
      };
      localStorage.setItem('asf_user_session', JSON.stringify(tamperedSession));

      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

      render(
        <MemoryRouter initialEntries={['/admin/fs/classes']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="fs/classes" element={<AdminFSClasses />} />
            </Route>
            <Route path="/home" element={<div>Member Home Redirect</div>} />
            <Route path="/sign-in" element={<div>Sign In Redirect</div>} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/Unable to Verify Administrative Access/i);
      });

      // Must NOT render the protected admin screen or sidebar
      expect(screen.queryByText('FS Classes')).not.toBeInTheDocument();
      // Must NOT treat network error as 401 logout (cached session remains in storage, no /sign-in redirect)
      expect(screen.queryByText('Sign In Redirect')).not.toBeInTheDocument();
      expect(localStorage.getItem('asf_user_session')).not.toBeNull();
    });

    it('blocks legacy role strings in localStorage from granting admin access when authoritative /api/auth/me returns dashboards: [] and capabilities: []', async () => {
      APP_CONFIG.features.useMockServices = false;
      const tamperedLegacyLocal = {
        id: 'usr-legacy-tampered',
        name: 'Member With Tampered Local Role',
        email: 'member@futa.edu.ng',
        department: 'Computer Science',
        academicLevel: '200 Level',
        roles: ['VP / FS Coordinator'],
        role: 'VP / FS Coordinator',
      };
      localStorage.setItem('asf_user_session', JSON.stringify(tamperedLegacyLocal));

      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: {
            id: 'usr-legacy-tampered',
            name: 'Member With Tampered Local Role',
            email: 'member@futa.edu.ng',
            department: 'Computer Science',
            academicLevel: '200 Level',
            roles: ['Member'],
            dashboards: [],
            capabilities: [],
            executiveOffices: [],
          },
        }),
      } as Response);

      render(
        <MemoryRouter initialEntries={['/admin/fs/students']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="fs/students" element={<AdminFSStudents />} />
            </Route>
            <Route path="/home" element={<div>Member Home Redirect</div>} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Member Home Redirect')).toBeInTheDocument();
      });
      expect(screen.queryByText('FS Students')).not.toBeInTheDocument();
    });

    it('redirects unauthenticated /admin/* requests to /sign-in with original destination in location.state.from', async () => {
      APP_CONFIG.features.useMockServices = false;
      APP_CONFIG.features.enableDevSimulations = false;
      vi.spyOn(authService, 'getMe').mockResolvedValue(null as any);

      const SignInProbe: React.FC = () => {
        const loc = useLocation();
        const fromPath = (loc.state as { from?: { pathname?: string } } | null)?.from?.pathname;
        return (
          <div data-testid="signin-probe" data-from={fromPath || ''}>
            Sign In Destination Probe
          </div>
        );
      };

      render(
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<div>Protected Admin Dashboard</div>} />
            </Route>
            <Route path={ROUTES.SIGN_IN} element={<SignInProbe />} />
          </Routes>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId('signin-probe')).toBeInTheDocument();
      });
      expect(screen.getByTestId('signin-probe')).toHaveAttribute('data-from', '/admin/dashboard');
      expect(screen.queryByText('Protected Admin Dashboard')).not.toBeInTheDocument();
    });

    it('denies President access to /admin/system-health and /admin/website-content while denying VP, Publicity, and Tech Admin access to /admin/analytics', async () => {
      APP_CONFIG.features.useMockServices = false;
      APP_CONFIG.features.enableDevSimulations = false;

      const presidentUser = {
        id: 'usr-pres',
        name: 'President User',
        email: 'pres@example.com',
        department: 'Computer Science',
        academicLevel: '400 Level',
        roles: ['Member'],
        dashboards: ['president'],
        executiveOffices: [{ id: 'president', name: 'President' }],
        capabilities: [],
      };
      vi.spyOn(authService, 'getMe').mockResolvedValue(presidentUser as any);

      const { unmount: unmountPresHealth } = render(
        <MemoryRouter initialEntries={['/admin/system-health']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route
                path="system-health"
                element={
                  <AdminRouteGuard
                    requiredPermission="system.health.view"
                    moduleName="System Health & Status"
                    requiredScope="Technical Administration"
                  >
                    <div>System Health Screen</div>
                  </AdminRouteGuard>
                }
              />
            </Route>
          </Routes>
        </MemoryRouter>
      );
      await waitFor(() => {
        expect(document.getElementById('admin-access-denied-screen')).toBeInTheDocument();
      });
      expect(screen.queryByText('System Health Screen')).not.toBeInTheDocument();
      unmountPresHealth();

      const { unmount: unmountPresWebsite } = render(
        <MemoryRouter initialEntries={['/admin/website-content']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route
                path="website-content"
                element={
                  <AdminRouteGuard
                    requiredPermission="website.editCopy"
                    moduleName="Public Website Content Editor"
                    requiredScope="Publicity Coordinator"
                  >
                    <div>Website Content Screen</div>
                  </AdminRouteGuard>
                }
              />
            </Route>
          </Routes>
        </MemoryRouter>
      );
      await waitFor(() => {
        expect(document.getElementById('admin-access-denied-screen')).toBeInTheDocument();
      });
      expect(screen.queryByText('Website Content Screen')).not.toBeInTheDocument();
      unmountPresWebsite();

      for (const nonPresUser of [
        {
          id: 'usr-vp',
          name: 'VP User',
          dashboards: ['vice-president'],
          executiveOffices: [{ id: 'vice-president', name: 'Vice President' }],
          capabilities: [],
        },
        {
          id: 'usr-pub',
          name: 'Publicity User',
          dashboards: ['publicity'],
          executiveOffices: [{ id: 'publicity', name: 'Publicity Coordinator' }],
          capabilities: [],
        },
        {
          id: 'usr-tech',
          name: 'Tech User',
          dashboards: [],
          executiveOffices: [],
          capabilities: ['technical_head'],
        },
      ]) {
        vi.spyOn(authService, 'getMe').mockResolvedValue({
          email: 'user@example.com',
          department: 'Computer Science',
          academicLevel: '400 Level',
          roles: ['Member'],
          ...nonPresUser,
        } as any);

        const { unmount } = render(
          <MemoryRouter initialEntries={['/admin/analytics']}>
            <Routes>
              <Route path="/admin" element={<AdminLayout />}>
                <Route
                  path="analytics"
                  element={
                    <AdminRouteGuard
                      requiredPermission="analytics.view"
                      moduleName="Fellowship Analytics & Overview"
                      requiredScope="President / Executive"
                    >
                      <div>Analytics Screen</div>
                    </AdminRouteGuard>
                  }
                />
              </Route>
            </Routes>
          </MemoryRouter>
        );
        await waitFor(() => {
          expect(document.getElementById('admin-access-denied-screen')).toBeInTheDocument();
        });
        expect(screen.queryByText('Analytics Screen')).not.toBeInTheDocument();
        unmount();
      }
    });
  });

  describe('2. Navigation & Restored FS Screens (AdminSidebar, AdminFSClasses, AdminFSTeachers)', () => {
    it('renders FS Students, FS Admissions, FS Classes, FS Teachers, and FS Study Materials for VP while hiding FS navigation from Technical Administrator and omitting FS Activity Logs', () => {
      const vpPerms = computeEffectivePermissions('VP / FS Coordinator');
      const { unmount } = render(
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <AdminSidebar
            activeRole="VP / FS Coordinator"
            isMobileOpen={false}
            onCloseMobile={() => {}}
            hasPermission={(key) => Boolean(vpPerms[key])}
          />
        </MemoryRouter>
      );

      expect(screen.getByText('FS Students')).toBeInTheDocument();
      expect(screen.getByText('FS Admissions')).toBeInTheDocument();
      expect(screen.getByText('FS Classes')).toBeInTheDocument();
      expect(screen.getByText('FS Teachers')).toBeInTheDocument();
      expect(screen.getByText('FS Study Materials')).toBeInTheDocument();

      expect(screen.queryByText('FS Facilitators')).not.toBeInTheDocument();
      expect(screen.queryByText('FS Classes & Levels')).not.toBeInTheDocument();
      expect(screen.queryByText('FS Activity Logs')).not.toBeInTheDocument();
      unmount();

      // Verify Technical Administrator sees System Configuration / Academic Sessions but NO FS navigation items
      const techPerms = computeEffectivePermissions('Technical Administrator');
      render(
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <AdminSidebar
            activeRole="Technical Administrator"
            isMobileOpen={false}
            onCloseMobile={() => {}}
            hasPermission={(key) => Boolean(techPerms[key])}
          />
        </MemoryRouter>
      );

      expect(screen.queryByText('FS Students')).not.toBeInTheDocument();
      expect(screen.queryByText('FS Admissions')).not.toBeInTheDocument();
      expect(screen.queryByText('FS Classes')).not.toBeInTheDocument();
      expect(screen.queryByText('FS Teachers')).not.toBeInTheDocument();
      expect(screen.queryByText('FS Study Materials')).not.toBeInTheDocument();
      expect(screen.queryByText('FS Activity Logs')).not.toBeInTheDocument();
      expect(screen.getByText('System Configuration')).toBeInTheDocument();
    });

    it('renders AdminFSClasses and AdminFSTeachers using live backend endpoints without fabricated localStorage records, Level 1/2/3 concepts, or Facilitator terminology', async () => {
      vi.spyOn(fsService, 'getClasses').mockResolvedValue([
        {
          id: 'cls-1',
          name: 'Batch A Cohort',
          academicSession: '2025/2026',
          isActive: true,
          createdAt: '2026-01-10T10:00:00.000Z',
        },
      ]);
      vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue([
        {
          id: 'tch-1',
          userId: 'usr-tch-1',
          classId: 'cls-1',
          teacherName: 'Bro. Samuel',
          teacherEmail: 'samuel@futa.edu.ng',
          className: 'Batch A Cohort',
          academicSession: '2025/2026',
          createdAt: '2026-01-12T10:00:00.000Z',
        },
      ]);

      const { unmount } = render(
        <MemoryRouter>
          <AdminFSClasses />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Batch A Cohort')).toBeInTheDocument();
      });
      expect(screen.getByText('FS Classes')).toBeInTheDocument();
      expect(screen.queryByText(/Level 1/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Level 2/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Level 3/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Facilitator/i)).not.toBeInTheDocument();
      expect(localStorage.getItem('asf_fs_classes')).toBeNull();
      unmount();

      render(
        <MemoryRouter>
          <AdminFSTeachers />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('Bro. Samuel')[0]).toBeInTheDocument();
      });
      expect(screen.getByText('FS Teachers')).toBeInTheDocument();
      expect(screen.queryByText(/Level 1/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Level 2/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Level 3/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Facilitators/i)).not.toBeInTheDocument();
      expect(localStorage.getItem('asf_fs_teachers')).toBeNull();
    });

    it('supports class finalization with selected graduates and requires explicit confirmNoGraduates when zero graduates are selected', async () => {
      vi.spyOn(fsService, 'getClasses').mockResolvedValue([
        {
          id: 'cls-alpha',
          name: 'Alpha Cohort',
          academicSession: '2025/2026',
          isActive: true,
          createdAt: '2026-01-10T10:00:00.000Z',
        },
      ]);
      vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue([]);
      vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue([
        {
          id: 'stud-1',
          userId: 'usr-1',
          studentName: 'Grace Adebayo',
          studentEmail: 'grace@futa.edu.ng',
          classId: 'cls-alpha',
          status: 'Active',
          createdAt: '2026-03-01T10:00:00.000Z',
        },
      ]);
      const finalizeSpy = vi.spyOn(fsService, 'finalizeClass').mockResolvedValue({
        classId: 'cls-alpha',
        graduatedCount: 0,
        notCompletedCount: 1,
        finalizedAt: '2026-04-01T10:00:00.000Z',
      });

      render(
        <MemoryRouter>
          <AdminFSClasses />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Alpha Cohort')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('finalize-class-btn-cls-alpha'));

      await waitFor(() => {
        expect(screen.getByText('Grace Adebayo')).toBeInTheDocument();
      });

      // Attempting to submit with 0 graduates without checking confirmNoGraduates shows validation error
      fireEvent.click(screen.getByText(/Finalize Class \(0 Graduates\)/i));
      expect(finalizeSpy).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent(/Confirm finalizing with zero graduates/i);

      // Check confirmNoGraduates and submit
      const confirmCheckbox = document.getElementById('confirm-no-graduates-checkbox') as HTMLInputElement;
      fireEvent.click(confirmCheckbox);
      fireEvent.click(screen.getByText(/Finalize Class \(0 Graduates\)/i));

      await waitFor(() => {
        expect(finalizeSpy).toHaveBeenCalledWith('cls-alpha', {
          graduates: [],
          confirmNoGraduates: true,
        });
      });
    });
  });

  describe('3. AdminFSCoordinatorDashboard Live Data & Error Handling', () => {
    it('loads live student roster and admission counts from fsService without reading localStorage', async () => {
      vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue([
        {
          id: 'stud-1',
          userId: 'usr-1',
          studentName: 'Adaobi Okafor',
          studentEmail: 'adaobi@futa.edu.ng',
          classId: 'cls-1',
          status: 'Active',
          createdAt: '2026-02-01T10:00:00.000Z',
        },
      ]);
      vi.spyOn(fsService, 'getAdminAdmissions').mockResolvedValue([
        {
          id: 'adm-1',
          userId: 'usr-2',
          applicantName: 'Boluwatife Adeyemi',
          applicantEmail: 'bolu@futa.edu.ng',
          applicantLevel: '200 Level',
          testimony: 'Saved by grace.',
          status: 'Pending',
          assignedClassId: null,
          reviewedBy: null,
          reviewedAt: null,
          reviewNotes: null,
          createdAt: '2026-02-02T10:00:00.000Z',
        },
      ]);

      render(
        <MemoryRouter>
          <AdminFSCoordinatorDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Adaobi Okafor')).toBeInTheDocument();
        expect(screen.getByText('Boluwatife Adeyemi')).toBeInTheDocument();
      });

      expect(localStorage.getItem('asf_fs_students')).toBeNull();
      expect(localStorage.getItem('asf_fs_teachers')).toBeNull();
      expect(localStorage.getItem('asf_fs_activities')).toBeNull();
    });

    it('renders an explicit error alert banner when backend fetch fails', async () => {
      vi.spyOn(fsService, 'getStudentRoster').mockRejectedValue(new Error('Backend service unreachable'));
      vi.spyOn(fsService, 'getAdminAdmissions').mockResolvedValue([]);

      render(
        <MemoryRouter>
          <AdminFSCoordinatorDashboard />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent('Backend service unreachable');
      });
    });
  });

  describe('4. AdminFSStudents: Class Finalization Contract Copy, Not Completed Filter, & Confirmed Withdrawal', () => {
    it('describes class finalization accurately without automatic-examination claims, supports Not Completed status filtering, and confirms active student withdrawal', async () => {
      vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue([
        {
          id: 'stud-active-1',
          userId: 'usr-active-1',
          studentName: 'Chukwuma Eze',
          studentEmail: 'chukwuma@futa.edu.ng',
          classId: 'cls-alpha',
          status: 'Active',
          createdAt: '2026-03-01T10:00:00.000Z',
        },
        {
          id: 'stud-nc-2',
          userId: 'usr-nc-2',
          studentName: 'Funmilayo Oni',
          studentEmail: 'funmi@futa.edu.ng',
          classId: 'cls-alpha',
          status: 'Not Completed',
          createdAt: '2026-03-01T10:00:00.000Z',
        },
      ]);
      const withdrawSpy = vi.spyOn(fsService, 'withdrawStudent').mockResolvedValue({
        id: 'stud-active-1',
        status: 'Withdrawn',
        withdrawnAt: '2026-03-10T10:00:00.000Z',
      });

      render(
        <MemoryRouter>
          <AdminFSStudents />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
        expect(screen.getAllByText('Funmilayo Oni')[0]).toBeInTheDocument();
      });

      // Verify accurate class finalization copy and absence of automatic examination graduation claims
      expect(screen.getByText(/POST \/api\/fs\/classes\/:id\/finalize/i)).toBeInTheDocument();
      expect(screen.queryByText(/automatically by the backend when a student passes all required examinations/i)).not.toBeInTheDocument();

      // Verify obsolete controls are absent
      expect(screen.queryByText(/Enroll New Student/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Bulk Graduate/i)).not.toBeInTheDocument();
      expect(screen.queryByTestId('roster-graduate-btn-stud-active-1')).not.toBeInTheDocument();

      // Filter by Not Completed status
      const statusSelect = screen.getByLabelText('Filter by student status') as HTMLSelectElement;
      fireEvent.change(statusSelect, { target: { value: 'Not Completed' } });
      expect(screen.getAllByText('Funmilayo Oni')[0]).toBeInTheDocument();
      expect(screen.queryByText('Chukwuma Eze')).not.toBeInTheDocument();

      // Reset filter to ALL
      fireEvent.change(statusSelect, { target: { value: 'ALL' } });
      expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();

      // Click Withdraw button -> opens confirmation dialog first without calling API immediately
      const withdrawBtn = screen.getAllByTestId('roster-withdraw-btn-stud-active-1')[0];
      fireEvent.click(withdrawBtn);

      expect(withdrawSpy).not.toHaveBeenCalled();
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveTextContent('Confirm Student Withdrawal');
      expect(dialog).toHaveTextContent('Chukwuma Eze');

      // Confirm withdrawal
      const confirmBtn = screen.getByText('Confirm Withdraw');
      fireEvent.click(confirmBtn);

      await waitFor(() => {
        expect(withdrawSpy).toHaveBeenCalledWith('stud-active-1');
      });
    });

    it('retrieves student details using student record id (not userId) and triggers student roster export', async () => {
      vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue([
        {
          id: 'stud-record-99',
          userId: 'usr-99',
          studentName: 'Deborah Ade',
          studentEmail: 'deborah@futa.edu.ng',
          classId: 'cls-omega',
          status: 'Active',
          createdAt: '2026-03-01T10:00:00.000Z',
        },
      ]);
      const getStudentByIdSpy = vi.spyOn(fsService, 'getStudentById').mockResolvedValue({
        id: 'stud-record-99',
        userId: 'usr-99',
        studentName: 'Deborah Ade',
        studentEmail: 'deborah@futa.edu.ng',
        classId: 'cls-omega',
        status: 'Active',
        createdAt: '2026-03-01T10:00:00.000Z',
      });
      const exportSpy = vi.spyOn(fsService, 'exportStudents').mockResolvedValue(
        new Blob(['dummy csv'], { type: 'text/csv' })
      );

      render(
        <MemoryRouter>
          <AdminFSStudents />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('Deborah Ade')[0]).toBeInTheDocument();
      });

      // Click details button
      const detailsBtn = screen.getAllByTestId('roster-details-btn-stud-record-99')[0];
      fireEvent.click(detailsBtn);

      await waitFor(() => {
        expect(getStudentByIdSpy).toHaveBeenCalledWith('stud-record-99');
      });
      expect(screen.getByText('Fellowship School Student Details')).toBeInTheDocument();
      expect(screen.getByText('stud-record-99')).toBeInTheDocument();

      // Trigger Export CSV
      const exportBtn = screen.getByTitle('Export students CSV');
      fireEvent.click(exportBtn);

      await waitFor(() => {
        expect(exportSpy).toHaveBeenCalled();
      });
    });
  });

  describe('5. AdminFSMaterials: PDF Validation & 20 MiB Limit', () => {
    it('rejects non-PDF files, allows PDF files >5MB up to 20MB, and rejects PDF files >20MB', async () => {
      const uploadSpy = vi.spyOn(fsService, 'uploadManual').mockResolvedValue({
        id: 'man-1',
        fileName: 'FS_Global_Manual_8MB.pdf',
      });

      render(
        <MemoryRouter>
          <AdminFSMaterials />
        </MemoryRouter>
      );

      const fileInput = screen.getByLabelText('Select Fellowship School Manual PDF file') as HTMLInputElement;

      // 1. Reject non-PDF file
      const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
      fireEvent.change(fileInput, { target: { files: [txtFile] } });

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/Invalid file format/i);
      });
      expect(uploadSpy).not.toHaveBeenCalled();

      // 2. Reject >20 MiB PDF file (20 MiB + 1 byte)
      const over20MbPdf = new File(['%PDF-1.4'], 'Oversized_21MB.pdf', {
        type: 'application/pdf',
      });
      Object.defineProperty(over20MbPdf, 'size', { value: 20 * 1024 * 1024 + 1 });
      fireEvent.change(fileInput, { target: { files: [over20MbPdf] } });

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/20 MB maximum limit/i);
      });
      const uploadBtn = screen.getByText('Upload Manual PDF').closest('button')!;
      expect(uploadBtn).toBeDisabled();
      expect(uploadSpy).not.toHaveBeenCalled();

      // 3. Accept 8MB PDF file (and exact 20 MiB boundary) and upload
      const exact20MbPdf = new File(['%PDF-1.4'], 'FS_Global_Manual_20MB.pdf', {
        type: 'application/pdf',
      });
      Object.defineProperty(exact20MbPdf, 'size', { value: 20 * 1024 * 1024 });
      fireEvent.change(fileInput, { target: { files: [exact20MbPdf] } });

      expect(uploadBtn).not.toBeDisabled();
      fireEvent.click(uploadBtn);

      await waitFor(() => {
        expect(uploadSpy).toHaveBeenCalledWith(exact20MbPdf);
      });
    });
  });
});
