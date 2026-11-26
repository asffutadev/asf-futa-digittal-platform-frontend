/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import PublicFooter from '../PublicFooter';

describe('PublicFooter link integrity, contrast, and reduced-motion scrolling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not render dead placeholder links (#, #contact, or /tech)', () => {
    const { container } = render(
      <MemoryRouter>
        <PublicFooter />
      </MemoryRouter>
    );

    const anchors = Array.from(container.querySelectorAll('a'));
    anchors.forEach((anchor) => {
      const href = anchor.getAttribute('href');
      expect(href).toBeTruthy();
      expect(href).not.toBe('#');
      expect(href).not.toBe('#contact');
      expect(href).not.toBe('/tech');
    });

    expect(screen.getByRole('link', { name: 'Member App' })).toHaveAttribute('href', '/portal');
    expect(screen.getByText('Powered by ASF FUTA')).toBeInTheDocument();
  });

  it('renders all 7 official social media links with exact URLs, new tab attributes, and accessible labels', () => {
    render(
      <MemoryRouter>
        <PublicFooter />
      </MemoryRouter>
    );

    expect(screen.getByText('Connect With Us')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Stay connected with ASF FUTA. Follow our activities, worship with us online, and be part of our growing community.'
      )
    ).toBeInTheDocument();

    const expectedLinks = [
      { name: 'YouTube', url: 'https://www.youtube.com/@ASFFUTA', label: 'Follow ASF FUTA on YouTube' },
      { name: 'Facebook', url: 'https://www.facebook.com/Asffutang', label: 'Follow ASF FUTA on Facebook' },
      { name: 'Instagram', url: 'https://www.instagram.com/asffutang', label: 'Follow ASF FUTA on Instagram' },
      { name: 'TikTok', url: 'https://www.tiktok.com/@asffuta', label: 'Follow ASF FUTA on TikTok' },
      { name: 'Spotify', url: 'https://open.spotify.com/show/5CUi8IJ5XD600oKA6hSe4k', label: 'Listen to ASF FUTA on Spotify' },
      { name: 'Telegram', url: 'https://t.me/ASFFUTA', label: 'Join ASF FUTA on Telegram' },
      { name: 'WhatsApp', url: 'https://wa.me/2348033646293', label: 'Join ASF FUTA on WhatsApp' },
    ];

    expectedLinks.forEach((item) => {
      const link = screen.getByRole('link', { name: item.label });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute('href', item.url);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });
  });

  it('scrolls smoothly to target section and respects prefers-reduced-motion', () => {
    const visitSection = document.createElement('section');
    visitSection.setAttribute('data-section-id', 'visit');
    const scrollIntoViewMock = vi.fn();
    visitSection.scrollIntoView = scrollIntoViewMock;
    document.body.appendChild(visitSection);

    render(
      <MemoryRouter>
        <PublicFooter />
      </MemoryRouter>
    );

    const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('matchMedia', matchMediaMock);

    fireEvent.click(screen.getByRole('link', { name: 'Support ASF' }));
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' });

    matchMediaMock.mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    fireEvent.click(screen.getByRole('link', { name: 'First-Time Guests' }));
    expect(scrollIntoViewMock).toHaveBeenLastCalledWith({ behavior: 'auto' });

    document.body.removeChild(visitSection);
    vi.unstubAllGlobals();
  });
});
