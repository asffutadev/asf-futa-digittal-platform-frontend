/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SectionRenderer from '../SectionRenderer';
import { DEFAULT_WEBSITE_COPY } from '../../../../services/websiteCopy/websiteCopy.service';
import { publicMediaService } from '../../../../services/media/media.service';

describe('SectionRenderer Hero Permanence (Classic Hero Removed)', () => {
  const heroSection = {
    id: 'sec-hero',
    sectionKey: 'sec-hero',
    isCore: true,
    type: 'hero' as const,
    title: 'Hero Welcome',
    configuration: { background: 'default' as const },
    order: 1,
    status: 'published' as const,
    isVisible: true,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({});
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    vi.restoreAllMocks();
  });

  it('always renders the cinematic hero without classic switch controls on desktop', async () => {
    render(
      <MemoryRouter>
        <SectionRenderer section={heroSection} copy={DEFAULT_WEBSITE_COPY} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(publicMediaService.getPlacements).toHaveBeenCalled();
    });

    const heroEl = document.querySelector('section[data-section-id="hero"]');
    expect(heroEl).toBeInTheDocument();
    expect(heroEl).toHaveAttribute('data-hero-variant', 'living-typographic');
    expect(screen.queryByTestId('hero-classic-switch')).not.toBeInTheDocument();
    expect(screen.queryByText(/Classic CMS Hero/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Preview Typographic Hero/i)).not.toBeInTheDocument();
  });

  it('ignores ?hero=classic query parameter and continues rendering the cinematic hero', async () => {
    window.history.replaceState({}, '', '/?hero=classic');

    render(
      <MemoryRouter>
        <SectionRenderer section={heroSection} copy={DEFAULT_WEBSITE_COPY} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(publicMediaService.getPlacements).toHaveBeenCalled();
    });

    const heroEl = document.querySelector('section[data-section-id="hero"]');
    expect(heroEl).toBeInTheDocument();
    expect(heroEl).toHaveAttribute('data-hero-variant', 'living-typographic');
    expect(screen.queryByTestId('hero-classic-switch')).not.toBeInTheDocument();
    expect(screen.queryByText(/Classic CMS Hero/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Preview Typographic Hero/i)).not.toBeInTheDocument();
  });

  it('renders no classic switch controls on mobile viewports', async () => {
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
      render(
        <MemoryRouter>
          <SectionRenderer section={heroSection} copy={DEFAULT_WEBSITE_COPY} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(publicMediaService.getPlacements).toHaveBeenCalled();
      });

      const heroEl = document.querySelector('section[data-section-id="hero"]');
      expect(heroEl).toHaveAttribute('data-viewport-mode', 'mobile');
      expect(heroEl).toHaveAttribute('data-hero-variant', 'living-typographic');
      expect(screen.queryByTestId('hero-classic-switch')).not.toBeInTheDocument();
      expect(screen.queryByText(/Classic CMS Hero/i)).not.toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
