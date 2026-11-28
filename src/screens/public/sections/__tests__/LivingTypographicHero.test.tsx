/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LivingTypographicHero from '../LivingTypographicHero';
import { publicMediaService } from '../../../../services/media/media.service';
import { DEFAULT_WEBSITE_COPY } from '../../../../services/websiteCopy/websiteCopy.service';
import { SectionRenderer } from '../SectionRenderer';
import {
  HERO_ENTRANCE_DURATION_MS,
  HERO_MOBILE_PRIMARY_CTA_LABEL,
  HERO_MOBILE_SECONDARY_CTA_LABEL,
  HERO_MOBILE_SUPPORTING_COPY,
  HERO_SLIDES,
  HERO_VIEWING_DURATION_MS,
} from '../cinematicHero.config';

let mockReduceMotion = false;

vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return {
    ...actual,
    useReducedMotion: () => mockReduceMotion,
  };
});

describe('LivingTypographicHero', () => {
  beforeEach(() => {
    mockReduceMotion = false;
    vi.restoreAllMocks();
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.hero.background': null,
      'public.life.gallery_2': {
        id: 'asset-gallery-2',
        url: 'https://res.cloudinary.com/chnickbm/image/upload/v1789563686/asf/media/d8egvcryrodyi5dgacyr.jpg',
        format: 'jpg',
        mimeType: 'image/jpeg',
        bytes: 3908663,
        width: 4224,
        height: 3264,
        altText: 'Fellowship Bible study',
      },
      'public.life.gallery_6': {
        id: 'asset-gallery-6',
        url: 'https://res.cloudinary.com/chnickbm/image/upload/v1789567381/asf/media/zug36i70j9hazdemske6.jpg',
        format: 'jpg',
        mimeType: 'image/jpeg',
        bytes: 1992682,
        width: 4069,
        height: 3255,
        altText: 'Outdoor campus fellowship',
      },
      'public.life.gallery_1': {
        id: 'asset-gallery-1',
        url: 'https://res.cloudinary.com/chnickbm/image/upload/v1789566021/asf/media/e8sgillg6z4ojdh5iwuy.jpg',
        format: 'jpg',
        mimeType: 'image/jpeg',
        bytes: 2100000,
        width: 3790,
        height: 3032,
        altText: 'Student worship moment',
      },
      'public.life.student_grid_2': null,
      'public.life.gallery_5': null,
      'public.life.gallery_3': null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders naturally condensed lockup without artificial SVG scale distortion, thin transparent outlines, rounded gold badge, and preserved CMS headline', async () => {
    render(
      <MemoryRouter>
        <LivingTypographicHero
          heroContent={{
            headline: 'Faith. Friends. FUTA.',
            supportingText: 'Community copy',
            primaryCtaText: 'Come Along',
            secondaryCtaText: 'See This Week',
          }}
        />
      </MemoryRouter>
    );

    expect(screen.getByTestId('hero-top-label')).toHaveTextContent(
      "ANGLICAN STUDENTS' FELLOWSHIP"
    );
    expect(screen.getByTestId('hero-centre-badge')).toHaveTextContent('AT FUTA');
    expect(screen.getByTestId('hero-bottom-label')).toHaveTextContent(
      'FAITH • COMMUNITY • PURPOSE'
    );
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');
    expect(screen.getByTestId('hero-slide-progress-track')).toBeInTheDocument();
    expect(screen.queryByTestId('hero-classic-switch')).not.toBeInTheDocument();
    expect(screen.queryByText(/classic hero/i)).not.toBeInTheDocument();

    const badgeEl = screen.getByTestId('hero-badge-pill');
    expect(badgeEl.className).toContain('rounded-[8px]');
    expect(badgeEl.className).not.toContain('rounded-full');

    const upperEchoText = screen.getByTestId('hero-outline-upper').querySelector('text');
    const solidWordText = screen.getByTestId('hero-solid-word').querySelector('text');
    const lowerEchoText = screen.getByTestId('hero-outline-lower').querySelector('text');

    expect(upperEchoText?.textContent).toBe('FELLOWSHIP');
    expect(solidWordText?.textContent).toBe('FELLOWSHIP');
    expect(lowerEchoText?.textContent).toBe('FELLOWSHIP');

    // Natural condensed font: no artificial SVG scale distortion
    expect(upperEchoText).not.toHaveAttribute('transform');
    expect(solidWordText).not.toHaveAttribute('transform');
    expect(lowerEchoText).not.toHaveAttribute('transform');

    // Thin transparent outline echoes with white stroke
    expect(upperEchoText).toHaveAttribute('fill', 'none');
    expect(lowerEchoText).toHaveAttribute('fill', 'none');
    expect(Number(upperEchoText?.getAttribute('stroke-width'))).toBeLessThanOrEqual(1.3);
    expect(Number(lowerEchoText?.getAttribute('stroke-width'))).toBeLessThanOrEqual(1.3);
    expect(upperEchoText?.getAttribute('stroke')).toContain('255, 255, 255');
    expect(lowerEchoText?.getAttribute('stroke')).toContain('255, 255, 255');
    expect(solidWordText).toHaveAttribute('fill', '#FFFFFF');

    // Preserved CMS headline and links remain accessible
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Faith. Friends. FUTA.');

    await waitFor(() => {
      const img = document.querySelector('img[data-placement-key="public.life.gallery_2"]');
      expect(img).toBeInTheDocument();
      expect(img?.getAttribute('src')).toContain('chnickbm/image/upload/');
    });
  });

  it('keeps the cinematic hero when the legacy classic query parameter is present', () => {
    const originalUrl = window.location.href;
    window.history.replaceState({}, '', '/?hero=classic');

    try {
      render(
        <MemoryRouter>
          <SectionRenderer
            section={{
              id: 'sec-hero',
              sectionKey: 'sec-hero',
              type: 'hero',
              title: 'Hero',
              configuration: {},
              order: 0,
              status: 'published',
              isVisible: true,
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z',
            }}
            copy={DEFAULT_WEBSITE_COPY}
          />
        </MemoryRouter>
      );

      expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');
      expect(screen.queryByTestId('hero-classic-switch')).not.toBeInTheDocument();
      expect(screen.queryByText(/classic cms hero/i)).not.toBeInTheDocument();
    } finally {
      const { pathname, search, hash } = new URL(originalUrl);
      window.history.replaceState({}, '', `${pathname}${search}${hash}`);
    }
  });

  it('synchronizes word layers, badge, bottom label, counter, and distinct backend photography across slides', async () => {
    render(
      <MemoryRouter>
        <LivingTypographicHero />
      </MemoryRouter>
    );

    const slide2Tab = screen.getByRole('tab', { name: 'Slide 2: FAMILY' });
    fireEvent.click(slide2Tab);

    await waitFor(() => {
      expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute('data-active-word', 'FAMILY');
    });

    expect(screen.getByTestId('hero-top-label')).toHaveTextContent(
      "ANGLICAN STUDENTS' FELLOWSHIP"
    );
    expect(screen.getByTestId('hero-centre-badge')).toHaveTextContent('ONE BODY');
    expect(screen.getByTestId('hero-bottom-label')).toHaveTextContent(
      'PRAYER • STUDY • BROTHERHOOD'
    );
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');
    expect(screen.getByTestId('hero-outline-upper').querySelector('text')?.textContent).toBe('FAMILY');
    expect(screen.getByTestId('hero-solid-word').querySelector('text')?.textContent).toBe('FAMILY');
    expect(screen.getByTestId('hero-outline-lower').querySelector('text')?.textContent).toBe('FAMILY');

    await waitFor(() => {
      expect(document.querySelector('img[data-placement-key="public.life.gallery_6"]')).toBeInTheDocument();
    });

    const nextBtn = screen.getByRole('button', { name: 'Next slide' });
    fireEvent.click(nextBtn);

    await waitFor(() => {
      expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute(
        'data-active-word',
        HERO_SLIDES[2].activeWord
      );
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('03 / 03');
    await waitFor(() => {
      expect(document.querySelector('img[data-placement-key="public.life.gallery_1"]')).toBeInTheDocument();
    });
  });

  it('switches slides and pauses autoplay on horizontal touch swipe without hijacking vertical scroll gestures', async () => {
    render(
      <MemoryRouter>
        <LivingTypographicHero />
      </MemoryRouter>
    );

    const sectionEl = document.querySelector('section[data-section-id="hero"]') as HTMLElement;
    const stageWrapper = sectionEl.querySelector('.touch-pan-y') as HTMLElement;
    expect(stageWrapper).toBeInTheDocument();

    // Vertical scroll gesture (large deltaY, tiny deltaX): must NOT advance slide or pause
    fireEvent.touchStart(stageWrapper, { touches: [{ clientX: 180, clientY: 500 }] });
    fireEvent.touchEnd(stageWrapper, { changedTouches: [{ clientX: 188, clientY: 410 }] });

    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');
    expect(sectionEl).toHaveAttribute('data-autoplay-state', 'playing');

    // Horizontal swipe left (deltaX = -80, deltaY = 5): switches to Slide 2 and pauses autoplay
    fireEvent.touchStart(stageWrapper, { touches: [{ clientX: 280, clientY: 420 }] });
    fireEvent.touchEnd(stageWrapper, { changedTouches: [{ clientX: 200, clientY: 425 }] });

    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');
    expect(sectionEl).toHaveAttribute('data-autoplay-state', 'paused-by-user');

    await waitFor(() => {
      expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute('data-active-word', 'FAMILY');
    });
  });

  it('starts the 8000ms viewing countdown only after entrance settles and resets cleanly on manual slide selection', async () => {
    vi.useFakeTimers();

    await act(async () => {
      render(
        <MemoryRouter>
          <LivingTypographicHero />
        </MemoryRouter>
      );
      await Promise.resolve();
    });

    // Complete 1200ms entrance phase -> starts 8000ms viewing countdown
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_ENTRANCE_DURATION_MS);
    });

    // Advance 7900ms into viewing window (< 8000ms): still on Slide 1
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_VIEWING_DURATION_MS - 100);
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');
    expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute(
      'data-active-word',
      'FELLOWSHIP'
    );

    // Remaining 100ms completes full viewing period -> slide index commits
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');

    // Allow AnimatePresence mode="wait" exit transition (240ms) to settle -> Slide 2 mounts
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute('data-active-word', 'FAMILY');

    // Manual jump to Slide 3 mid-cycle resets viewing timer cleanly
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_ENTRANCE_DURATION_MS);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4000);
      fireEvent.click(screen.getByRole('tab', { name: 'Slide 3: WORSHIP' }));
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('03 / 03');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute('data-active-word', 'WORSHIP');

    // Complete fresh entrance + partial 6000ms viewing (< 8000ms): stays on Slide 3
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_ENTRANCE_DURATION_MS);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('03 / 03');
    expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute('data-active-word', 'WORSHIP');

    // Finishing the remaining 2000ms wraps back to Slide 1
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_VIEWING_DURATION_MS - 6000);
    });
    expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute(
      'data-active-word',
      'FELLOWSHIP'
    );
  });

  it('preserves explicit user pause across mouseLeave, blur, and tab visibility changes until Play is clicked', async () => {
    vi.useFakeTimers();

    await act(async () => {
      render(
        <MemoryRouter>
          <LivingTypographicHero />
        </MemoryRouter>
      );
      await Promise.resolve();
    });

    const sectionEl = document.querySelector('section[data-section-id="hero"]') as HTMLElement;
    const canvasEl = sectionEl.firstElementChild?.nextElementSibling as HTMLElement;
    const pauseToggle = screen.getByTestId('hero-pause-toggle');

    // Settle entrance first
    await act(async () => {
      await vi.advanceTimersByTimeAsync(HERO_ENTRANCE_DURATION_MS);
    });

    // User clicks Pause
    await act(async () => {
      fireEvent.click(pauseToggle);
    });
    expect(pauseToggle).toHaveAttribute('aria-pressed', 'true');
    expect(sectionEl).toHaveAttribute('data-autoplay-state', 'paused-by-user');

    const originalDescriptor = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    try {
      // Simulate hover leave, blur, and visibility return — explicit pause MUST NOT be overridden
      await act(async () => {
        fireEvent.mouseEnter(canvasEl);
        fireEvent.mouseLeave(canvasEl);
        fireEvent.focus(pauseToggle);
        fireEvent.blur(pauseToggle);
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => 'hidden',
        });
        document.dispatchEvent(new Event('visibilitychange'));
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => 'visible',
        });
        document.dispatchEvent(new Event('visibilitychange'));
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(25000);
      });

      expect(pauseToggle).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');
      expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute(
        'data-active-word',
        'FELLOWSHIP'
      );

      // User explicitly clicks Play -> autoplay resumes and advances after remaining viewing window
      await act(async () => {
        fireEvent.click(pauseToggle);
      });
      expect(pauseToggle).toHaveAttribute('aria-pressed', 'false');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(HERO_VIEWING_DURATION_MS + 50);
      });
      expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');
      expect(
        document.querySelector('img[data-placement-key="public.life.gallery_6"]')
      ).toBeInTheDocument();
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(document, 'visibilityState', originalDescriptor);
      } else {
        delete (document as { visibilityState?: DocumentVisibilityState }).visibilityState;
      }
    }
  });

  it('disables automatic slide advancement when prefers-reduced-motion is active', async () => {
    mockReduceMotion = true;
    vi.useFakeTimers();

    await act(async () => {
      render(
        <MemoryRouter>
          <LivingTypographicHero />
        </MemoryRouter>
      );
      await Promise.resolve();
    });

    act(() => {
      vi.advanceTimersByTime(20000);
    });

    expect(screen.getByTestId('living-lockup-stage')).toHaveAttribute(
      'data-active-word',
      'FELLOWSHIP'
    );
  });

  it('gracefully falls back when backend media placements return empty or image loading fails', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.hero.background': null,
      'public.life.gallery_2': null,
      'public.life.gallery_6': null,
      'public.life.gallery_1': null,
      'public.life.student_grid_2': null,
      'public.life.gallery_5': null,
      'public.life.gallery_3': null,
    });

    render(
      <MemoryRouter>
        <LivingTypographicHero />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(publicMediaService.getPlacements).toHaveBeenCalled();
    });

    expect(screen.getByTestId('hero-solid-word')).toBeInTheDocument();
    expect(document.querySelector('img[data-placement-key="public.life.gallery_2"]')).not.toBeInTheDocument();
  });

  it('uses mobile SVG viewBox, mobile actions stack, and consistent 8000ms viewing cadence when max-width: 639px matches', async () => {
    vi.useFakeTimers();
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('max-width: 639px') || query.includes('max-width: 1023px'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as typeof window.matchMedia;

    try {
      await act(async () => {
        render(
          <MemoryRouter>
            <LivingTypographicHero
              heroContent={{
                headline: 'Faith. Friends. FUTA.',
                supportingText:
                  'We are the Anglican Students Fellowship at the Federal University of Technology, Akure, a campus family growing in Christ, grounded in Scripture, and walking together.',
                primaryCtaText: 'Join a Family Group',
                secondaryCtaText: 'Explore Gatherings',
              }}
            />
          </MemoryRouter>
        );
        await Promise.resolve();
      });

      const sectionEl = document.querySelector('section[data-section-id="hero"]') as HTMLElement;
      expect(sectionEl).toHaveAttribute('data-viewport-mode', 'mobile');

      // Word-aware mobile viewBox tuned per word (FELLOWSHIP = 288x54)
      const solidSvg = screen.getByTestId('hero-solid-word').querySelector('svg');
      expect(solidSvg).toHaveAttribute('viewBox', '0 0 288 54');

      // Mobile supporting copy and primary/secondary actions appear in hero stage
      expect(screen.getByTestId('hero-mobile-supporting-copy')).toHaveTextContent(
        HERO_MOBILE_SUPPORTING_COPY
      );
      const mobilePrimaryCta = screen.getByTestId('hero-mobile-primary-cta');
      expect(mobilePrimaryCta).toHaveTextContent(HERO_MOBILE_PRIMARY_CTA_LABEL);
      expect(mobilePrimaryCta).toHaveAttribute('href', '/portal');

      const mobileSecondaryLink = screen.getByTestId('hero-mobile-secondary-link');
      expect(mobileSecondaryLink).toHaveTextContent(HERO_MOBILE_SECONDARY_CTA_LABEL);
      expect(mobileSecondaryLink).toHaveAttribute('href', '#schedule');

      // Compact mobile control dock renders single non-duplicated controls
      expect(screen.getByTestId('hero-mobile-control-dock')).toBeInTheDocument();
      expect(screen.getAllByRole('tablist')).toHaveLength(1);
      expect(screen.getAllByRole('tab')).toHaveLength(HERO_SLIDES.length);
      expect(screen.getAllByRole('button', { name: 'Previous slide' })).toHaveLength(1);
      expect(screen.getAllByRole('button', { name: 'Next slide' })).toHaveLength(1);
      expect(screen.queryByTestId('hero-classic-switch')).not.toBeInTheDocument();
      expect(screen.queryByText(/classic hero/i)).not.toBeInTheDocument();

      const mobilePauseToggle = screen.getByTestId('hero-pause-toggle');
      expect(mobilePauseToggle).toHaveAttribute('aria-label', 'Pause slideshow');
      expect(mobilePauseToggle).toHaveAttribute('aria-pressed', 'false');
      expect(mobilePauseToggle.textContent?.trim()).toBe('');

      // Consistent 1200ms entrance + 8000ms viewing cadence across devices
      await act(async () => {
        await vi.advanceTimersByTimeAsync(HERO_ENTRANCE_DURATION_MS);
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(HERO_VIEWING_DURATION_MS - 100);
      });
      expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');

      await act(async () => {
        await vi.advanceTimersByTimeAsync(150);
      });
      expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('02 / 03');

      // Pause/Play icon toggle and Previous/Next wrap cleanly on mobile
      await act(async () => {
        fireEvent.click(mobilePauseToggle);
      });
      expect(mobilePauseToggle).toHaveAttribute('aria-pressed', 'true');
      expect(mobilePauseToggle).toHaveAttribute('aria-label', 'Play slideshow');

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
      });
      expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('01 / 03');

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
      });
      expect(screen.getByTestId('hero-slide-counter')).toHaveTextContent('03 / 03');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it('uses intermediate tablet SVG metrics when max-width: 1023px matches without mobile', async () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('max-width: 1023px'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as typeof window.matchMedia;

    try {
      render(
        <MemoryRouter>
          <LivingTypographicHero />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(publicMediaService.getPlacements).toHaveBeenCalled();
      });

      const sectionEl = document.querySelector('section[data-section-id="hero"]') as HTMLElement;
      expect(sectionEl).toHaveAttribute('data-viewport-mode', 'tablet');
      const solidSvg = screen.getByTestId('hero-solid-word').querySelector('svg');
      expect(solidSvg).toHaveAttribute('viewBox', '0 0 1000 124');
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
