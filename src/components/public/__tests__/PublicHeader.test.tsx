/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import PublicHeader from '../PublicHeader';

describe('PublicHeader accessibility, touch targets, and navigation behaviour', () => {
  let mockIntersectionObserverInstance: {
    observe: ReturnType<typeof vi.fn>;
    unobserve: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  };
  let observerCallback: ((entries: Array<{ isIntersecting: boolean; target: Element }>) => void) | null = null;

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock scrollIntoView
    Element.prototype.scrollIntoView = vi.fn();

    // Mock IntersectionObserver
    mockIntersectionObserverInstance = {
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    };

    class MockIntersectionObserver {
      root = null;
      rootMargin = '';
      thresholds = [];
      observe = mockIntersectionObserverInstance.observe;
      unobserve = mockIntersectionObserverInstance.unobserve;
      disconnect = mockIntersectionObserverInstance.disconnect;
      takeRecords = vi.fn();
      constructor(callback: any) {
        observerCallback = callback;
      }
    }

    window.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Desktop navigation touch targets and accessibility', () => {
    it('renders all four public section destinations in approved order with accessible names', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const desktopNav = document.getElementById('public-desktop-nav');
      expect(desktopNav).toBeInTheDocument();
      expect(desktopNav).toHaveAttribute('aria-label', 'Public Navigation');

      const expectedDestinations = [
        { id: 'about', label: 'About ASF' },
        { id: 'schedule', label: 'Schedule' },
        { id: 'life', label: 'Life at ASF' },
        { id: 'visit', label: 'Visit Us' },
      ];

      expectedDestinations.forEach((dest) => {
        const btn = document.getElementById(`public-nav-${dest.id}`);
        expect(btn).toBeInTheDocument();
        expect(btn?.textContent).toBe(dest.label);
      });
    });

    it('enforces minimum 44px effective height on all interactive desktop navigation links and CTA', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const navIds = ['about', 'schedule', 'life', 'visit'];
      navIds.forEach((id) => {
        const btn = document.getElementById(`public-nav-${id}`);
        expect(btn?.className).toContain('min-h-[44px]');
      });

      const portalCta = document.getElementById('public-desktop-portal-link');
      expect(portalCta).toBeInTheDocument();
      expect(portalCta?.className).toContain('min-h-[44px]');
    });

    it('applies active styling and aria-current when activeSection matches', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      // Create target element with data-section-id
      const aboutSection = document.createElement('section');
      aboutSection.setAttribute('data-section-id', 'about');
      document.body.appendChild(aboutSection);

      const aboutBtn = document.getElementById('public-nav-about');
      expect(aboutBtn).not.toHaveAttribute('aria-current');

      // Click to scroll to section
      fireEvent.click(aboutBtn!);

      expect(aboutBtn).toHaveAttribute('aria-current', 'true');
      expect(aboutBtn?.className).toContain('text-[#5B0617]');
      expect(aboutSection.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });

      document.body.removeChild(aboutSection);
    });

    it('maintains compact spacing between links without introducing horizontal overflow', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const desktopNav = document.getElementById('public-desktop-nav');
      expect(desktopNav?.className).toContain('gap-2 lg:gap-6');
    });
  });

  describe('Mobile navigation menu accessibility and dismissal', () => {
    it('renders mobile menu toggle with correct initial accessibility attributes', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const trigger = document.getElementById('public-mobile-menu-trigger');
      expect(trigger).toBeInTheDocument();
      expect(trigger).toHaveAttribute('aria-label', 'Open navigation menu');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveAttribute('aria-controls', 'public-mobile-nav');
      expect(trigger?.className).toContain('min-w-[44px]');
      expect(trigger?.className).toContain('min-h-[44px]');
    });

    it('toggles mobile menu open state and updates aria-expanded', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const trigger = document.getElementById('public-mobile-menu-trigger');
      const mobileNav = document.getElementById('public-mobile-nav');

      expect(mobileNav).toHaveAttribute('aria-hidden', 'true');
      expect(mobileNav?.className).toContain('opacity-0 pointer-events-none invisible');

      // Open menu
      fireEvent.click(trigger!);

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(trigger).toHaveAttribute('aria-label', 'Close navigation menu');
      expect(mobileNav).toHaveAttribute('aria-hidden', 'false');
      expect(mobileNav?.className).toContain('opacity-100 pointer-events-auto visible');

      // Close menu
      fireEvent.click(trigger!);

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveAttribute('aria-label', 'Open navigation menu');
      expect(mobileNav).toHaveAttribute('aria-hidden', 'true');
      expect(mobileNav?.className).toContain('invisible');
    });

    it('dismisses mobile menu on Escape key press and restores focus to trigger', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const trigger = document.getElementById('public-mobile-menu-trigger');
      trigger?.focus();
      expect(document.activeElement).toBe(trigger);

      // Open menu
      fireEvent.click(trigger!);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      // Press Escape
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(document.activeElement).toBe(trigger);
    });

    it('navigates to section and closes mobile menu when mobile item is clicked', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const scheduleSection = document.createElement('section');
      scheduleSection.setAttribute('data-section-id', 'schedule');
      document.body.appendChild(scheduleSection);

      const trigger = document.getElementById('public-mobile-menu-trigger');
      fireEvent.click(trigger!);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      const mobileScheduleBtn = document.getElementById('public-mobile-nav-schedule');
      expect(mobileScheduleBtn).toBeInTheDocument();
      expect(mobileScheduleBtn?.className).toContain('min-h-[44px]');

      fireEvent.click(mobileScheduleBtn!);

      // Menu closes
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(scheduleSection.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });

      document.body.removeChild(scheduleSection);
    });

    it('closes mobile menu when Open Member App link is clicked', () => {
      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      const trigger = document.getElementById('public-mobile-menu-trigger');
      fireEvent.click(trigger!);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');

      const portalLink = document.getElementById('public-mobile-portal-link');
      expect(portalLink).toBeInTheDocument();
      expect(portalLink?.className).toContain('min-h-[48px]');

      fireEvent.click(portalLink!);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('Section observer lifecycle and scroll cleanup', () => {
    it('observes sections matching data-section-id and handles intersection updates', () => {
      const visitSection = document.createElement('section');
      visitSection.setAttribute('data-section-id', 'visit');
      document.body.appendChild(visitSection);

      render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      expect(mockIntersectionObserverInstance.observe).toHaveBeenCalled();

      // Trigger intersection callback
      if (observerCallback) {
        act(() => {
          observerCallback!([
            {
              isIntersecting: true,
              target: visitSection,
            },
          ]);
        });
      }

      const visitBtn = document.getElementById('public-nav-visit');
      expect(visitBtn).toHaveAttribute('aria-current', 'true');

      document.body.removeChild(visitSection);
    });

    it('disconnects observer and removes scroll listener on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

      const { unmount } = render(
        <MemoryRouter>
          <PublicHeader />
        </MemoryRouter>
      );

      unmount();

      expect(mockIntersectionObserverInstance.disconnect).toHaveBeenCalled();
      expect(removeEventListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function));
    });
  });
});
