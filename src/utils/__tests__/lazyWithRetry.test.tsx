/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { lazyWithRetry, isDynamicImportError } from '../lazyWithRetry';
import { AdminRouteErrorBoundary } from '../../components/admin/AdminRouteErrorBoundary';

describe('lazyWithRetry and route error recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('identifies dynamic module fetch errors accurately', () => {
    expect(
      isDynamicImportError(
        new TypeError('Failed to fetch dynamically imported module: https://example.com/src/screens/admin/AdminMembers.tsx')
      )
    ).toBe(true);
    expect(isDynamicImportError(new Error('Loading chunk 42 failed'))).toBe(true);
    expect(isDynamicImportError(new Error('Null pointer in render'))).toBe(false);
  });

  it('recovers automatically when a transient dynamic import failure succeeds on retry', async () => {
    let attempts = 0;
    const LazyComponent = lazyWithRetry(
      async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new TypeError(
            'Failed to fetch dynamically imported module: https://example.com/src/screens/admin/AdminMembers.tsx'
          );
        }
        return {
          default: () => <div data-testid="recovered-members-view">Members Loaded</div>,
        };
      },
      { retryDelayMs: 0 }
    );

    render(
      <AdminRouteErrorBoundary>
        <Suspense fallback={<div>Loading...</div>}>
          <LazyComponent />
        </Suspense>
      </AdminRouteErrorBoundary>
    );

    expect(await screen.findByTestId('recovered-members-view')).toBeInTheDocument();
    expect(attempts).toBe(2);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('triggers at most one guarded reload when dynamic import keeps failing, then falls back to ErrorBoundary', async () => {
    const reloadSpy = vi.fn();
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // First session: reload should be triggered once
    const FailingLazyFirst = lazyWithRetry(
      async () => {
        throw new TypeError('Failed to fetch dynamically imported module: /src/screens/admin/AdminMembers.tsx');
      },
      { retryDelayMs: 0, onReload: reloadSpy }
    );

    render(
      <AdminRouteErrorBoundary>
        <Suspense fallback={<div>Loading...</div>}>
          <FailingLazyFirst />
        </Suspense>
      </AdminRouteErrorBoundary>
    );

    await waitFor(() => {
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    });

    // Subsequent failure within cooldown window must NOT loop reload and must render ErrorBoundary
    const FailingLazySecond = lazyWithRetry(
      async () => {
        throw new TypeError('Failed to fetch dynamically imported module: /src/screens/admin/AdminMembers.tsx');
      },
      { retryDelayMs: 0, onReload: reloadSpy }
    );

    render(
      <AdminRouteErrorBoundary fallbackTitle="Unable to Load Members">
        <Suspense fallback={<div>Loading...</div>}>
          <FailingLazySecond />
        </Suspense>
      </AdminRouteErrorBoundary>
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Unable to Load Members')).toBeInTheDocument();
    expect(reloadSpy).toHaveBeenCalledTimes(1);

    consoleErrorSpy.mockRestore();
  });

  it('reloads the page when clicking Retry Loading on a chunk error without custom onReset', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const originalLocation = window.location;
    const reloadMock = vi.fn();

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload: reloadMock },
    });

    const ThrowChunkError: React.FC = () => {
      throw new TypeError('Failed to fetch dynamically imported module: /src/screens/admin/AdminMembers.tsx');
    };

    render(
      <AdminRouteErrorBoundary>
        <ThrowChunkError />
      </AdminRouteErrorBoundary>
    );

    fireEvent.click(screen.getByRole('button', { name: /retry loading/i }));
    expect(reloadMock).toHaveBeenCalledTimes(1);

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
    consoleErrorSpy.mockRestore();
  });
});
