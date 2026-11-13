/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AdminLoadingFallback } from '../AdminLoadingFallback';
import { AdminRouteErrorBoundary } from '../AdminRouteErrorBoundary';
import { AdminRouteGuard } from '../AdminRouteGuard';

// Component that throws to simulate chunk load failure
const FailingComponent: React.FC<{ shouldFail?: boolean }> = ({ shouldFail = true }) => {
  if (shouldFail) {
    const error = new Error('Failed to fetch dynamically imported module: /src/screens/admin/AdminDashboard.tsx');
    error.name = 'ChunkLoadError';
    throw error;
  }
  return <div data-testid="resolved-content">Successful Module Render</div>;
};

// Mock useOutletContext for AdminRouteGuard tests
const mockOutletContext = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => mockOutletContext(),
  };
});

describe('Admin route loading and fallback verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('AdminLoadingFallback accessibility and layout', () => {
    it('renders accessible live region with role="status" and custom module message', () => {
      render(<AdminLoadingFallback message="Loading fellowship directory..." />);

      const statusEl = screen.getByRole('status');
      expect(statusEl).toBeInTheDocument();
      expect(statusEl).toHaveAttribute('aria-live', 'polite');
      expect(screen.getByText('Loading fellowship directory...')).toBeInTheDocument();
      expect(screen.getByText('Please wait, loading module content')).toHaveClass('sr-only');
    });

    it('renders full-page fallback with brand header when fullPage is true', () => {
      render(<AdminLoadingFallback message="Initializing administrative portal..." fullPage />);

      const statusEl = screen.getByRole('status');
      expect(statusEl).toBeInTheDocument();
      expect(screen.getByText("Anglican Students' Fellowship")).toBeInTheDocument();
      expect(screen.getByText('Initializing administrative portal...')).toBeInTheDocument();
      expect(screen.getByText('Please wait, loading administrative portal')).toHaveClass('sr-only');
    });
  });

  describe('AdminRouteErrorBoundary recovery and error containment', () => {
    it('renders children seamlessly when no error occurs', () => {
      render(
        <AdminRouteErrorBoundary>
          <div data-testid="child-module">Admin Content Workspace</div>
        </AdminRouteErrorBoundary>
      );

      expect(screen.getByTestId('child-module')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('catches dynamic chunk loading error and presents accessible alert with retry action', () => {
      // Suppress console.error in test output for caught boundary error
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(
        <AdminRouteErrorBoundary fallbackTitle="Unable to Load Dashboard">
          <FailingComponent shouldFail={true} />
        </AdminRouteErrorBoundary>
      );

      const alertEl = screen.getByRole('alert');
      expect(alertEl).toBeInTheDocument();
      expect(alertEl).toHaveAttribute('aria-live', 'assertive');
      expect(screen.getByText('Unable to Load Dashboard')).toBeInTheDocument();
      expect(
        screen.getByText(/A network interruption prevented loading this administrative component/i)
      ).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: /retry loading/i });
      expect(retryBtn).toBeInTheDocument();
      expect(retryBtn.className).toContain('min-h-[44px]');

      const returnBtn = screen.getByRole('button', { name: /return to member app/i });
      expect(returnBtn).toBeInTheDocument();
      expect(returnBtn.className).toContain('min-h-[44px]');

      consoleErrorSpy.mockRestore();
    });

    it('recovers and resets error state on retry invocation', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const RecoverableHost: React.FC = () => {
        const [fail, setFail] = React.useState(true);
        return (
          <AdminRouteErrorBoundary onReset={() => setFail(false)}>
            <FailingComponent shouldFail={fail} />
          </AdminRouteErrorBoundary>
        );
      };

      render(<RecoverableHost />);

      expect(screen.getByRole('alert')).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: /retry loading/i });
      fireEvent.click(retryBtn);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByTestId('resolved-content')).toBeInTheDocument();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Authorization boundary enforcement with lazy components', () => {
    it('prevents mounting protected child when permissions are denied', () => {
      const childSpy = vi.fn();
      const ProtectedChild = () => {
        childSpy();
        return <div>Confidential Admin Data</div>;
      };

      // Mock user context: General Member without fs.students.view
      mockOutletContext.mockReturnValue({
        activeRole: 'Member',
        hasPermission: (key: string) => key === 'announcements.view',
      });

      render(
        <MemoryRouter initialEntries={['/admin/fs/students']}>
          <Routes>
            <Route
              path="/admin/fs/students"
              element={
                <AdminRouteGuard
                  requiredPermission="fs.students.view"
                  moduleName="FS Students Management"
                  requiredScope="FS Coordinator / Discipleship Oversight"
                >
                  <ProtectedChild />
                </AdminRouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      // Child must NEVER be rendered
      expect(childSpy).not.toHaveBeenCalled();
      expect(screen.queryByText('Confidential Admin Data')).not.toBeInTheDocument();

      // Access denied card must be displayed instead
      expect(screen.getByText(/Restricted Executive Module/i)).toBeInTheDocument();
      expect(screen.getByText(/FS Coordinator \/ Discipleship Oversight/i)).toBeInTheDocument();
    });

    it('renders protected child when permission check succeeds', () => {
      const childSpy = vi.fn();
      const ProtectedChild = () => {
        childSpy();
        return <div data-testid="authorized-admin-view">Authorized Secretarial Workspace</div>;
      };

      // Mock authorized user context
      mockOutletContext.mockReturnValue({
        activeRole: 'President / Executive',
        hasPermission: (_key: string) => true,
      });

      render(
        <MemoryRouter initialEntries={['/admin/fs/students']}>
          <Routes>
            <Route
              path="/admin/fs/students"
              element={
                <AdminRouteGuard
                  requiredPermission="fs.students.view"
                  moduleName="FS Students Management"
                  requiredScope="FS Coordinator / Discipleship Oversight"
                >
                  <ProtectedChild />
                </AdminRouteGuard>
              }
            />
          </Routes>
        </MemoryRouter>
      );

      expect(childSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('authorized-admin-view')).toBeInTheDocument();
    });
  });
});
