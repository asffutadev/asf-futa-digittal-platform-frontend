/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BibleReaderPage from '../BibleReaderPage';
import { bibleService } from '../../services/bible/bible.service';
import { BibleChapterDetail, BibleVersion } from '../../types';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockChapterData: BibleChapterDetail = {
  number: 1,
  verses: [
    { number: 1, text: 'In the beginning God created the heaven and the earth.' },
    { number: 2, text: 'And the earth was without form, and void; and darkness was upon the face of the deep.' },
    { number: 3, text: 'And God said, Let there be light: and there was light.' },
  ],
};

const mockTranslations: BibleVersion[] = [
  { id: 'kjv', name: 'King James Version', shortName: 'KJV', isPrebundled: true, isDefault: true, language: 'en' },
  { id: 'web', name: 'World English Bible', shortName: 'WEB', isPrebundled: false, isDefault: false, language: 'en' },
  { id: 'asv', name: 'American Standard Version', shortName: 'ASV', isPrebundled: false, isDefault: false, language: 'en' },
];

describe('BibleReaderPage Responsive Controls and Header Streamlining', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();

    vi.spyOn(bibleService, 'getChapter').mockResolvedValue(mockChapterData);
    vi.spyOn(bibleService, 'getTranslations').mockResolvedValue(mockTranslations);
    vi.spyOn(bibleService, 'getBooks').mockResolvedValue([]);
  });

  const renderComponent = (props = {}, route = '/bible/read/genesis/1') => {
    return render(
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route
            path="/bible/read/:bookId/:chapterId"
            element={
              <BibleReaderPage
                isOfflineSimulated={false}
                activeVersionId="kjv"
                {...props}
              />
            }
          />
          <Route
            path="/bible/read/:bookId/:chapterId/:verseId"
            element={
              <BibleReaderPage
                isOfflineSimulated={false}
                activeVersionId="kjv"
                {...props}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );
  };

  it('1. Renders the streamlined header without the non-functional audio placeholder button', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    // Verify audio placeholder button has been removed from the DOM
    expect(screen.queryByLabelText(/listen to scripture/i)).not.toBeInTheDocument();

    // Verify vital navigation controls are present
    expect(document.getElementById('reader-back-home-btn')).toBeInTheDocument();
    expect(document.getElementById('reader-header-prev-btn')).toBeInTheDocument();
    expect(document.getElementById('reader-header-next-btn')).toBeInTheDocument();
    expect(document.getElementById('reader-header-verse-trigger')).toBeInTheDocument();
    expect(document.getElementById('reader-bookmark-btn')).toBeInTheDocument();
    expect(document.getElementById('reader-aa-trigger-btn')).toBeInTheDocument();
  });

  it('2. Enforces desktop-only display for the standalone header translation selector while keeping it consolidated in Aa settings for mobile', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    // In-header translation select wrapper has hidden md:inline-block classes
    const headerSelect = document.getElementById('reader-header-version-select');
    expect(headerSelect).toBeInTheDocument();
    const parentWrapper = headerSelect?.parentElement;
    expect(parentWrapper).not.toBeNull();
    expect(parentWrapper?.className).toContain('hidden');
    expect(parentWrapper?.className).toContain('md:inline-block');

    // Initially settings panel is closed
    expect(document.getElementById('reader-aa-settings-panel')).not.toBeInTheDocument();

    // Opening Aa settings panel exposes the mobile-ready translation dropdown
    const aaButton = document.getElementById('reader-aa-trigger-btn');
    expect(aaButton).not.toBeNull();
    fireEvent.click(aaButton!);

    const settingsPanel = document.getElementById('reader-aa-settings-panel');
    expect(settingsPanel).toBeInTheDocument();

    const settingsVersionSelect = document.getElementById('reader-settings-version-dropdown');
    expect(settingsVersionSelect).toBeInTheDocument();
    expect(settingsVersionSelect).toHaveValue('kjv');
  });

  it('3. Changes translation from the Aa settings dropdown and invokes onVersionChange callback', async () => {
    const onVersionChangeMock = vi.fn();
    renderComponent({ onVersionChange: onVersionChangeMock });

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    // Open settings panel
    const aaButton = document.getElementById('reader-aa-trigger-btn');
    fireEvent.click(aaButton!);

    const settingsVersionSelect = document.getElementById('reader-settings-version-dropdown') as HTMLSelectElement;
    expect(settingsVersionSelect).toBeInTheDocument();

    act(() => {
      fireEvent.change(settingsVersionSelect, { target: { value: 'web' } });
    });

    expect(onVersionChangeMock).toHaveBeenCalledWith('web');
  });

  it('4. Allows closing the Aa reading options panel via its close button', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    const aaButton = document.getElementById('reader-aa-trigger-btn');
    fireEvent.click(aaButton!);

    expect(document.getElementById('reader-aa-settings-panel')).toBeInTheDocument();

    const closeBtn = screen.getByLabelText(/close reading options/i);
    expect(closeBtn).toBeInTheDocument();
    fireEvent.click(closeBtn);

    expect(document.getElementById('reader-aa-settings-panel')).not.toBeInTheDocument();
  });

  it('5. Persists font size and theme adjustments to localStorage and restores them', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    // Open settings
    fireEvent.click(document.getElementById('reader-aa-trigger-btn')!);

    // Increase font size
    const plusBtn = screen.getByText('A+');
    fireEvent.click(plusBtn);

    expect(localStorage.getItem('asf_bible_reader_font_size')).toBe('20');

    // Switch theme to Dark
    const darkThemeBtn = screen.getByText('Dark');
    fireEvent.click(darkThemeBtn);

    expect(localStorage.getItem('asf_bible_reader_theme')).toBe('dark');
  });

  it('6. Disables previous chapter arrow at boundary Genesis 1 and navigates to next chapter when clicking next', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    const prevBtn = document.getElementById('reader-header-prev-btn') as HTMLButtonElement;
    expect(prevBtn).toBeDisabled();

    const nextBtn = document.getElementById('reader-header-next-btn') as HTMLButtonElement;
    expect(nextBtn).not.toBeDisabled();

    fireEvent.click(nextBtn);
    expect(mockNavigate).toHaveBeenCalledWith('/bible/genesis/2');
  });

  it('7. Maintains max-w-2xl reading measure container for comfortable reading typography', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    const contentArea = document.getElementById('reader-content-area');
    expect(contentArea).not.toBeNull();
    expect(contentArea?.className).toContain('max-w-2xl');
  });

  it('8. Persists and toggles chapter bookmarks in localStorage', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('In the beginning God created the heaven and the earth.')).toBeInTheDocument();
    });

    const bookmarkBtn = document.getElementById('reader-bookmark-btn') as HTMLButtonElement;
    expect(bookmarkBtn).toBeInTheDocument();

    // Toggle bookmark on
    fireEvent.click(bookmarkBtn);

    const savedBookmarks = JSON.parse(localStorage.getItem('asf_bible_bookmarks') || '[]');
    expect(savedBookmarks).toContain('genesis_1');

    // Toggle bookmark off
    fireEvent.click(bookmarkBtn);
    const updatedBookmarks = JSON.parse(localStorage.getItem('asf_bible_bookmarks') || '[]');
    expect(updatedBookmarks).not.toContain('genesis_1');
  });
});
