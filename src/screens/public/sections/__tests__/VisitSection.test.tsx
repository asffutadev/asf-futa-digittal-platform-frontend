/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import VisitSection from '../VisitSection';
import { publicMediaService } from '../../../../services/media/media.service';
import { imageCacheService } from '../../../../services/image/imageCache.service';
import { VisitSectionCopy } from '../../../../types/websiteCopy';

const SAMPLE_VISIT_UNCONFIRMED_COPY: VisitSectionCopy = {
  headline: "Never Been to ASF Before?",
  subheading: "That's completely fine.",
  introText: "You don't need to know anyone.\nYou don't need an invitation.\nJust come.",
  step1Title: "Show Up",
  step1Desc: "Come to one of our gatherings.",
  step2Title: "Meet People",
  step2Desc: "Meet students who are walking the same university journey.",
  step3Title: "Find Your Place",
  step3Desc: "Stay, grow, serve, and become part of the community.",
  visitHeadline: "Come Worship With Us",
  visitSubheading: "Whether you're a fresher, a returning student, or simply looking for a Christian community on campus.",
  locationName: "Federal University of Technology, Akure",
  mainGatheringName: "Sunday Worship Service",
  serviceTime: "8:00 AM",
  serviceVenue: "TBD (Official Venue)",
  directionsCtaText: "Get Directions",
};

const SAMPLE_VISIT_CONFIRMED_COPY: VisitSectionCopy = {
  ...SAMPLE_VISIT_UNCONFIRMED_COPY,
  serviceVenue: "Chapel of Faith, FUTA North Gate",
};

describe('VisitSection Concept A Redesign', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(imageCacheService, 'isOnline').mockReturnValue(true);
    vi.spyOn(imageCacheService, 'getCachedImage').mockResolvedValue(null);
    vi.spyOn(imageCacheService, 'cacheImage').mockImplementation(async (url: string) => url);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders editorial register, welcome heading, intro text, and 3-step guidance without fake directions CTA', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockReturnValue(new Promise(() => {}));

    const { container } = render(<VisitSection visitContent={SAMPLE_VISIT_UNCONFIRMED_COPY} />);

    const section = container.querySelector('section[data-section-id="visit"]');
    expect(section).toHaveAttribute('id', 'visit');
    expect(screen.getByTestId('visit-editorial-label')).toHaveTextContent('04 · YOUR FIRST VISIT');
    expect(screen.getByRole('heading', { name: "Never Been to ASF Before?" })).toBeInTheDocument();
    expect(screen.getByText("That's completely fine.")).toBeInTheDocument();
    expect(screen.getByText("You don't need to know anyone.")).toBeInTheDocument();
    expect(screen.getByText("Just come.")).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Show Up' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Meet People' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Find Your Place' })).toBeInTheDocument();

    // Verify unconfirmed venue is handled honestly and no fake directions button exists
    expect(screen.getByTestId('visit-service-venue')).toHaveTextContent(
      'Please contact fellowship for confirmed venue'
    );
    expect(screen.queryByRole('button', { name: /Get Directions/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Get Directions/i)).not.toBeInTheDocument();
  });

  it('renders confirmed venue when provided by CMS and handles optional photo placement', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockResolvedValue({
      'public.visit.photo': {
        id: 'visit-img',
        url: 'https://res.cloudinary.com/chnickbm/image/upload/v1789570000/asf/media/visit_welcome.jpg',
        format: 'jpg',
        mimeType: 'image/jpeg',
        bytes: 720000,
        width: 1600,
        height: 1000,
        altText: 'Students welcoming visitors at ASF FUTA gathering',
      },
    });

    render(<VisitSection visitContent={SAMPLE_VISIT_CONFIRMED_COPY} />);

    await waitFor(() => {
      expect(screen.getByTestId('visit-photo-frame')).toBeInTheDocument();
    });

    expect(screen.getByTestId('visit-service-venue')).toHaveTextContent(
      'Chapel of Faith, FUTA North Gate'
    );
    expect(screen.getByTestId('visit-service-time')).toHaveTextContent('8:00 AM');

    const img = await screen.findByAltText('Students welcoming visitors at ASF FUTA gathering');
    expect(img).toHaveAttribute(
      'src',
      expect.stringContaining('visit_welcome.jpg')
    );
  });

  it('renders accessible First-Time Visitor Q&A Accordion with keyboard navigation and verified CMS gathering answers', async () => {
    vi.spyOn(publicMediaService, 'getPlacements').mockReturnValue(new Promise(() => {}));

    render(<VisitSection visitContent={SAMPLE_VISIT_CONFIRMED_COPY} />);

    expect(screen.getByTestId('visit-faq-section')).toBeInTheDocument();
    const firstTrigger = screen.getByTestId('visit-faq-trigger-background');
    const secondTrigger = screen.getByTestId('visit-faq-trigger-gathering-details');
    const thirdTrigger = screen.getByTestId('visit-faq-trigger-weekly-schedule');

    // First question starts open
    expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'false');

    // Keyboard ArrowDown moves focus from first trigger to second trigger
    firstTrigger.focus();
    fireEvent.keyDown(firstTrigger, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(secondTrigger);

    // Clicking second trigger expands gathering details with dynamic confirmed CMS venue
    fireEvent.click(secondTrigger);
    expect(secondTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(firstTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('visit-faq-panel-gathering-details')).toHaveTextContent(
      'Chapel of Faith, FUTA North Gate'
    );

    // Expanding third trigger reveals Member Portal action link
    fireEvent.click(thirdTrigger);
    expect(thirdTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Open Member Portal' })).toHaveAttribute('href', '/portal');
  });
});
