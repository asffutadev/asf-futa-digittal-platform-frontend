/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminSidebar, isAdminRouteActive } from '../AdminSidebar';
import { computeEffectivePermissions } from '../../../data/adminData';
import { PermissionKey } from '../../../types/adminTypes';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('AdminSidebar accessibility, mobile drawer, and permission visibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders persistent desktop sidebar landmark', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>
    );

    const aside = screen.getByRole('complementary');
    expect(aside).toBeInTheDocument();
    expect(aside.className).toContain('hidden lg:block');
    expect(aside).toHaveAttribute('aria-label', 'Administrative navigation');
  });

  it('renders modal dialog semantics for mobile slide-over drawer when isMobileOpen is true', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={true}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-label', 'Administrative navigation drawer');
  });

  it('renders accessible mobile close button with minimum 44px by 44px target', () => {
    const handleClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={true}
          onCloseMobile={handleClose}
        />
      </MemoryRouter>
    );

    const closeBtn = document.getElementById('admin-sidebar-close-btn');
    expect(closeBtn).toBeInTheDocument();
    expect(closeBtn?.className).toContain('min-w-[44px]');
    expect(closeBtn?.className).toContain('min-h-[44px]');
    expect(closeBtn).toHaveAttribute('aria-label', 'Close admin navigation drawer');

    fireEvent.click(closeBtn!);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('closes mobile drawer on Escape key press', () => {
    const handleClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={true}
          onCloseMobile={handleClose}
        />
      </MemoryRouter>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('traps Tab focus inside mobile drawer while open', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={true}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>
    );

    const dialog = screen.getByRole('dialog');
    const focusableElements = dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    );
    expect(focusableElements.length).toBeGreaterThan(1);

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    firstElement.focus();
    expect(document.activeElement).toBe(firstElement);

    // Shift+Tab from first element wraps to last
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(lastElement);

    // Tab from last element wraps to first
    lastElement.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: false });
    expect(document.activeElement).toBe(firstElement);
  });

  it('restores focus to previous active element when mobile drawer unmounts', () => {
    const triggerBtn = document.createElement('button');
    triggerBtn.setAttribute('id', 'admin-opener-btn');
    document.body.appendChild(triggerBtn);
    triggerBtn.focus();
    expect(document.activeElement).toBe(triggerBtn);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={true}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>
    );

    unmount();
    expect(document.activeElement).toBe(triggerBtn);
    document.body.removeChild(triggerBtn);
  });

  it('renders presidential navigation items when activeRole is President / Executive', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('PRESIDENTIAL WORKSPACE')).toBeInTheDocument();
    expect(screen.getByText('PRESIDENTIAL DESKS')).toBeInTheDocument();
    expect(screen.getByText('Fellowship Roster')).toBeInTheDocument();
    expect(screen.getByText('Executive Handover')).toBeInTheDocument();
  });

  it('filters navigation items based on hasPermission callback', () => {
    const mockHasPermission = vi.fn((key: string) => {
      // Only permit announcements.view
      return key === 'announcements.view' || key === 'dashboard.view';
    });

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="Publicity Coordinator"
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
          hasPermission={mockHasPermission}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('EXECUTIVE CONTEXT')).toBeInTheDocument();
    expect(screen.getByText('Announcements')).toBeInTheDocument();
    expect(screen.queryByText('Bible Study')).not.toBeInTheDocument();
    expect(screen.queryByText('Members Directory')).not.toBeInTheDocument();
    expect(screen.queryByText('System Health')).not.toBeInTheDocument();
  });

  it('shows Bible Study navigation link to Publicity Coordinator and navigates to /admin/bible-study', () => {
    const pubPerms = computeEffectivePermissions('Publicity Coordinator');
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="Publicity Coordinator"
          isMobileOpen={false}
          onCloseMobile={vi.fn()}
          hasPermission={(key: PermissionKey) => Boolean(pubPerms[key])}
        />
      </MemoryRouter>
    );

    const bibleStudyBtn = document.getElementById('admin-nav-bible-study');
    expect(bibleStudyBtn).toBeInTheDocument();
    expect(bibleStudyBtn).toHaveTextContent('Bible Study');

    fireEvent.click(bibleStudyBtn!);
    expect(mockNavigate).toHaveBeenCalledWith('/admin/bible-study');
  });

  it('navigates to destination and closes mobile drawer on nav item click', () => {
    const handleClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminSidebar
          activeRole="President / Executive"
          isMobileOpen={true}
          onCloseMobile={handleClose}
        />
      </MemoryRouter>
    );

    const rosterBtn = document.getElementById('admin-nav-president-roster');
    expect(rosterBtn).toBeInTheDocument();
    expect(rosterBtn?.className).toContain('min-h-[44px]');

    fireEvent.click(rosterBtn!);
    expect(mockNavigate).toHaveBeenCalledWith('/admin/members');
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  describe('isAdminRouteActive helper unit tests', () => {
    it('matches exact admin paths', () => {
      expect(isAdminRouteActive('/admin/dashboard', '/admin/dashboard')).toBe(true);
      expect(isAdminRouteActive('/admin/members', '/admin/members')).toBe(true);
      expect(isAdminRouteActive('/admin/members', '/admin/dashboard')).toBe(false);
    });

    it('matches subpaths of admin modules', () => {
      expect(isAdminRouteActive('/admin/members/new', '/admin/members')).toBe(true);
      expect(isAdminRouteActive('/admin/governance/policy-1', '/admin/governance')).toBe(true);
    });

    it('handles president-programs alias mapping to /admin/events', () => {
      expect(isAdminRouteActive('/admin/events', '/admin/programs', 'president-programs')).toBe(true);
      expect(isAdminRouteActive('/admin/events/new', '/admin/programs', 'president-programs')).toBe(true);
      expect(isAdminRouteActive('/admin/programs', '/admin/programs', 'president-programs')).toBe(true);
    });
  });

  describe('Admin navigation active state semantics', () => {
    it('sets aria-current="page" on the active admin module and omits on others', () => {
      render(
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <AdminSidebar
            activeRole="President / Executive"
            isMobileOpen={false}
            onCloseMobile={vi.fn()}
          />
        </MemoryRouter>
      );

      const dashboardBtn = document.getElementById('admin-nav-president-dashboard');
      expect(dashboardBtn).toHaveAttribute('aria-current', 'page');

      const rosterBtn = document.getElementById('admin-nav-president-roster');
      expect(rosterBtn).not.toHaveAttribute('aria-current');
    });

    it('sets aria-current="page" on nested subpath route', () => {
      render(
        <MemoryRouter initialEntries={['/admin/members/edit/usr-123']}>
          <AdminSidebar
            activeRole="President / Executive"
            isMobileOpen={false}
            onCloseMobile={vi.fn()}
          />
        </MemoryRouter>
      );

      const rosterBtn = document.getElementById('admin-nav-president-roster');
      expect(rosterBtn).toHaveAttribute('aria-current', 'page');

      const dashboardBtn = document.getElementById('admin-nav-president-dashboard');
      expect(dashboardBtn).not.toHaveAttribute('aria-current');
    });
  });
});

