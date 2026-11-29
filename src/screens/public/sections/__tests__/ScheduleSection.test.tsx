/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ScheduleSection from '../ScheduleSection';
import { eventsService } from '../../../../services/events/events.service';
import { publicMediaService } from '../../../../services/media/media.service';
import { imageCacheService } from '../../../../services/image/imageCache.service';
import { EventItem } from '../../../../types';

const SAMPLE_UPCOMING_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    title: 'Midweek Bible Study',
    category: 'Bible Study',
    description: 'Interactive study through the Epistle to the Romans.',
    location: 'Chapel of Faith Hall, FUTA',
    startTime: '2026-10-14T16:30:00.000Z',
    endTime: '2026-10-14T18:00:00.000Z',
    speaker: 'Rev. Canon A. Adeyemi',
    speakerRole: 'Chaplain',
    mode: 'In-Person',
    theme: 'Steadfast in the Word',
    imageUrl: null,
    status: 'Active',
  },
  {
    id: 'evt-2',
    title: 'Friday Prayer Vigil',
    category: 'Prayer',
    description: 'Corporate intercession for students and the university community.',
    location: 'ASF Sanctuary, FUTA',
    startTime: '2026-10-16T21:00:00.000Z',
    endTime: null,
    speaker: null,
    speakerRole: null,
    mode: 'In-Person',
    theme: null,
    imageUrl: null,
    status: 'Active',
  },
  {
    id: 'evt-cancelled',
    title: 'Cancelled Outreach Rehearsal',
    category: 'Outreach',
    description: 'Should not appear on the public schedule list.',
    location: 'Old Auditorium',
    startTime: '2026-10-17T10:00:00.000Z',
    endTime: null,
    speaker: null,
    speakerRole: null,
    mode: 'In-Person',
    theme: null,
    imageUrl: null,
    status: 'Cancelled',
  },
];

const SAMPLE_FEATURED_EVENT: EventItem = {
  id: 'evt-featured',
  title: 'Sunday Worship Service',
  category: 'Worship',
  description: 'A reverent gathering of praise, Scripture reading, and communion.',
  location: 'All Saints Sanctuary, FUTA',
  startTime: '2026-10-18T08:00:00.000Z',
  endTime: '2026-10-18T10:30:00.000Z',
  speaker: 'Ven. Dr. O. Ogunleye',
  speakerRole: 'Guest Minister',
  mode: 'In-Person',
  theme: 'Rooted and Built Up in Christ',
  imageUrl: 'https://res.cloudinary.com/chnickbm/image/upload/v1789566000/asf/media/sunday_service.jpg',
  status: 'Active',
};

