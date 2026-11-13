/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemberRouteLoadingFallback } from '../MemberRouteLoadingFallback';
import { MemberRouteErrorBoundary } from '../MemberRouteErrorBoundary';

describe('MemberRouteLoadingFallback', () => {
  it('renders with role="status" and aria-live="polite"', () => {
    render(<MemberRouteLoadingFallback message="Loading Holy Bible..." />);
    const statusRegion = screen.getByRole('status');
    expect(statusRegion).toBeInTheDocument();
    expect(statusRegion).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Loading Holy Bible...')).toBeInTheDocument();
  });

  it('renders default message when message prop is omitted', () => {
    render(<MemberRouteLoadingFallback />);
    expect(screen.getByText('Loading content...')).toBeInTheDocument();
  });
});

describe('MemberRouteErrorBoundary', () => {
  const ThrowError = ({ shouldThrow, message }: { shouldThrow: boolean; message: string }) => {
    if (shouldThrow) {
      throw new Error(message);
    }
    return <div>Normal Content Loaded</div>;
  };

  it('renders children normally when no error occurs', () => {
    render(
      <MemberRouteErrorBoundary>
        <div>Normal Content Loaded</div>
      </MemberRouteErrorBoundary>
    );
    expect(screen.getByText('Normal Content Loaded')).toBeInTheDocument();
  });

  it('catches chunk load errors and displays chunk error messaging', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <MemberRouteErrorBoundary fallbackTitle="Unable to load Holy Bible">
        <ThrowError shouldThrow={true} message="Failed to fetch dynamically imported module /assets/BibleReaderPage.js" />
      </MemberRouteErrorBoundary>
    );

    const alertRegion = screen.getByRole('alert');
    expect(alertRegion).toBeInTheDocument();
    expect(alertRegion).toHaveAttribute('aria-live', 'assertive');
    expect(screen.getByText('Unable to load Holy Bible')).toBeInTheDocument();
    expect(screen.getByText(/network interruption prevented loading this section/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /retry loading/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /return to home/i })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('resets error state when Retry Loading is clicked', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const RecoverableHost: React.FC = () => {
      const [shouldThrow, setShouldThrow] = React.useState(true);
      return (
        <MemberRouteErrorBoundary onReset={() => setShouldThrow(false)}>
          <ThrowError shouldThrow={shouldThrow} message="Generic error" />
        </MemberRouteErrorBoundary>
      );
    };

    render(<RecoverableHost />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    const retryBtn = screen.getByRole('button', { name: /retry loading/i });
    fireEvent.click(retryBtn);

    expect(screen.getByText('Normal Content Loaded')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    spy.mockRestore();
  });
});
