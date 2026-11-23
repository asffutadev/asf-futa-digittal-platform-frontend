/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import NavigationDrawer, { isDrawerRouteActive } from '../NavigationDrawer';
import { UserProfile } from '../../types';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockMemberUser: UserProfile = {
  id: 'usr-1',
  name: 'Brother Timothy',
  email: 'timothy@futa.edu.ng',
  role: 'Member',
  roles: ['Member'],
  department: 'Media',
  academicLevel: '400 Level',
  level: '400L',
  gender: 'Male',
  phoneNumber: '08012345678',
  membershipStatus: 'Active Student',
};

const mockAdminUser: UserProfile = {
  id: 'usr-admin',
  name: 'Sister Deborah',
  email: 'deborah@futa.edu.ng',
  role: 'President / Executive',
  roles: ['President / Executive'],
  department: 'Executive',
  academicLevel: '500 Level',
  level: '500L',
  gender: 'Female',
  phoneNumber: '08098765432',
  membershipStatus: 'Active Student',
};

describe('NavigationDrawer accessibility, touch targets, and focus management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not render content when isOpen is false', () => {
    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={false}
          onClose={vi.fn()}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders modal dialog semantics and accessible label when open', () => {
    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={vi.fn()}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-label', 'Member navigation drawer');
  });

  it('has accessible close control with at least 44px by 44px target', () => {
    const handleClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={handleClose}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    const closeBtn = screen.getByLabelText(/close navigation drawer/i);
    expect(closeBtn).toBeInTheDocument();
    expect(closeBtn.className).toContain('min-w-[44px]');
    expect(closeBtn.className).toContain('min-h-[44px]');

    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('closes when Escape key is pressed', () => {
    const handleClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={handleClose}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('traps Tab focus within the modal drawer', () => {
    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={vi.fn()}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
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

    // Simulate Shift+Tab on first element
    firstElement.focus();
    expect(document.activeElement).toBe(firstElement);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    // Focus wraps to last element
    expect(document.activeElement).toBe(lastElement);

    // Simulate Tab on last element
    lastElement.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: false });
    // Focus wraps to first element
    expect(document.activeElement).toBe(firstElement);
  });

  it('restores focus to previous active element upon close', () => {
    const triggerBtn = document.createElement('button');
    triggerBtn.setAttribute('id', 'mock-hamburger-trigger');
    document.body.appendChild(triggerBtn);
    triggerBtn.focus();
    expect(document.activeElement).toBe(triggerBtn);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={vi.fn()}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    unmount();
    expect(document.activeElement).toBe(triggerBtn);
    document.body.removeChild(triggerBtn);
  });

  it('displays member destinations and navigates on item click', () => {
    const handleClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={handleClose}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    const bibleBtn = screen.getByRole('button', { name: /holy bible/i });
    expect(bibleBtn).toBeInTheDocument();

    fireEvent.click(bibleBtn);
    expect(mockNavigate).toHaveBeenCalledWith('/bible');
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('enforces executive portal conditional visibility based on admin role', () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={vi.fn()}
          currentUser={mockMemberUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.queryByText(/executive portal/i)).not.toBeInTheDocument();
    expect(document.getElementById('drawer-admin-shortcut-btn')).not.toBeInTheDocument();

    rerender(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={vi.fn()}
          currentUser={mockAdminUser}
          onLogout={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/executive portal/i)).toBeInTheDocument();
    const adminBtn = document.getElementById('drawer-admin-shortcut-btn');
    expect(adminBtn).toBeInTheDocument();
    expect(adminBtn?.className).toContain('min-h-[44px]');
  });

  it('supports the full logout confirmation sequence with accessible touch targets', async () => {
    const handleLogout = vi.fn().mockResolvedValue(undefined);
    const handleClose = vi.fn();

    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={handleClose}
          currentUser={mockMemberUser}
          onLogout={handleLogout}
        />
      </MemoryRouter>
    );

    const logoutTrigger = document.getElementById('drawer-logout-trigger');
    expect(logoutTrigger).toBeInTheDocument();
    expect(logoutTrigger?.className).toContain('min-h-[44px]');

    fireEvent.click(logoutTrigger!);

    expect(screen.getByText(/are you sure you want to sign out\?/i)).toBeInTheDocument();
    const confirmBtn = document.getElementById('drawer-logout-confirm');
    const cancelBtn = document.getElementById('drawer-logout-cancel');

    expect(confirmBtn).toBeInTheDocument();
    expect(confirmBtn?.className).toContain('min-h-[44px]');
    expect(cancelBtn).toBeInTheDocument();
    expect(cancelBtn?.className).toContain('min-h-[44px]');

    // Cancel sequence
    fireEvent.click(cancelBtn!);
    expect(screen.queryByText(/are you sure you want to sign out\?/i)).not.toBeInTheDocument();
    expect(handleLogout).not.toHaveBeenCalled();

    // Confirm sequence
    fireEvent.click(document.getElementById('drawer-logout-trigger')!);
    fireEvent.click(document.getElementById('drawer-logout-confirm')!);
    await waitFor(() => {
      expect(handleLogout).toHaveBeenCalledTimes(1);
      expect(handleClose).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  it('awaits pending logout response before closing or navigating and prevents duplicate submissions', async () => {
    let resolveLogout!: () => void;
    const handleLogout = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve;
        })
    );
    const handleClose = vi.fn();

    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={handleClose}
          currentUser={mockMemberUser}
          onLogout={handleLogout}
        />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('drawer-logout-trigger')!);
    const confirmBtn = document.getElementById('drawer-logout-confirm') as HTMLButtonElement;
    const cancelBtn = document.getElementById('drawer-logout-cancel') as HTMLButtonElement;

    fireEvent.click(confirmBtn);
    expect(handleLogout).toHaveBeenCalledTimes(1);
    expect(confirmBtn).toBeDisabled();
    expect(cancelBtn).toBeDisabled();
    expect(confirmBtn).toHaveTextContent('Signing Out...');

    // Navigation and drawer closure must wait for backend completion
    expect(handleClose).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();

    // Duplicate click and Escape / backdrop close are ignored while in flight
    fireEvent.click(confirmBtn);
    fireEvent.click(document.getElementById('drawer-backdrop')!);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handleLogout).toHaveBeenCalledTimes(1);
    expect(handleClose).not.toHaveBeenCalled();

    resolveLogout();

    await waitFor(() => {
      expect(handleClose).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  it('displays error feedback, preserves open drawer, and allows retry when logout fails', async () => {
    const handleLogout = vi
      .fn()
      .mockRejectedValueOnce(new Error('Server failed to invalidate session.'))
      .mockResolvedValueOnce(undefined);
    const handleClose = vi.fn();

    render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={handleClose}
          currentUser={mockMemberUser}
          onLogout={handleLogout}
        />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('drawer-logout-trigger')!);
    fireEvent.click(document.getElementById('drawer-logout-confirm')!);

    await waitFor(() => {
      const alert = document.getElementById('drawer-logout-error');
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveTextContent('Server failed to invalidate session.');
    });

    expect(handleClose).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();

    const retryBtn = document.getElementById('drawer-logout-confirm') as HTMLButtonElement;
    expect(retryBtn).not.toBeDisabled();
    expect(retryBtn).toHaveTextContent('Retry Sign Out');

    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(handleLogout).toHaveBeenCalledTimes(2);
      expect(handleClose).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/');
    });
  });

  it('does not navigate or throw if unmounted while logout is still pending', async () => {
    let resolveLogout!: () => void;
    const handleLogout = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve;
        })
    );
    const handleClose = vi.fn();

    const { unmount } = render(
      <MemoryRouter initialEntries={['/home']}>
        <NavigationDrawer
          isOpen={true}
          onClose={handleClose}
          currentUser={mockMemberUser}
          onLogout={handleLogout}
        />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('drawer-logout-trigger')!);
    fireEvent.click(document.getElementById('drawer-logout-confirm')!);

    unmount();
    resolveLogout();
    await Promise.resolve();

    expect(handleClose).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  describe('isDrawerRouteActive helper unit tests', () => {
    it('matches exact /home route only', () => {
      expect(isDrawerRouteActive('/home', '/home')).toBe(true);
      expect(isDrawerRouteActive('/home/subpath', '/home')).toBe(false);
      expect(isDrawerRouteActive('/', '/home')).toBe(false);
    });

    it('matches /bible and nested bible reader subpaths', () => {
      expect(isDrawerRouteActive('/bible', '/bible')).toBe(true);
      expect(isDrawerRouteActive('/bible/read/genesis/1', '/bible')).toBe(true);
      expect(isDrawerRouteActive('/bible/search', '/bible')).toBe(true);
    });

    it('strictly does not match /bible when navigating /bible-study', () => {
      expect(isDrawerRouteActive('/bible-study', '/bible')).toBe(false);
      expect(isDrawerRouteActive('/bible-study/week-1', '/bible')).toBe(false);
    });

    it('matches /bible-study and its nested subpaths', () => {
      expect(isDrawerRouteActive('/bible-study', '/bible-study')).toBe(true);
      expect(isDrawerRouteActive('/bible-study/outlines/3', '/bible-study')).toBe(true);
      expect(isDrawerRouteActive('/bible', '/bible-study')).toBe(false);
    });

    it('matches general navigation sections and subpaths', () => {
      expect(isDrawerRouteActive('/events', '/events')).toBe(true);
      expect(isDrawerRouteActive('/events/retreat-2026', '/events')).toBe(true);
      expect(isDrawerRouteActive('/announcements', '/announcements')).toBe(true);
      expect(isDrawerRouteActive('/announcements/urgent', '/announcements')).toBe(true);
      expect(isDrawerRouteActive('/hymns', '/hymns')).toBe(true);
      expect(isDrawerRouteActive('/hymns/42', '/hymns')).toBe(true);
    });
  });

  describe('Active state semantics and standardized labels in drawer', () => {
    it('renders standardized labels for Announcements, Events, and Hymns', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <NavigationDrawer
            isOpen={true}
            onClose={vi.fn()}
            currentUser={mockMemberUser}
            onLogout={vi.fn()}
          />
        </MemoryRouter>
      );

      expect(screen.getByRole('button', { name: /^Announcements$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Events$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Hymns$/i })).toBeInTheDocument();
    });

    it('sets aria-current="page" on active item and omits on inactive items', () => {
      render(
        <MemoryRouter initialEntries={['/events']}>
          <NavigationDrawer
            isOpen={true}
            onClose={vi.fn()}
            currentUser={mockMemberUser}
            onLogout={vi.fn()}
          />
        </MemoryRouter>
      );

      const eventsBtn = screen.getByRole('button', { name: /^Events$/i });
      expect(eventsBtn).toHaveAttribute('aria-current', 'page');

      const homeBtn = screen.getByRole('button', { name: /^Home$/i });
      expect(homeBtn).not.toHaveAttribute('aria-current');

      const bibleBtn = screen.getByRole('button', { name: /^Holy Bible$/i });
      expect(bibleBtn).not.toHaveAttribute('aria-current');
    });

    it('sets aria-current="page" for nested /bible route', () => {
      render(
        <MemoryRouter initialEntries={['/bible/read/john/3']}>
          <NavigationDrawer
            isOpen={true}
            onClose={vi.fn()}
            currentUser={mockMemberUser}
            onLogout={vi.fn()}
          />
        </MemoryRouter>
      );

      const bibleBtn = screen.getByRole('button', { name: /^Holy Bible$/i });
      expect(bibleBtn).toHaveAttribute('aria-current', 'page');

      const bibleStudyBtn = screen.getByRole('button', { name: /^Bible Study$/i });
      expect(bibleStudyBtn).not.toHaveAttribute('aria-current');
    });
  });
});

