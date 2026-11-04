/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from '../Home';
import { UserProfile, BibleStudyItem, Announcement } from '../../types';
import { EventItem } from '../../types/event';
import { bibleStudyService } from '../../services/bibleStudy/bibleStudy.service';
import { eventsService } from '../../services/events/events.service';
import { announcementsService } from '../../services/announcements/announcements.service';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockUser: UserProfile = {
  id: 'usr-1',
  email: 'david.ade@futa.edu.ng',
  name: 'David Adebayo',
  gender: 'Male',
  department: 'Computer Science',
  academicLevel: '400 Level',
  level: '400 Level',
  subgroup: 'Bible Study',
  role: 'Member',
  roles: ['Member'],
  membershipStatus: 'Active Student',
};

const mockStudy: BibleStudyItem = {
  id: 'study-01',
  lessonNumber: 14,
  title: 'Walking in the Light of His Word',
  subTheme: 'Discipleship and Daily Devotion',
  keyScripture: '1 John 1:5-10',
  memoryVerse: {
    text: 'Thy word is a lamp unto my feet, and a light unto my path.',
    reference: 'Psalm 119:105',
  },
  introduction: 'An in-depth study into practical Christian walk.',
  summary: 'An in-depth study into practical Christian walk.',
  sections: [],
  discussionQuestions: [],
  prayerPoints: [],
  isCurrent: true,
  isPublished: true,
  date: '2026-11-08',
};

const mockEvent: EventItem = {
  id: 'evt-01',
  title: 'Midweek Fellowship & Prayer Service',
  description: 'Weekly congregational prayer, worship, and Bible teaching.',
  shortDescription: 'Weekly congregational prayer, worship, and Bible teaching.',
  startTime: '2026-11-11T17:00:00.000Z',
  endTime: '2026-11-11T19:00:00.000Z',
  location: 'ETF Hall, FUTA Main Campus',
  venue: 'ETF Hall, FUTA Main Campus',
  category: 'Fellowship',
  status: 'Active',
  speaker: null,
  speakerRole: null,
  mode: 'In-Person',
  theme: null,
  imageUrl: null,
};

const mockAnnouncement: Announcement = {
  id: 'ann-01',
  title: 'Academic Support & Tutorials Schedule',
  content: 'Tutoring sessions for all engineering and science departments begin this Saturday.',
  excerpt: 'Tutoring sessions for all engineering and science departments begin this Saturday.',
  category: 'General',
  publishedAt: '2026-11-04',
  author: 'Academic Subgroup',
  status: 'Published',
};

