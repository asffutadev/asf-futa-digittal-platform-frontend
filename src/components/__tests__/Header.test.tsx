/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Header, { isRouteActive, NAV_ITEMS } from '../Header';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Header component - Navigation continuity and responsive structure', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('isRouteActive route matcher', () => {
    it('matches exact /home route only', () => {
      expect(isRouteActive('/home', '/home')).toBe(true);
      expect(isRouteActive('/home/sub', '/home')).toBe(false);
      expect(isRouteActive('/bible', '/home')).toBe(false);
      expect(isRouteActive('/', '/home')).toBe(false);
    });

    it('matches /bible and subroutes without matching /bible-study', () => {
      expect(isRouteActive('/bible', '/bible')).toBe(true);
      expect(isRouteActive('/bible/read/genesis/1', '/bible')).toBe(true);
      expect(isRouteActive('/bible/search', '/bible')).toBe(true);

      // Critical prefix protection: /bible must NOT match /bible-study
      expect(isRouteActive('/bible-study', '/bible')).toBe(false);
      expect(isRouteActive('/bible-study/read/romans/8', '/bible')).toBe(false);
      expect(isRouteActive('/bible-study/outlines', '/bible')).toBe(false);
    });

    it('matches /bible-study and subroutes', () => {
      expect(isRouteActive('/bible-study', '/bible-study')).toBe(true);
      expect(isRouteActive('/bible-study/read/romans/8', '/bible-study')).toBe(true);
      expect(isRouteActive('/bible', '/bible-study')).toBe(false);
      expect(isRouteActive('/home', '/bible-study')).toBe(false);
    });

    it('matches /hymns and subroutes', () => {
      expect(isRouteActive('/hymns', '/hymns')).toBe(true);
      expect(isRouteActive('/hymns/read/42', '/hymns')).toBe(true);
      expect(isRouteActive('/home', '/hymns')).toBe(false);
    });

    it('matches /events and subroutes', () => {
      expect(isRouteActive('/events', '/events')).toBe(true);
      expect(isRouteActive('/events/retreat-2026', '/events')).toBe(true);
      expect(isRouteActive('/home', '/events')).toBe(false);
    });

    it('matches /announcements and subroutes', () => {
      expect(isRouteActive('/announcements', '/announcements')).toBe(true);
      expect(isRouteActive('/announcements/notice-12', '/announcements')).toBe(true);
      expect(isRouteActive('/home', '/announcements')).toBe(false);
    });
  });

  describe('Header responsive destinations', () => {
    it('defines exactly six destinations in approved order', () => {
      expect(NAV_ITEMS).toHaveLength(6);
      expect(NAV_ITEMS.map((item) => item.id)).toEqual([
        'home',
        'bible',
        'bible-study',
        'hymns',
        'events',
        'announcements',
      ]);
    });

    it('configures four destinations for medium viewports and six for large viewports', () => {
      const mediumItems = NAV_ITEMS.filter((item) => item.showOnMedium);
      expect(mediumItems.map((item) => item.id)).toEqual([
        'home',
        'bible',
        'events',
        'announcements',
      ]);

      const largeOnlyItems = NAV_ITEMS.filter((item) => !item.showOnMedium);
      expect(largeOnlyItems.map((item) => item.id)).toEqual([
        'bible-study',
        'hymns',
      ]);
    });
  });

  describe('Header component rendering and interactions', () => {
    it('renders all structural landmarks with expected accessibility attributes', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={vi.fn()} unreadCount={3} />
        </MemoryRouter>
      );

      expect(document.getElementById('app-header-bar')).toBeInTheDocument();
      expect(document.getElementById('hamburger-menu-trigger')).toBeInTheDocument();
      expect(document.getElementById('brand-header-trigger')).toBeInTheDocument();
      expect(document.getElementById('notifications-bell-trigger')).toBeInTheDocument();

      const desktopNav = document.getElementById('member-desktop-nav');
      expect(desktopNav).toBeInTheDocument();
      expect(desktopNav?.className).toContain('hidden md:flex');
      expect(desktopNav).toHaveAttribute('aria-label', 'Member primary navigation');
    });

    it('renders all 6 navigation buttons with responsive visibility classes', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={vi.fn()} unreadCount={0} />
        </MemoryRouter>
      );

      // Medium items: flex (visible on md and lg)
      const homeBtn = document.getElementById('header-nav-home');
      const bibleBtn = document.getElementById('header-nav-bible');
      const eventsBtn = document.getElementById('header-nav-events');
      const announcementsBtn = document.getElementById('header-nav-announcements');

      expect(homeBtn).toBeInTheDocument();
      expect(homeBtn?.className).toContain('flex');
      expect(homeBtn?.className).not.toContain('hidden lg:flex');

      expect(bibleBtn).toBeInTheDocument();
      expect(bibleBtn?.className).toContain('flex');
      expect(bibleBtn?.className).not.toContain('hidden lg:flex');

      expect(eventsBtn).toBeInTheDocument();
      expect(eventsBtn?.className).toContain('flex');
      expect(eventsBtn?.className).not.toContain('hidden lg:flex');

      expect(announcementsBtn).toBeInTheDocument();
      expect(announcementsBtn?.className).toContain('flex');
      expect(announcementsBtn?.className).not.toContain('hidden lg:flex');

      // Large only items: hidden lg:flex (hidden on md, visible on lg)
      const bibleStudyBtn = document.getElementById('header-nav-bible-study');
      const hymnsBtn = document.getElementById('header-nav-hymns');

      expect(bibleStudyBtn).toBeInTheDocument();
      expect(bibleStudyBtn?.className).toContain('hidden lg:flex');

      expect(hymnsBtn).toBeInTheDocument();
      expect(hymnsBtn?.className).toContain('hidden lg:flex');
    });

    it('highlights active item with aria-current="page" and primary color', () => {
      render(
        <MemoryRouter initialEntries={['/bible']}>
          <Header onMenuClick={vi.fn()} unreadCount={0} />
        </MemoryRouter>
      );

      const bibleBtn = document.getElementById('header-nav-bible');
      const homeBtn = document.getElementById('header-nav-home');
      const bibleStudyBtn = document.getElementById('header-nav-bible-study');

      expect(bibleBtn).toHaveAttribute('aria-current', 'page');
      expect(bibleBtn?.className).toContain('text-[var(--color-primary)]');

      expect(homeBtn).not.toHaveAttribute('aria-current');
      expect(bibleStudyBtn).not.toHaveAttribute('aria-current');
    });

    it('navigates to destination on button click', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={vi.fn()} unreadCount={0} />
        </MemoryRouter>
      );

      const eventsBtn = document.getElementById('header-nav-events');
      expect(eventsBtn).toBeInTheDocument();

      fireEvent.click(eventsBtn!);
      expect(mockNavigate).toHaveBeenCalledWith('/events');
    });

    it('triggers onMenuClick when hamburger button is clicked', () => {
      const handleMenuClick = vi.fn();
      render(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={handleMenuClick} unreadCount={0} />
        </MemoryRouter>
      );

      const hamburger = document.getElementById('hamburger-menu-trigger');
      expect(hamburger).toBeInTheDocument();

      fireEvent.click(hamburger!);
      expect(handleMenuClick).toHaveBeenCalledTimes(1);
    });

    it('displays unread notification count badge and limits to 9+', () => {
      const { rerender } = render(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={vi.fn()} unreadCount={0} />
        </MemoryRouter>
      );

      expect(document.getElementById('notifications-badge-count')).not.toBeInTheDocument();

      rerender(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={vi.fn()} unreadCount={5} />
        </MemoryRouter>
      );

      const badge = document.getElementById('notifications-badge-count');
      expect(badge).toBeInTheDocument();
      expect(badge?.textContent).toBe('5');

      rerender(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={vi.fn()} unreadCount={15} />
        </MemoryRouter>
      );

      expect(document.getElementById('notifications-badge-count')?.textContent).toBe('9+');
    });

    it('enforces accessible 44px minimum touch target on interactive header elements', () => {
      render(
        <MemoryRouter initialEntries={['/home']}>
          <Header onMenuClick={vi.fn()} unreadCount={2} />
        </MemoryRouter>
      );

      const hamburger = document.getElementById('hamburger-menu-trigger');
      expect(hamburger?.className).toContain('min-h-[44px]');
      expect(hamburger?.className).toContain('min-w-[44px]');

      const bell = document.getElementById('notifications-bell-trigger');
      expect(bell?.className).toContain('min-h-[44px]');
      expect(bell?.className).toContain('min-w-[44px]');

      NAV_ITEMS.forEach((item) => {
        const btn = document.getElementById(`header-nav-${item.id}`);
        expect(btn?.className).toContain('min-h-[44px]');
      });
    });
  });
});
