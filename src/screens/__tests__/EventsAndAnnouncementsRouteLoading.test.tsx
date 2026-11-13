/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { MemberRouteLoadingFallback } from '../../components/common/MemberRouteLoadingFallback';
import { MemberRouteErrorBoundary } from '../../components/common/MemberRouteErrorBoundary';

// Mock child dependencies to avoid real network calls during route testing
vi.mock('../../services/events/events.service', () => ({
  eventsService: {
    getEvents: vi.fn().mockResolvedValue([]),
    getUpcomingEvents: vi.fn().mockResolvedValue([]),
    getPastEvents: vi.fn().mockResolvedValue([]),
    getFeaturedEvent: vi.fn().mockResolvedValue(null),
    getEventById: vi.fn().mockResolvedValue({
      id: 'evt-01',
      title: 'Annual Fellowship Conference',
      category: 'Conference',
      startTime: '2026-11-15T10:00:00Z',
      endTime: '2026-11-15T14:00:00Z',
      date: '2026-11-15T10:00:00Z',
      location: 'Main Auditorium',
      description: 'Annual gathering of all members and alumni.',
      organizer: 'ASF Executive Council'
    }),
    getSemesterSchedule: vi.fn().mockResolvedValue([
      {
        id: 'evt-01',
        title: 'Annual Fellowship Conference',
        category: 'Conference',
        startTime: '2026-11-15T10:00:00Z',
        endTime: '2026-11-15T14:00:00Z',
        location: 'Main Auditorium',
        description: 'Annual gathering of all members and alumni.'
      }
    ])
  }
}));

vi.mock('../../services/reminders/reminders.service', () => ({
  remindersService: {
    getActiveReminders: vi.fn().mockResolvedValue([]),
    setReminder: vi.fn().mockResolvedValue(true),
    removeReminder: vi.fn().mockResolvedValue(true)
  }
}));

vi.mock('../../services/announcements/announcements.service', () => ({
  announcementsService: {
    getAnnouncements: vi.fn().mockResolvedValue([]),
    getAnnouncementById: vi.fn().mockResolvedValue({
      id: 'ann-01',
      title: 'Weekly Fellowship Schedule Update',
      category: 'General',
      date: '2026-11-08T08:00:00Z',
      content: 'Important updates regarding this week services and bible study outlines.',
      author: 'Publicity Secretary'
    })
  }
}));

const LazyAnnouncementHome = React.lazy(() => import('../AnnouncementHome'));
const LazyAnnouncementDetail = React.lazy(() => import('../AnnouncementDetail'));
const LazyEventHome = React.lazy(() => import('../EventHome'));
const LazyEventSchedule = React.lazy(() => import('../EventSchedule'));
const LazyEventDetail = React.lazy(() => import('../EventDetail'));

const RouteWrapper = ({ children, message, fallbackTitle }: { children: React.ReactNode; message: string; fallbackTitle: string }) => (
  <MemberRouteErrorBoundary fallbackTitle={fallbackTitle}>
    <Suspense fallback={<MemberRouteLoadingFallback message={message} />}>
      {children}
    </Suspense>
  </MemberRouteErrorBoundary>
);

describe('Events and Announcements Route Code-Splitting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders AnnouncementHome through lazy wrapper with accessible loading fallback', async () => {
    render(
      <MemoryRouter initialEntries={['/announcements']}>
        <Routes>
          <Route
            path="/announcements"
            element={
              <RouteWrapper message="Loading Announcements..." fallbackTitle="Unable to load Announcements">
                <LazyAnnouncementHome
                  isOfflineSimulated={false}
                  onToggleOffline={vi.fn()}
                  readAnnouncementIds={[]}
                  onMarkAsRead={vi.fn()}
                />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    // Initial render shows accessible fallback
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Announcements...')).toBeInTheDocument();

    // Resolves to AnnouncementHome
    await waitFor(() => {
      expect(screen.getByText(/Announcements/i)).toBeInTheDocument();
    });
  });

  it('renders AnnouncementDetail with parameter pass-through', async () => {
    render(
      <MemoryRouter initialEntries={['/announcements/ann-01']}>
        <Routes>
          <Route
            path="/announcements/:announcementId"
            element={
              <RouteWrapper message="Loading Announcement..." fallbackTitle="Unable to load Announcement">
                <LazyAnnouncementDetail
                  isOfflineSimulated={false}
                  onMarkAsRead={vi.fn()}
                />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Weekly Fellowship Schedule Update/i)).toBeInTheDocument();
    });
  });

  it('renders EventHome through lazy wrapper', async () => {
    render(
      <MemoryRouter initialEntries={['/events']}>
        <Routes>
          <Route
            path="/events"
            element={
              <RouteWrapper message="Loading Events..." fallbackTitle="Unable to load Events">
                <LazyEventHome
                  isOfflineSimulated={false}
                  onToggleOffline={vi.fn()}
                  remindedEventIds={[]}
                />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading Events...')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Reset Filters/i })).toBeInTheDocument();
    });
  });

  it('correctly resolves EventSchedule without being shadowed by EventDetail', async () => {
    render(
      <MemoryRouter initialEntries={['/events/schedule']}>
        <Routes>
          <Route
            path="/events/schedule"
            element={
              <RouteWrapper message="Loading Event Schedule..." fallbackTitle="Unable to load Event Schedule">
                <LazyEventSchedule isOfflineSimulated={false} />
              </RouteWrapper>
            }
          />
          <Route
            path="/events/:eventId"
            element={
              <RouteWrapper message="Loading Event Details..." fallbackTitle="Unable to load Event Details">
                <LazyEventDetail isOfflineSimulated={false} remindedEventIds={[]} onToggleReminder={vi.fn()} />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Semester Schedule/i })).toBeInTheDocument();
    });
  });

  it('renders EventDetail for specific event parameter', async () => {
    render(
      <MemoryRouter initialEntries={['/events/evt-01']}>
        <Routes>
          <Route
            path="/events/schedule"
            element={
              <RouteWrapper message="Loading Event Schedule..." fallbackTitle="Unable to load Event Schedule">
                <LazyEventSchedule isOfflineSimulated={false} />
              </RouteWrapper>
            }
          />
          <Route
            path="/events/:eventId"
            element={
              <RouteWrapper message="Loading Event Details..." fallbackTitle="Unable to load Event Details">
                <LazyEventDetail isOfflineSimulated={false} remindedEventIds={[]} onToggleReminder={vi.fn()} />
              </RouteWrapper>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Annual Fellowship Conference/i })).toBeInTheDocument();
    });
  });
});