describe('Home Screen Desktop Layout & Composition', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
  });

  it('renders warm greeting with fellowship context badges and desktop container constraints', async () => {
    vi.spyOn(bibleStudyService, 'getLatestStudy').mockResolvedValue(mockStudy);
    vi.spyOn(eventsService, 'getEvents').mockResolvedValue([mockEvent]);
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([mockAnnouncement]);

    render(
      <MemoryRouter>
        <Home currentUser={mockUser} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Bro David')).toBeInTheDocument();
    });

    const screenContainer = document.getElementById('member-home-screen');
    expect(screenContainer).toBeInTheDocument();
    expect(screenContainer).toHaveClass('lg:max-w-6xl');

    const greetingPanel = document.getElementById('home-greeting-panel');
    expect(greetingPanel).toBeInTheDocument();
    expect(greetingPanel).toHaveClass('border-[#E4E4E7]', 'bg-white');

    expect(screen.getByText('Bro David')).toBeInTheDocument();
    expect(screen.getByText('Computer Science')).toBeInTheDocument();
    expect(screen.getByText('400 Level')).toBeInTheDocument();
    expect(screen.getAllByText('Bible Study')[0]).toBeInTheDocument();
  });

  it('renders balanced 7/5 two-column composition with Discipleship and Community columns', async () => {
    vi.spyOn(bibleStudyService, 'getLatestStudy').mockResolvedValue(mockStudy);
    vi.spyOn(eventsService, 'getEvents').mockResolvedValue([mockEvent]);
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([mockAnnouncement]);

    render(
      <MemoryRouter>
        <Home currentUser={mockUser} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Walking in the Light of His Word')).toBeInTheDocument();
    });

    const discipleshipCol = document.getElementById('home-discipleship-column');
    expect(discipleshipCol).toBeInTheDocument();
    expect(discipleshipCol).toHaveClass('lg:col-span-7');

    const communityCol = document.getElementById('home-community-column');
    expect(communityCol).toBeInTheDocument();
    expect(communityCol).toHaveClass('lg:col-span-5');

    // Verify Active Study card
    const studyCard = document.getElementById('home-current-study-card');
    expect(studyCard).toBeInTheDocument();
    expect(screen.getByText(/ACTIVE BIBLE STUDY OUTLINE/i)).toBeInTheDocument();
    expect(screen.getByText(/Lesson 14/i)).toBeInTheDocument();
    expect(screen.getByText(/Discipleship and Daily Devotion/i)).toBeInTheDocument();

    fireEvent.click(studyCard!);
    expect(mockNavigate).toHaveBeenCalledWith('/bible-study/read/study-01');
  });

  it('renders all 6 fellowship digital service tiles and navigates to correct destinations', async () => {
    vi.spyOn(bibleStudyService, 'getLatestStudy').mockResolvedValue(mockStudy);
    vi.spyOn(eventsService, 'getEvents').mockResolvedValue([mockEvent]);
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([mockAnnouncement]);

    render(
      <MemoryRouter>
        <Home currentUser={mockUser} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Holy Bible')).toBeInTheDocument();
    });

    const tilesSection = document.getElementById('home-modules-section');
    expect(tilesSection).toBeInTheDocument();
    expect(screen.getByText('Fellowship Digital Services')).toBeInTheDocument();

    // Holy Bible
    const bibleTile = document.getElementById('tile-bible');
    expect(bibleTile).toBeInTheDocument();
    expect(screen.getByText('Holy Bible')).toBeInTheDocument();
    fireEvent.click(bibleTile!);
    expect(mockNavigate).toHaveBeenCalledWith('/bible');

    // Hymn Book
    const hymnTile = document.getElementById('tile-hymns');
    expect(hymnTile).toBeInTheDocument();
    expect(screen.getByText('Hymn Book')).toBeInTheDocument();
    fireEvent.click(hymnTile!);
    expect(mockNavigate).toHaveBeenCalledWith('/hymns');

    // Bible Study
    const studyTile = document.getElementById('tile-bible-study');
    expect(studyTile).toBeInTheDocument();
    expect(screen.getAllByText('Bible Study')[0]).toBeInTheDocument();
    fireEvent.click(studyTile!);
    expect(mockNavigate).toHaveBeenCalledWith('/bible-study');

    // FS Discipleship
    const fsTile = document.getElementById('tile-foundational-school');
    expect(fsTile).toBeInTheDocument();
    expect(screen.getByText('FS Discipleship')).toBeInTheDocument();
    fireEvent.click(fsTile!);
    expect(mockNavigate).toHaveBeenCalledWith('/fs');

    // Events
    const eventsTile = document.getElementById('tile-events');
    expect(eventsTile).toBeInTheDocument();
    expect(screen.getByText('Events & Programs')).toBeInTheDocument();
    fireEvent.click(eventsTile!);
    expect(mockNavigate).toHaveBeenCalledWith('/events');

    // Announcements
    const announcementsTile = document.getElementById('tile-announcements');
    expect(announcementsTile).toBeInTheDocument();
    expect(screen.getByText('Announcements')).toBeInTheDocument();
    fireEvent.click(announcementsTile!);
    expect(mockNavigate).toHaveBeenCalledWith('/announcements');
  });

  it('renders Upcoming Gathering card and Latest Notice card in Community column with click handlers', async () => {
    vi.spyOn(bibleStudyService, 'getLatestStudy').mockResolvedValue(mockStudy);
    vi.spyOn(eventsService, 'getEvents').mockResolvedValue([mockEvent]);
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([mockAnnouncement]);

    render(
      <MemoryRouter>
        <Home currentUser={mockUser} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Midweek Fellowship & Prayer Service')).toBeInTheDocument();
      expect(screen.getByText('Academic Support & Tutorials Schedule')).toBeInTheDocument();
    });

    // Upcoming Event Gathering card
    const eventCard = document.getElementById('home-upcoming-event-card');
    expect(eventCard).toBeInTheDocument();
    expect(screen.getByText('Upcoming Fellowship Gathering')).toBeInTheDocument();
    expect(screen.getByText(/ETF Hall, FUTA Main Campus/)).toBeInTheDocument();

    const allEventsBtn = screen.getByRole('button', { name: /all events/i });
    fireEvent.click(allEventsBtn);
    expect(mockNavigate).toHaveBeenCalledWith('/events');

    const eventClickArea = screen.getByText('Midweek Fellowship & Prayer Service').closest('div[class*="cursor-pointer"]');
    fireEvent.click(eventClickArea!);
    expect(mockNavigate).toHaveBeenCalledWith('/events/evt-01');

    // Latest Broadcast Notice card
    const noticeCard = document.getElementById('home-latest-notice-card');
    expect(noticeCard).toBeInTheDocument();
    expect(screen.getByText('Latest Broadcast Notice')).toBeInTheDocument();
    expect(screen.getByText('General')).toBeInTheDocument();

    const viewAllBtn = screen.getByRole('button', { name: /view all/i });
    fireEvent.click(viewAllBtn);
    expect(mockNavigate).toHaveBeenCalledWith('/announcements');

    const noticeClickArea = screen.getByText('Academic Support & Tutorials Schedule').closest('div[class*="cursor-pointer"]');
    fireEvent.click(noticeClickArea!);
    expect(mockNavigate).toHaveBeenCalledWith('/announcements/ann-01');
  });

  it('handles null personalized data gracefully without layout breakage', async () => {
    vi.spyOn(bibleStudyService, 'getLatestStudy').mockResolvedValue(null as any);
    vi.spyOn(eventsService, 'getEvents').mockResolvedValue([]);
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([]);

    render(
      <MemoryRouter>
        <Home currentUser={null} />
      </MemoryRouter>
    );

    expect(screen.getByText('Fellowship Member')).toBeInTheDocument();
    expect(screen.getByText('Fellowship Digital Services')).toBeInTheDocument();
    expect(document.getElementById('home-current-study-card')).toBeNull();
    expect(document.getElementById('home-community-column')).toBeNull();
  });
});
