/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LifeSection, { ALL_LIFE_PLACEMENT_KEYS } from '../LifeSection';
import { publicMediaService } from '../../../../services/media/media.service';
import { imageCacheService } from '../../../../services/image/imageCache.service';
import { LifeSectionCopy } from '../../../../types/websiteCopy';
import { MediaAsset } from '../../../../types/media';

const SAMPLE_LIFE_COPY: LifeSectionCopy = {
  heading: 'Just Students. Just Like You.',
  supportingCopy:
    "We're students. We have lectures. We write tests. We have group assignments. We celebrate birthdays.\n\nAnd in the middle of all of it, we follow Jesus together.",
  lifeAtAsfHeading: 'Life at ASF',
  lifeAtAsfSubheading:
    'Worship. Fellowship. Service. Memories. A glimpse into life together at ASF FUTA.',
};

function makeAsset(id: string, file: string, width: number, height: number, altText?: string | null): MediaAsset {
  return {
    id,
    url: `https://res.cloudinary.com/chnickbm/image/upload/v1789580000/asf/media/${file}`,
    format: 'jpg',
    mimeType: 'image/jpeg',
    bytes: 950000,
    width,
    height,
    altText: altText ?? undefined,
  };
}

const FULL_CMS_PLACEMENTS: Record<string, MediaAsset | null> = {
  'public.life.student_grid_1': makeAsset('sg1', 'DSC_0010.jpg', 2666, 3332, null),
  'public.life.student_grid_2': makeAsset('sg2', 'DSC_0020.jpg', 3332, 2666, null),
  'public.life.student_grid_3': makeAsset('sg3', 'DSC_0438.jpg', 3264, 4080, null),
  'public.life.student_grid_4': makeAsset('g2_dup', 'DSC_4167.jpg', 4224, 3264, 'girl praying now'),
  'public.life.gallery_1': makeAsset('g1', 'DSC_2310.jpg', 3790, 3032, null),
  'public.life.gallery_2': makeAsset('g2_dup', 'DSC_4167.jpg', 4224, 3264, 'girl praying now'),
  'public.life.gallery_3': makeAsset('g3', 'DSC_0123.jpg', 3630, 2904, null),
  'public.life.gallery_4': makeAsset('g4', 'DSC_0327.jpg', 4486, 2971, null),
  'public.life.gallery_5': makeAsset('g5', 'DSC_0470.jpg', 2821, 2257, null),
  'public.life.gallery_6': makeAsset('g6', 'DSC_9656.jpg', 4069, 3255, null),
};

