/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminHeader } from '../AdminHeader';
import { AdminRole } from '../../../types/adminTypes';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('AdminHeader accessibility, touch targets, and controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders mobile navigation toggle with accessible target and aria-expanded state', () => {
    const handleToggleNav = vi.fn();
    const { rerender } = render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminHeader
          activeRole="President / Executive"
          onRoleChange={vi.fn()}
          onToggleMobileNav={handleToggleNav}
          isMobileNavOpen={false}
        />
      </MemoryRouter>
    );

    const toggleBtn = document.getElementById('admin-mobile-nav-trigger');
    expect(toggleBtn).toBeInTheDocument();
    expect(toggleBtn?.className).toContain('min-w-[44px]');
    expect(toggleBtn?.className).toContain('min-h-[44px]');
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(toggleBtn).toHaveAttribute('aria-label', 'Open Navigation Drawer');

    fireEvent.click(toggleBtn!);
    expect(handleToggleNav).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminHeader
          activeRole="President / Executive"
          onRoleChange={vi.fn()}
          onToggleMobileNav={handleToggleNav}
          isMobileNavOpen={true}
        />
      </MemoryRouter>
    );

    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(toggleBtn).toHaveAttribute('aria-label', 'Close Navigation Drawer');
  });

  it('renders role selector with 44px target, popup semantics, and expanded state', () => {
    const handleRoleChange = vi.fn();
    const availableRoles: AdminRole[] = ['President / Executive', 'VP / FS Coordinator'];

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminHeader
          activeRole="President / Executive"
          onRoleChange={handleRoleChange}
          availableRoles={availableRoles}
          onToggleMobileNav={vi.fn()}
          isMobileNavOpen={false}
        />
      </MemoryRouter>
    );

    const roleBtn = document.getElementById('admin-role-selector-trigger');
    expect(roleBtn).toBeInTheDocument();
    expect(roleBtn?.className).toContain('min-h-[44px]');
    expect(roleBtn).toHaveAttribute('aria-haspopup', 'menu');
    expect(roleBtn).toHaveAttribute('aria-expanded', 'false');

    // Open dropdown
    fireEvent.click(roleBtn!);
    expect(roleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // Select role
    const fsOption = screen.getByText('VP / FS Coordinator');
    fireEvent.click(fsOption);

    expect(handleRoleChange).toHaveBeenCalledWith('VP / FS Coordinator');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes role menu on Escape key press', () => {
    const availableRoles: AdminRole[] = ['President / Executive', 'VP / FS Coordinator'];

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminHeader
          activeRole="President / Executive"
          onRoleChange={vi.fn()}
          availableRoles={availableRoles}
          onToggleMobileNav={vi.fn()}
          isMobileNavOpen={false}
        />
      </MemoryRouter>
    );

    const roleBtn = document.getElementById('admin-role-selector-trigger');
    fireEvent.click(roleBtn!);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('renders return-to-member-app button with accessible target and triggers navigation', () => {
    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <AdminHeader
          activeRole="President / Executive"
          onRoleChange={vi.fn()}
          onToggleMobileNav={vi.fn()}
          isMobileNavOpen={false}
        />
      </MemoryRouter>
    );

    const returnBtn = document.getElementById('back-to-member-app-btn');
    expect(returnBtn).toBeInTheDocument();
    expect(returnBtn?.className).toContain('min-w-[44px]');
    expect(returnBtn?.className).toContain('min-h-[44px]');
    expect(returnBtn).toHaveAttribute('aria-label', 'Return to Member App');

    fireEvent.click(returnBtn!);
    expect(mockNavigate).toHaveBeenCalledWith('/home');
  });

  it('navigates to admin dashboard on brand trigger click', () => {
    render(
      <MemoryRouter initialEntries={['/admin/members']}>
        <AdminHeader
          activeRole="President / Executive"
          onRoleChange={vi.fn()}
          onToggleMobileNav={vi.fn()}
          isMobileNavOpen={false}
        />
      </MemoryRouter>
    );

    const brandBtn = document.getElementById('admin-header-brand-trigger');
    expect(brandBtn).toBeInTheDocument();
    expect(brandBtn?.className).toContain('min-h-[44px]');

    fireEvent.click(brandBtn!);
    expect(mockNavigate).toHaveBeenCalledWith('/admin/dashboard');
  });
});
