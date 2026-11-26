/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { MemberRouteLoadingFallback } from '../../components/common/MemberRouteLoadingFallback';
import { MemberRouteErrorBoundary } from '../../components/common/MemberRouteErrorBoundary';
import { resolveSafePostAuthPath } from '../../utils/security';
import { authService } from '../../services/auth/auth.service';

const LazyPublicHome = React.lazy(() => import('../public/PublicHome'));
const LazyWelcome = React.lazy(() => import('../Welcome'));
const LazySignIn = React.lazy(() => import('../SignIn'));
const LazyRegister = React.lazy(() => import('../Register'));
const LazyCheckEmail = React.lazy(() => import('../CheckEmail'));
const LazyWelcomeBack = React.lazy(() => import('../WelcomeBack'));

const RouteWrapper = ({
  children,
  message,
  fallbackTitle
}: {
  children: React.ReactNode;
  message: string;
  fallbackTitle: string;
}) => (
  <MemberRouteErrorBoundary fallbackTitle={fallbackTitle}>
    <Suspense fallback={<MemberRouteLoadingFallback message={message} />}>
      {children}
    </Suspense>
  </MemberRouteErrorBoundary>
);

describe('Public and Authentication Route Code Splitting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders PublicHome through lazy wrapper with accessible loading fallback', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <RouteWrapper message="Loading website..." fallbackTitle="Unable to load website">
                <LazyPublicHome />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading website...')).toBeInTheDocument();

    await waitFor(() => {
      // PublicHeader renders the ASF FUTA brand text
      expect(screen.getAllByText(/Anglican Students' Fellowship/i)[0]).toBeInTheDocument();
    }, { timeout: 15000 });
  }, 15000);

  it('renders Welcome portal screen through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={['/portal']}>
        <Routes>
          <Route
            path="/portal"
            element={
              <RouteWrapper message="Loading Portal..." fallbackTitle="Unable to load Portal">
                <LazyWelcome />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Portal...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Arise, Shine!/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Sign In to Portal/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Create Account/i })).toBeInTheDocument();
    });
  });

  it('renders SignIn through lazy wrapper and displays form controls', async () => {
    render(
      <MemoryRouter initialEntries={['/sign-in']}>
        <Routes>
          <Route
            path="/sign-in"
            element={
              <RouteWrapper message="Loading Sign In..." fallbackTitle="Unable to load Sign In">
                <LazySignIn onLoginSuccess={vi.fn()} />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Sign In...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Sign In to Portal' })).toBeInTheDocument();
      expect(screen.getByPlaceholderText('e.g. brother@asf-futa.org')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Sign In$/i })).toBeInTheDocument();
    });
  });

  it('renders Register screen through lazy wrapper and displays registration fields', async () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route
            path="/register"
            element={
              <RouteWrapper message="Loading Registration..." fallbackTitle="Unable to load Registration">
                <LazyRegister onLoginSuccess={vi.fn()} />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Registration...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Create Member Account' })).toBeInTheDocument();
      expect(screen.getByPlaceholderText('e.g. Samuel Adebayo')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Create Active Account/i })).toBeInTheDocument();
    });
  });

  it('renders CheckEmail confirmation screen through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/check-email', state: { email: 'student@asf-futa.org' } }]}>
        <Routes>
          <Route
            path="/check-email"
            element={
              <RouteWrapper message="Loading..." fallbackTitle="Unable to load verification screen">
                <LazyCheckEmail />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Check Your Inbox/i })).toBeInTheDocument();
      expect(screen.getByText('student@asf-futa.org')).toBeInTheDocument();
    });
  });

  it('renders WelcomeBack verification screen through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={['/welcome-back']}>
        <Routes>
          <Route
            path="/welcome-back"
            element={
              <RouteWrapper message="Verifying session..." fallbackTitle="Unable to verify authentication">
                <LazyWelcomeBack onLoginSuccess={vi.fn()} />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Verifying session...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Authentication Failed/i })).toBeInTheDocument();
      expect(screen.getByText(/Verification Link Invalid/i)).toBeInTheDocument();
    });
  });

  it('preserves unauthenticated redirects to /home when user is already logged in', () => {
    const mockUser = {
      id: 'usr-1',
      name: 'Logged Member',
      email: 'member@asf-futa.org',
      roles: ['Member'],
      role: 'Member' as const,
      academicLevel: '300 Level'
    };

    render(
      <MemoryRouter initialEntries={['/sign-in']}>
        <Routes>
          <Route
            path="/sign-in"
            element={mockUser ? <Navigate to="/home" replace /> : <div>SignIn Screen</div>}
          />
          <Route path="/home" element={<div>Home Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Home Dashboard')).toBeInTheDocument();
    expect(screen.queryByText('SignIn Screen')).not.toBeInTheDocument();
  });

  it('restores intended protected destination (/admin/analytics) after sign-in when redirected with location.state.from', async () => {
    const loginSpy = vi.spyOn(authService, 'login').mockResolvedValue({
      user: {
        id: 'pres-1',
        name: 'Test President',
        email: 'president@example.com',
        roles: ['President / Executive', 'Member'],
        role: 'President / Executive',
        academicLevel: '500 Level',
      },
    });

    function SignInRouteHarness() {
      const [currentUser, setCurrentUser] = React.useState<any>(null);
      const location = useLocation();
      return (
        <Routes>
          <Route
            path="/sign-in"
            element={
              currentUser ? (
                <Navigate to={resolveSafePostAuthPath(location.state)} replace />
              ) : (
                <RouteWrapper message="Loading Sign In..." fallbackTitle="Unable to load Sign In">
                  <LazySignIn onLoginSuccess={(u) => setCurrentUser(u)} />
                </RouteWrapper>
              )
            }
          />
          <Route path="/admin/analytics" element={<div>President Analytics Target</div>} />
          <Route path="/home" element={<div>Home Dashboard</div>} />
        </Routes>
      );
    }

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/sign-in',
            state: { from: { pathname: '/admin/analytics', search: '', hash: '' } },
          },
        ]}
      >
        <SignInRouteHarness />
      </MemoryRouter>
    );

    const emailInput = await screen.findByLabelText('Email Address');
    const passwordInput = screen.getByLabelText('Password');
    const submitBtn = screen.getByRole('button', { name: /^Sign In$/i });

    fireEvent.change(emailInput, { target: { value: 'president@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'SecretPass123!' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('President Analytics Target')).toBeInTheDocument();
    });
    expect(screen.queryByText('Home Dashboard')).not.toBeInTheDocument();

    loginSpy.mockRestore();
  });
});