describe('LifeSection Concept A Documentary Essay', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(imageCacheService, 'isOnline').mockReturnValue(true);
    vi.spyOn(imageCacheService, 'getCachedImage').mockResolvedValue(null);
    vi.spyOn(imageCacheService, 'cacheImage').mockImplementation(async (url: string) => url);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders preserved CMS copy, editorial register, three Concept A pillars, and preserves all 10 media placement keys', async () => {
    const placementsSpy = vi
      .spyOn(publicMediaService, 'getPlacements')
      .mockResolvedValue(FULL_CMS_PLACEMENTS);

    const { container } = render(<LifeSection lifeContent={SAMPLE_LIFE_COPY} />);

    const section = container.querySelector('section[data-section-id="life"]');
    expect(section).toHaveAttribute('id', 'life');
    expect(screen.getByTestId('life-editorial-label')).toHaveTextContent('03 · LIFE TOGETHER');
    expect(screen.getByRole('heading', { name: 'Just Students. Just Like You.' })).toBeInTheDocument();
    expect(screen.getByText(/We're students\. We have lectures\./)).toBeInTheDocument();
    expect(screen.getByText(/And in the middle of all of it, we follow Jesus together\./)).toBeInTheDocument();
    expect(screen.getByTestId('life-story-heading')).toHaveTextContent('Life at ASF');
    expect(screen.getByText(SAMPLE_LIFE_COPY.lifeAtAsfSubheading)).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Rooted in Christ' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Growing Together' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Living It on Campus' })).toBeInTheDocument();

    await waitFor(() => {
      expect(placementsSpy).toHaveBeenCalledWith([...ALL_LIFE_PLACEMENT_KEYS]);
    });

    expect(ALL_LIFE_PLACEMENT_KEYS).toHaveLength(10);
    expect(ALL_LIFE_PLACEMENT_KEYS).toContain('public.life.gallery_1');
    expect(ALL_LIFE_PLACEMENT_KEYS).toContain('public.life.gallery_6');
    expect(ALL_LIFE_PLACEMENT_KEYS).toContain('public.life.student_grid_1');
    expect(ALL_LIFE_PLACEMENT_KEYS).toContain('public.life.student_grid_4');
  });

  it('assigns 5 distinct non-Hero/non-About/non-Schedule photographs with optimized lazy-loaded images and accurate visible captions', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue(FULL_CMS_PLACEMENTS);

    render(<LifeSection lifeContent={SAMPLE_LIFE_COPY} />);

    await waitFor(() => {
      expect(screen.getByTestId('life-plate-anchor')).toHaveAttribute(
        'data-placement-key',
        'public.life.gallery_4'
      );
    });

    expect(screen.getByTestId('life-plate-portrait-left')).toHaveAttribute(
      'data-placement-key',
      'public.life.student_grid_1'
    );
    expect(screen.getByTestId('life-plate-landscape-center')).toHaveAttribute(
      'data-placement-key',
      'public.life.student_grid_2'
    );
    expect(screen.getByTestId('life-plate-portrait-right')).toHaveAttribute(
      'data-placement-key',
      'public.life.student_grid_3'
    );
    expect(screen.getByTestId('life-plate-closing')).toHaveAttribute(
      'data-placement-key',
      'public.life.gallery_5'
    );

    const anchorImg = await screen.findByAltText(
      'Smiling ASF FUTA students standing together in front of a fellowship welcome banner'
    );
    expect(anchorImg).toHaveAttribute('loading', 'lazy');
    expect(anchorImg).toHaveAttribute(
      'src',
      expect.stringContaining('/image/upload/f_auto,q_auto,w_1200,c_limit/')
    );

    // Ensure all 5 rendered images use distinct URLs with zero duplication
    const renderedImgs = screen.getAllByRole('img');
    expect(renderedImgs).toHaveLength(5);
    const srcs = renderedImgs.map((img) => img.getAttribute('src'));
    expect(new Set(srcs).size).toBe(5);
  });

  it('deduplicates images if CMS only populates a subset or assigns duplicate assets across keys', async () => {
    const partialPlacements: Record<string, MediaAsset | null> = {
      'public.life.student_grid_1': null,
      'public.life.student_grid_2': null,
      'public.life.student_grid_3': null,
      'public.life.student_grid_4': makeAsset('dup', 'DSC_4167.jpg', 4224, 3264),
      'public.life.gallery_1': makeAsset('g1', 'DSC_2310.jpg', 3790, 3032),
      'public.life.gallery_2': makeAsset('dup', 'DSC_4167.jpg', 4224, 3264),
      'public.life.gallery_3': makeAsset('g3', 'DSC_0123.jpg', 3630, 2904),
      'public.life.gallery_4': makeAsset('g4', 'DSC_0327.jpg', 4486, 2971),
      'public.life.gallery_5': makeAsset('g5', 'DSC_0470.jpg', 2821, 2257),
      'public.life.gallery_6': makeAsset('g6', 'DSC_9656.jpg', 4069, 3255),
    };

    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue(partialPlacements);

    render(<LifeSection lifeContent={SAMPLE_LIFE_COPY} />);

    const renderedImgs = await screen.findAllByRole('img');
    expect(renderedImgs).toHaveLength(5);
    const srcs = renderedImgs.map((img) => img.getAttribute('src'));
    expect(new Set(srcs).size).toBe(5);
  });

  it('renders graceful architectural fallbacks when CMS media placements are unavailable', async () => {
    const emptyPlacements: Record<string, MediaAsset | null> = {};
    ALL_LIFE_PLACEMENT_KEYS.forEach((key) => {
      emptyPlacements[key] = null;
    });
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue(emptyPlacements);

    render(<LifeSection lifeContent={SAMPLE_LIFE_COPY} />);

    await waitFor(() => {
      expect(screen.getByTestId('life-plate-anchor-fallback')).toBeInTheDocument();
    });

    expect(screen.getByTestId('life-plate-portrait-left-fallback')).toBeInTheDocument();
    expect(screen.getByTestId('life-plate-landscape-center-fallback')).toBeInTheDocument();
    expect(screen.getByTestId('life-plate-portrait-right-fallback')).toBeInTheDocument();
    expect(screen.getByTestId('life-plate-closing-fallback')).toBeInTheDocument();
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it('smoothly scrolls to VisitSection on clicking the closing transition link and respects reduced motion', async () => {
    const emptyPlacements: Record<string, MediaAsset | null> = {};
    ALL_LIFE_PLACEMENT_KEYS.forEach((key) => {
      emptyPlacements[key] = null;
    });
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue(emptyPlacements);

    const scrollIntoViewMock = vi.fn();
    render(
      <div>
        <LifeSection lifeContent={SAMPLE_LIFE_COPY} />
        <section
          data-section-id="visit"
          ref={(el) => {
            if (el) el.scrollIntoView = scrollIntoViewMock;
          }}
        />
      </div>
    );

    const visitLink = screen.getByTestId('life-visit-link');
    expect(visitLink).toHaveAttribute('href', '#visit');
    fireEvent.click(visitLink);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' });

    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;

    fireEvent.click(visitLink);
    expect(scrollIntoViewMock).toHaveBeenLastCalledWith({ behavior: 'auto' });
    window.matchMedia = originalMatchMedia;

    expect(await screen.findByTestId('life-plate-anchor-fallback')).toBeInTheDocument();
  });

  it('opens interactive Documentary Plate Lightbox, steps across plates with controls/keyboard, and closes cleanly', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue(FULL_CMS_PLACEMENTS);

    render(<LifeSection lifeContent={SAMPLE_LIFE_COPY} />);

    await waitFor(() => {
      expect(screen.getByTestId('life-plate-anchor-trigger')).toBeInTheDocument();
    });

    // Click Plate 01 trigger
    const anchorTrigger = screen.getByTestId('life-plate-anchor-trigger');
    fireEvent.click(anchorTrigger);

    const dialog = await screen.findByTestId('life-lightbox-dialog');
    expect(dialog).toHaveAttribute('role', 'dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Plate 01 · 01 / 05')).toBeInTheDocument();

    // Advance via Next button -> Plate 02
    fireEvent.click(screen.getByTestId('life-lightbox-next'));
    expect(await screen.findByText('Plate 02 · 02 / 05')).toBeInTheDocument();

    // Advance via ArrowRight keyboard -> Plate 03
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(await screen.findByText('Plate 03 · 03 / 05')).toBeInTheDocument();

    // Step backward via ArrowLeft keyboard -> Plate 02
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(await screen.findByText('Plate 02 · 02 / 05')).toBeInTheDocument();

    // Dismiss via Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('life-lightbox-dialog')).not.toBeInTheDocument();
    });
  });

  it('opens fallback architectural plate inside lightbox when CMS photos are unavailable', async () => {
    const emptyPlacements: Record<string, MediaAsset | null> = {};
    ALL_LIFE_PLACEMENT_KEYS.forEach((key) => {
      emptyPlacements[key] = null;
    });
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue(emptyPlacements);

    render(<LifeSection lifeContent={SAMPLE_LIFE_COPY} />);

    const closingTrigger = await screen.findByTestId('life-plate-closing-trigger');
    fireEvent.click(closingTrigger);

    expect(await screen.findByTestId('life-lightbox-fallback')).toBeInTheDocument();
    expect(screen.getByText('Plate 05 · 05 / 05')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('life-lightbox-close'));
    await waitFor(() => {
      expect(screen.queryByTestId('life-lightbox-dialog')).not.toBeInTheDocument();
    });
  });
});