describe('ScheduleSection Concept A Redesign', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(imageCacheService, 'isOnline').mockReturnValue(true);
    vi.spyOn(imageCacheService, 'getCachedImage').mockResolvedValue(null);
    vi.spyOn(imageCacheService, 'cacheImage').mockImplementation(async (url: string) => url);
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.life.gallery_3': {
        id: 'prayer-photo',
        url: 'https://res.cloudinary.com/chnickbm/image/upload/v1789567000/asf/media/prayer_moment.jpg',
        format: 'jpg',
        mimeType: 'image/jpeg',
        bytes: 640000,
        width: 1600,
        height: 1067,
        altText: 'Student bowed in earnest prayer during fellowship',
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders loading state while schedule endpoints are pending', () => {
    vi.spyOn(eventsService, 'getUpcomingEvents').mockReturnValue(new Promise(() => {}));
    vi.spyOn(eventsService, 'getFeaturedEvent').mockReturnValue(new Promise(() => {}));
    vi.spyOn(publicMediaService, 'getPlacements').mockReturnValue(new Promise(() => {}));

    const { container } = render(<ScheduleSection />);

    const section = container.querySelector('section[data-section-id="schedule"]');
    expect(section).toHaveAttribute('id', 'schedule');
    expect(section).toHaveAttribute('data-schedule-state', 'loading');
    expect(screen.getByTestId('schedule-editorial-label')).toHaveTextContent('02 · OUR RHYTHM');
    expect(screen.getByRole('heading', { name: 'A Week at ASF' })).toBeInTheDocument();
    expect(screen.getByTestId('schedule-loading')).toBeInTheDocument();
    expect(screen.getByTestId('schedule-spotlight-loading')).toBeInTheDocument();
  });

  it('renders real upcoming and featured events, excludes cancelled events, and formats Africa/Lagos dates/times', async () => {
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue(SAMPLE_UPCOMING_EVENTS);
    vi.spyOn(eventsService, 'getFeaturedEvent').mockResolvedValue(SAMPLE_FEATURED_EVENT);

    const { container } = render(<ScheduleSection />);

    await waitFor(() => {
      expect(screen.getByTestId('schedule-events-list')).toBeInTheDocument();
    });

    const section = container.querySelector('section[data-section-id="schedule"]');
    expect(section).toHaveAttribute('data-schedule-state', 'loaded');

    // Active events rendered
    expect(screen.getByTestId('schedule-event-evt-1')).toBeInTheDocument();
    expect(screen.getByTestId('schedule-event-evt-2')).toBeInTheDocument();
    expect(screen.getByText('Midweek Bible Study')).toBeInTheDocument();
    expect(screen.getByText('Chapel of Faith Hall, FUTA')).toBeInTheDocument();
    expect(screen.getByText('5:30 PM – 7:00 PM')).toBeInTheDocument();

    // Cancelled event excluded
    expect(screen.queryByText('Cancelled Outreach Rehearsal')).not.toBeInTheDocument();

    // Spotlight renders featured event + imageUrl + preserved /events link
    const spotlight = screen.getByTestId('schedule-spotlight-event');
    expect(spotlight).toHaveTextContent('Sunday Worship Service');
    expect(spotlight).toHaveTextContent('Rooted and Built Up in Christ');
    expect(spotlight).toHaveTextContent('All Saints Sanctuary, FUTA');
    expect(screen.getByTestId('schedule-events-link')).toHaveAttribute('href', '/events');

    const spotlightImg = await screen.findByAltText('Sunday Worship Service gathering at ASF FUTA');
    expect(spotlightImg).toHaveAttribute('src', expect.stringContaining('sunday_service.jpg'));
  });

  it('handles missing optional fields gracefully without broken copy or layout errors', async () => {
    const partialEvent: EventItem = {
      id: 'evt-partial',
      title: 'Morning Devotion',
      category: 'Prayer',
      description: null,
      location: '',
      startTime: '2026-10-15T06:00:00.000Z',
      endTime: null,
      speaker: null,
      speakerRole: null,
      mode: 'In-Person',
      theme: null,
      imageUrl: null,
      status: 'Active',
    };

    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue([partialEvent]);
    vi.spyOn(eventsService, 'getFeaturedEvent').mockResolvedValue(null);

    render(<ScheduleSection />);

    const row = await screen.findByTestId('schedule-event-evt-partial');
    expect(row).toHaveTextContent('Morning Devotion');
    expect(row).toHaveTextContent('7:00 AM');
    expect(row).not.toHaveTextContent('Theme:');

    // Falls back to public.life.gallery_3 when event has no imageUrl
    const photoFrame = await screen.findByTestId('schedule-spotlight-photo');
    expect(photoFrame).toHaveAttribute('data-placement-key', 'public.life.gallery_3');
    const img = await screen.findByAltText('Student bowed in earnest prayer during fellowship');
    expect(img).toHaveAttribute('src', expect.stringContaining('prayer_moment.jpg'));
  });

  it('distinguishes genuine empty 200 responses from unauthenticated and error states', async () => {
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue([]);
    vi.spyOn(eventsService, 'getFeaturedEvent').mockResolvedValue(null);

    const { container } = render(<ScheduleSection />);

    await waitFor(() => {
      expect(screen.getByTestId('schedule-empty')).toBeInTheDocument();
    });

    const section = container.querySelector('section[data-section-id="schedule"]');
    expect(section).toHaveAttribute('data-schedule-state', 'empty');
    expect(screen.getByTestId('schedule-spotlight-empty')).toBeInTheDocument();
    expect(screen.getByTestId('schedule-events-link')).toHaveAttribute('href', '/events');
    expect(screen.queryByTestId('schedule-unauthenticated')).not.toBeInTheDocument();
    expect(screen.queryByTestId('schedule-error')).not.toBeInTheDocument();
  });

  it('handles 401 NO_SESSION cleanly for unauthenticated public visitors without exposing raw error text or inventing events', async () => {
    const authError = {
      statusCode: 401,
      code: 'NO_SESSION',
      message: 'Not authenticated',
      details: null,
    };
    vi.spyOn(eventsService, 'getUpcomingEvents').mockRejectedValue(authError);
    vi.spyOn(eventsService, 'getFeaturedEvent').mockRejectedValue(authError);

    const scrollIntoViewMock = vi.fn();
    const { container } = render(
      <div>
        <ScheduleSection />
        <section
          data-section-id="life"
          ref={(el) => {
            if (el) el.scrollIntoView = scrollIntoViewMock;
          }}
        />
      </div>
    );

    await waitFor(() => {
      expect(screen.getByTestId('schedule-unauthenticated')).toBeInTheDocument();
    });

    const section = container.querySelector('section[data-section-id="schedule"]');
    expect(section).toHaveAttribute('data-schedule-state', 'unauthenticated');
    expect(screen.getByTestId('schedule-spotlight-unauthenticated')).toBeInTheDocument();

    // Must never leak raw auth error strings or offer a broken /events redirect
    expect(screen.queryByText(/401/)).not.toBeInTheDocument();
    expect(screen.queryByText(/NO_SESSION/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Not authenticated/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('schedule-events-link')).not.toBeInTheDocument();

    // Smooth-scroll action to LifeSection works and respects reduced motion
    const lifeLink = screen.getByTestId('schedule-life-link');
    expect(lifeLink).toHaveAttribute('href', '#life');
    fireEvent.click(lifeLink);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' });
  });

  it('renders a distinct unavailable state on general API failure without masking it as an empty timetable', async () => {
    const serverError = {
      statusCode: 500,
      code: 'HTTP_ERROR',
      message: 'API Error 500: Internal Server Error',
    };
    vi.spyOn(eventsService, 'getUpcomingEvents').mockRejectedValue(serverError);
    vi.spyOn(eventsService, 'getFeaturedEvent').mockRejectedValue(serverError);

    const { container } = render(<ScheduleSection />);

    await waitFor(() => {
      expect(screen.getByTestId('schedule-error')).toBeInTheDocument();
    });

    const section = container.querySelector('section[data-section-id="schedule"]');
    expect(section).toHaveAttribute('data-schedule-state', 'error');
    expect(screen.getByTestId('schedule-spotlight-error')).toBeInTheDocument();
    expect(screen.queryByTestId('schedule-empty')).not.toBeInTheDocument();
    expect(screen.queryByTestId('schedule-unauthenticated')).not.toBeInTheDocument();
    expect(screen.queryByText(/Internal Server Error/i)).not.toBeInTheDocument();
  });

  it('prioritizes explicit thisWeekBackgroundImage prop and falls back to architectural framing when no media placement is available', async () => {
    vi.spyOn(eventsService, 'getUpcomingEvents').mockResolvedValue([]);
    vi.spyOn(eventsService, 'getFeaturedEvent').mockResolvedValue(null);
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.life.gallery_3': null,
    });

    const { rerender } = render(<ScheduleSection />);

    await waitFor(() => {
      expect(screen.getByTestId('schedule-spotlight-fallback')).toBeInTheDocument();
    });
    expect(screen.getByText('ASF · FUTA Sanctuary')).toBeInTheDocument();

    rerender(
      <ScheduleSection
        thisWeekBackgroundImage="https://res.cloudinary.com/chnickbm/image/upload/v1789568000/asf/media/custom_spotlight.jpg"
        thisWeekImageAlt="Custom spotlight gathering"
      />
    );

    const customImg = await screen.findByAltText('Custom spotlight gathering');
    expect(customImg).toHaveAttribute('src', expect.stringContaining('custom_spotlight.jpg'));
  });
});
