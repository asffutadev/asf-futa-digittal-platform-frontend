/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FSLoadingFallback } from '../FSLoadingFallback';
import { FSRouteErrorBoundary } from '../FSRouteErrorBoundary';

// Mock component simulating chunk failure
const FailingFSComponent: React.FC<{ shouldFail?: boolean }> = ({ shouldFail = true }) => {
  if (shouldFail) {
    const error = new Error('Failed to fetch dynamically imported module: /src/screens/FSMaterials.tsx');
    error.name = 'ChunkLoadError';
    throw error;
  }
  return <div data-testid="fs-resolved-content">Foundational School Course Content</div>;
};

describe('Student Foundational School route loading and fallback verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('FSLoadingFallback accessibility and layout', () => {
    it('renders accessible status region with role="status" and custom message', () => {
      render(<FSLoadingFallback message="Loading course materials..." />);

      const statusEl = screen.getByRole('status');
      expect(statusEl).toBeInTheDocument();
      expect(statusEl).toHaveAttribute('aria-live', 'polite');
      expect(screen.getByText('Loading course materials...')).toBeInTheDocument();
      expect(screen.getByText('Please wait, loading Foundational School content')).toHaveClass('sr-only');
    });

    it('renders default message when none is provided', () => {
      render(<FSLoadingFallback />);

      expect(screen.getByText('Loading Foundational School...')).toBeInTheDocument();
    });
  });

  describe('FSRouteErrorBoundary containment and student recovery paths', () => {
    it('renders child components seamlessly when no error occurs', () => {
      render(
        <FSRouteErrorBoundary>
          <div data-testid="student-materials">Syllabus Overview</div>
        </FSRouteErrorBoundary>
      );

      expect(screen.getByTestId('student-materials')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('catches chunk load failure and presents accessible alert with offline recovery path', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(
        <FSRouteErrorBoundary fallbackTitle="Unable to Load Materials">
          <FailingFSComponent shouldFail={true} />
        </FSRouteErrorBoundary>
      );

      const alertEl = screen.getByRole('alert');
      expect(alertEl).toBeInTheDocument();
      expect(alertEl).toHaveAttribute('aria-live', 'assertive');
      expect(screen.getByText('Unable to Load Materials')).toBeInTheDocument();
      expect(
        screen.getByText(/A network interruption prevented loading this Foundational School module/i)
      ).toBeInTheDocument();

      // Ensure no administrative wording leaked into student error boundary
      expect(screen.queryByText(/administrative/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/executive/i)).not.toBeInTheDocument();

      // Action buttons
      const retryBtn = screen.getByRole('button', { name: /retry loading/i });
      expect(retryBtn).toBeInTheDocument();
      expect(retryBtn.className).toContain('min-h-[44px]');

      const homeBtn = screen.getByRole('button', { name: /fs home/i });
      expect(homeBtn).toBeInTheDocument();
      expect(homeBtn.className).toContain('min-h-[44px]');

      const offlineBtn = screen.getByRole('button', { name: /offline page/i });
      expect(offlineBtn).toBeInTheDocument();
      expect(offlineBtn.className).toContain('min-h-[44px]');

      consoleErrorSpy.mockRestore();
    });

    it('recovers and resets error state on retry invocation', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const RecoverableHost: React.FC = () => {
        const [fail, setFail] = React.useState(true);
        return (
          <FSRouteErrorBoundary onReset={() => setFail(false)}>
            <FailingFSComponent shouldFail={fail} />
          </FSRouteErrorBoundary>
        );
      };

      render(<RecoverableHost />);

      expect(screen.getByRole('alert')).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: /retry loading/i });
      fireEvent.click(retryBtn);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByTestId('fs-resolved-content')).toBeInTheDocument();

      consoleErrorSpy.mockRestore();
    });
  });
});
