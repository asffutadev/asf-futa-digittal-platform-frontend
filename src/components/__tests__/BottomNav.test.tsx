/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import BottomNav, { isBottomNavActive } from '../BottomNav';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('BottomNav component and route matching', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('isBottomNavActive helper unit tests', () => {
    it('matches exact /home route only', () => {
      expect(isBottomNavActive('/home', '/home')).toBe(true);
      expect(isBottomNavActive('/home/subpath', '/home')).toBe(false);
      expect(isBottomNavActive('/homeland', '/home')).toBe(false);
      expect(isBottomNavActive('/', '/home')).toBe(false);
    });

    it('matches /bible-study and subpaths', () => {
      expect(isBottomNavActive('/bible-study', '/bible-study')).toBe(true);
      expect(isBottomNavActive('/bible-study/week-4', '/bible-study')).toBe(true);
      expect(isBottomNavActive('/bible-study/outline/12', '/bible-study')).toBe(true);
    });

    it('strictly does not match /bible or other bible prefixes', () => {
      expect(isBottomNavActive('/bible', '/bible-study')).toBe(false);
      expect(isBottomNavActive('/bible/read/genesis/1', '/bible-study')).toBe(false);
      expect(isBottomNavActive('/bible-studies', '/bible-study')).toBe(false);
    });

    it('matches general section routes and subpaths', () => {
      expect(isBottomNavActive('/events', '/events')).toBe(true);
      expect(isBottomNavActive('/events/retreat-2026', '/events')).toBe(true);
      expect(isBottomNavActive('/announcements', '/announcements')).toBe(true);
      expect(isBottomNavActive('/announcements/notice-4', '/announcements')).toBe(true);
      expect(isBottomNavActive('/profile', '/profile')).toBe(true);
      expect(isBottomNavActive('/profile/edit', '/profile')).toBe(true);
    });
  });

  describe('Render and interaction tests', () => {
    it('renders landmark navigation with accessible label', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <BottomNav />
        </MemoryRouter>
      );

      const nav = screen.getByRole('navigation', { name: /mobile bottom navigation/i });
      expect(nav).toBeInTheDocument();
      expect(nav.id).toBe('mobile-bottom-nav');
    });

    it('renders all five standardized destination labels and icons', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <BottomNav />
        </MemoryRouter>
      );

      expect(screen.getByRole('button', { name: /home/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /events/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /announcements/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /bible study/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /profile/i })).toBeInTheDocument();
    });

    it('enforces accessible touch targets on all bottom navigation buttons', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <BottomNav />
        </MemoryRouter>
      );

      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(5);

      buttons.forEach((btn) => {
        expect(btn.className).toContain('min-h-[48px]');
        expect(btn.className).toContain('min-w-[54px]');
      });
    });

    it('marks active page with aria-current="page" and omits it from inactive pages', () => {
      render(
        <MemoryRouter initialEntries={['/announcements']}>
          <BottomNav />
        </MemoryRouter>
      );

      const announcementsBtn = screen.getByRole('button', { name: /announcements/i });
      expect(announcementsBtn).toHaveAttribute('aria-current', 'page');

      const homeBtn = screen.getByRole('button', { name: /home/i });
      expect(homeBtn).not.toHaveAttribute('aria-current');

      const eventsBtn = screen.getByRole('button', { name: /events/i });
      expect(eventsBtn).not.toHaveAttribute('aria-current');

      const bibleBtn = screen.getByRole('button', { name: /bible study/i });
      expect(bibleBtn).not.toHaveAttribute('aria-current');

      const profileBtn = screen.getByRole('button', { name: /profile/i });
      expect(profileBtn).not.toHaveAttribute('aria-current');
    });

    it('highlights nested child route with aria-current="page"', () => {
      render(
        <MemoryRouter initialEntries={['/bible-study/week-2']}>
          <BottomNav />
        </MemoryRouter>
      );

      const bibleBtn = screen.getByRole('button', { name: /bible study/i });
      expect(bibleBtn).toHaveAttribute('aria-current', 'page');

      const homeBtn = screen.getByRole('button', { name: /home/i });
      expect(homeBtn).not.toHaveAttribute('aria-current');
    });

    it('navigates when a destination button is clicked', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <BottomNav />
        </MemoryRouter>
      );

      const eventsBtn = screen.getByRole('button', { name: /events/i });
      fireEvent.click(eventsBtn);
      expect(mockNavigate).toHaveBeenCalledWith('/events');

      const announcementsBtn = screen.getByRole('button', { name: /announcements/i });
      fireEvent.click(announcementsBtn);
      expect(mockNavigate).toHaveBeenCalledWith('/announcements');
    });
  });
});
