/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { MemberRouteLoadingFallback } from '../../components/common/MemberRouteLoadingFallback';
import { MemberRouteErrorBoundary } from '../../components/common/MemberRouteErrorBoundary';
import { UserProfile, Notification } from '../../types';

const mockUser: UserProfile = {
  id: 'usr-001',
  name: 'Temiloluwa Afolabi',
  email: 'temi@example.com',
  roles: ['Member'],
  role: 'Member',
  level: '500L',
  academicLevel: '500 Level',
  department: 'Computer Science',
  phoneNumber: '+2348012345678'
};

const mockNotificationsList: Notification[] = [
  {
    id: 'notif-1',
    title: 'Sunday Service Reminder',
    body: 'Join us tomorrow at the main fellowship hall.',
    timestamp: '2 hours ago',
    read: false,
    category: 'Service',
    priority: 'Normal'
  }
];

const LazyProfile = React.lazy(() => import('../Profile'));
const LazyNotifications = React.lazy(() => import('../Notifications'));
const LazySettingsPage = React.lazy(() => import('../SettingsPage'));
const LazyBookmarksPage = React.lazy(() => import('../BookmarksPage'));
const LazyHelpSupportPage = React.lazy(() => import('../HelpSupportPage'));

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

describe('Member Utility Screens Route Splitting', () => {
  it('renders Profile through lazy wrapper with accessible loading fallback', async () => {
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route
            path="/profile"
            element={
              <RouteWrapper message="Loading Profile..." fallbackTitle="Unable to load Profile">
                <LazyProfile currentUser={mockUser} onUpdateProfile={vi.fn()} />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Profile...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/My Fellowship Profile/i)).toBeInTheDocument();
    });
  });

  it('renders Notifications through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={['/notifications']}>
        <Routes>
          <Route
            path="/notifications"
            element={
              <RouteWrapper message="Loading Notifications..." fallbackTitle="Unable to load Notifications">
                <LazyNotifications
                  notifications={mockNotificationsList}
                  onMarkAllAsRead={vi.fn()}
                  onClearAll={vi.fn()}
                  onToggleRead={vi.fn()}
                />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Notifications...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Sunday Service Reminder/i)).toBeInTheDocument();
    });
  });

  it('renders SettingsPage through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <Routes>
          <Route
            path="/settings"
            element={
              <RouteWrapper message="Loading Settings..." fallbackTitle="Unable to load Settings">
                <LazySettingsPage onLogout={vi.fn()} />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Settings...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Settings/i })).toBeInTheDocument();
    });
  });

  it('renders BookmarksPage through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={['/bookmarks']}>
        <Routes>
          <Route
            path="/bookmarks"
            element={
              <RouteWrapper message="Loading Bookmarks..." fallbackTitle="Unable to load Bookmarks">
                <LazyBookmarksPage />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Bookmarks...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /My Bookmarks/i })).toBeInTheDocument();
    });
  });

  it('renders HelpSupportPage through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={['/help']}>
        <Routes>
          <Route
            path="/help"
            element={
              <RouteWrapper message="Loading Help & Support..." fallbackTitle="Unable to load Help & Support">
                <LazyHelpSupportPage />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Help & Support...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /How can we help you today\?/i })).toBeInTheDocument();
    });
  });
});
