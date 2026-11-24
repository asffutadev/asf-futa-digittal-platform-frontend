/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AboutSection from '../AboutSection';
import { publicMediaService } from '../../../../services/media/media.service';
import { imageCacheService } from '../../../../services/image/imageCache.service';
import { AboutSectionCopy } from '../../../../types/websiteCopy';

const SAMPLE_ABOUT_COPY: AboutSectionCopy = {
  headline: 'We Follow Jesus Together.',
  description:
    "ASF means Anglican Students' Fellowship. We're a community of students who desire to know Christ, grow in God's Word, live faithfully, and encourage one another throughout our university journey.\n\nHere, faith isn't something we practise alone, it becomes part of everyday student life.",
  worshipTitle: 'We Worship',
  worshipDesc: 'We lift our voices, open our hearts, and gather simply to give God praise.',
  learnTitle: 'We Learn',
  learnDesc: "We open the Bible, ask questions, listen, and grow deeper in God's Word.",
  prayTitle: 'We Pray',
  prayDesc: "For one another. For our campus. For our future. And for God's will in our lives.",
  lifeTitle: 'We Do Life Together',
  lifeDesc:
    "Because university isn't just lectures and exams. We laugh, encourage one another, make memories, and walk through life together.",
};

describe('AboutSection Concept A Redesign', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(imageCacheService, 'isOnline').mockReturnValue(true);
    vi.spyOn(imageCacheService, 'getCachedImage').mockResolvedValue(null);
    vi.spyOn(imageCacheService, 'cacheImage').mockImplementation(async (url: string) => url);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders CMS heading, paragraphs, editorial label, four numbered pillars with SVG icons, and reflective anchor', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.about.community_photo': {
        id: 'fresh-about-photo',
        url: 'https://res.cloudinary.com/chnickbm/image/upload/v1790000000/asf/media/new_community_gathering.jpg',
        format: 'jpg',
        mimeType: 'image/jpeg',
        bytes: 850000,
        width: 2400,
        height: 1800,
        altText: 'Students worshipping together in St. Jude Chapel',
      },
    });

    render(<AboutSection aboutContent={SAMPLE_ABOUT_COPY} />);

    expect(screen.getByTestId('about-editorial-label')).toHaveTextContent('01 · ABOUT ASF');
    expect(screen.getByRole('heading', { name: 'We Follow Jesus Together.' })).toBeInTheDocument();
    expect(screen.getByText(/ASF means Anglican Students' Fellowship/)).toBeInTheDocument();
    expect(screen.getByText(/Here, faith isn't something we practise alone/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "It's More Than a Service." })).toBeInTheDocument();

    const expectedPillars = [
      { num: '01', title: 'We Worship', desc: SAMPLE_ABOUT_COPY.worshipDesc },
      { num: '02', title: 'We Learn', desc: SAMPLE_ABOUT_COPY.learnDesc },
      { num: '03', title: 'We Pray', desc: SAMPLE_ABOUT_COPY.prayDesc },
      { num: '04', title: 'We Do Life Together', desc: SAMPLE_ABOUT_COPY.lifeDesc },
    ];

    expectedPillars.forEach(({ num, title, desc }) => {
      const card = screen.getByTestId(`about-pillar-${num}`);
      expect(card).toHaveTextContent(num);
      expect(card).toHaveTextContent(title);
      expect(card).toHaveTextContent(desc);
      expect(card.querySelector('svg')).not.toBeNull();
    });

    await waitFor(() => {
      const frame = screen.getByTestId('about-photo-frame');
      expect(frame).toHaveAttribute('data-placement-key', 'public.about.community_photo');
    });

    const img = await screen.findByAltText('Students worshipping together in St. Jude Chapel');
    expect(img).toHaveAttribute(
      'src',
      expect.stringContaining('/image/upload/f_auto,q_auto,w_1200,c_limit/')
    );
  });

  it('renders the CMS-managed public.about.community_photo photograph directly without watermark suppression', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.about.community_photo': {
        id: 'legacy-about',
        url: 'https://res.cloudinary.com/chnickbm/image/upload/v1789566000/asf/media/z3v3sorb3gd7yzmbpoya.jpg',
        format: 'jpg',
        mimeType: 'image/jpeg',
        bytes: 1200000,
        width: 4069,
        height: 3255,
      },
    });

    render(<AboutSection aboutContent={SAMPLE_ABOUT_COPY} />);

    await waitFor(() => {
      const frame = screen.getByTestId('about-photo-frame');
      expect(frame).toHaveAttribute('data-placement-key', 'public.about.community_photo');
    });
    expect(screen.queryByTestId('about-photo-fallback')).not.toBeInTheDocument();

    const img = await screen.findByAltText(
      "Anglican Students' Fellowship (ASF) FUTA students gathered in fellowship on campus"
    );
    expect(img).toHaveAttribute(
      'src',
      expect.stringContaining('z3v3sorb3gd7yzmbpoya.jpg')
    );
  });

  it('renders an Anglican architectural fallback when no community media placement is available', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.about.community_photo': null,
    });

    render(<AboutSection aboutContent={SAMPLE_ABOUT_COPY} />);

    await waitFor(() => {
      expect(screen.getByTestId('about-photo-fallback')).toBeInTheDocument();
    });
    expect(screen.getByText('ASF FUTA Campus Community')).toBeInTheDocument();
    expect(
      screen.getByAltText("Anglican Students' Fellowship Official Crest")
    ).toBeInTheDocument();
  });

  it('scrolls smoothly to the schedule section when clicking See Weekly Gatherings and respects reduced motion', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.about.community_photo': null,
    });

    const scrollIntoViewMock = vi.fn();
    render(
      <div>
        <AboutSection aboutContent={SAMPLE_ABOUT_COPY} />
        <section
          data-section-id="schedule"
          ref={(el) => {
            if (el) el.scrollIntoView = scrollIntoViewMock;
          }}
        />
      </div>
    );

    const scheduleLink = screen.getByTestId('about-schedule-link');
    expect(scheduleLink).toHaveAttribute('href', '#schedule');
    fireEvent.click(scheduleLink);

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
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

    fireEvent.click(scheduleLink);
    expect(scrollIntoViewMock).toHaveBeenLastCalledWith({ behavior: 'auto' });

    window.matchMedia = originalMatchMedia;
    expect(await screen.findByTestId('about-photo-fallback')).toBeInTheDocument();
  });
});
