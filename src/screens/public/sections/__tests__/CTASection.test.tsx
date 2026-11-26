/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CTASection from '../CTASection';
import { CtaSectionCopy } from '../../../../types/websiteCopy';

const SAMPLE_CTA_COPY: CtaSectionCopy = {
  heading: 'Maybe You Should Come Along.',
  text: 'University is a journey. Faith is a journey too.\n\nYou don\'t have to walk either one alone.',
  ctaButtonText: 'Come Worship With Us',
};

describe('CTASection Concept A Redesign', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders cinematic maroon closing stage, CMS heading, copy, primary portal link, and verified visit anchor', () => {
    const scrollIntoViewMock = vi.fn();
    const { container } = render(
      <MemoryRouter>
        <div>
          <CTASection ctaContent={SAMPLE_CTA_COPY} />
          <section
            data-section-id="visit"
            ref={(el) => {
              if (el) el.scrollIntoView = scrollIntoViewMock;
            }}
          />
        </div>
      </MemoryRouter>
    );

    const section = container.querySelector('section[data-section-id="cta"]');
    expect(section).toHaveAttribute('id', 'cta');
    expect(section).toHaveClass('bg-[#430411]');

    expect(screen.getByRole('heading', { name: 'Maybe You Should Come Along.' })).toBeInTheDocument();
    expect(screen.getByText(/University is a journey\. Faith is a journey too\./)).toBeInTheDocument();
    expect(screen.getByText(/You don't have to walk either one alone\./)).toBeInTheDocument();

    const portalBtn = screen.getByTestId('cta-portal-button');
    expect(portalBtn).toHaveTextContent('Come Worship With Us');
    expect(portalBtn.closest('a')).toHaveAttribute('href', '/portal');

    const visitBtn = screen.getByTestId('cta-visit-button');
    expect(visitBtn).toHaveTextContent('Review Visit Information');
    expect(visitBtn).toHaveAttribute('href', '#visit');

    fireEvent.click(visitBtn);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' });
  });
});
