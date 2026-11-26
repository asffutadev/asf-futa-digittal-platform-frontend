/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import PublicHome from '../PublicHome';

const mockRefresh = vi.fn().mockResolvedValue(undefined);
let mockHookState: {
  config: null;
  sections: never[];
  copy: Record<string, unknown>;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

vi.mock('../../../hooks/useWebsiteContent', () => ({
  useWebsiteConfiguration: () => mockHookState,
}));

describe('PublicHome scroll-to-top lifecycle', () => {
  let scrollToSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    scrollToSpy = vi.fn();
    vi.stubGlobal('scrollTo', scrollToSpy);
    mockHookState = {
      config: null,
      sections: [],
      copy: {},
      isLoading: false,
      error: 'Test error',
      refresh: mockRefresh,
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('calls window.scrollTo only once on initial mount and not on subsequent re-renders', () => {
    const { rerender, getByRole } = render(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });

    mockHookState = {
      ...mockHookState,
      isLoading: true,
      error: null,
    };
    rerender(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    expect(scrollToSpy).toHaveBeenCalledTimes(1);

    mockHookState = {
      ...mockHookState,
      isLoading: false,
      error: 'Network error',
    };
    rerender(
      <MemoryRouter>
        <PublicHome />
      </MemoryRouter>
    );

    expect(getByRole('button', { name: 'Try Again' })).toBeInTheDocument();
    fireEvent.click(getByRole('button', { name: 'Try Again' }));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(scrollToSpy).toHaveBeenCalledTimes(1);
  });
});
