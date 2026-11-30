/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RotateCcw, Home, WifiOff } from 'lucide-react';

import { isDynamicImportError } from '../../utils/lazyWithRetry';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class MemberRouteErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[MemberRouteErrorBoundary] Caught route loading error:', error, errorInfo);
    }
  }

  private handleRetry = () => {
    const isChunk = isDynamicImportError(this.state.error);
    if (this.props.onReset) {
      this.setState({ hasError: false, error: null });
      this.props.onReset();
      return;
    }
    if (isChunk && typeof window !== 'undefined') {
      try {
        window.location.reload();
        return;
      } catch {
        // Fall through to state reset if reload is unavailable
      }
    }
    this.setState({ hasError: false, error: null });
  };

  private handleGoHome = () => {
    window.location.href = '/home';
  };

  public override render() {
    if (this.state.hasError) {
      const isChunkError = isDynamicImportError(this.state.error);

      return (
        <div
          role="alert"
          aria-live="assertive"
          className="w-full min-h-[360px] flex items-center justify-center p-6 my-4"
          id="member-route-error"
        >
          <div className="max-w-md w-full p-6 sm:p-8 bg-[#FAF8F5] border border-[#E4E4E7] rounded-2xl shadow-xs text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-amber-100/80 text-[#805600] flex items-center justify-center">
              {isChunkError ? (
                <WifiOff className="w-6 h-6 text-[#805600]" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-6 h-6 text-[#5B0617]" aria-hidden="true" />
              )}
            </div>

            <h3 className="text-base font-bold text-[#18181B] mb-2 font-serif">
              {this.props.fallbackTitle || 'Unable to Load Page'}
            </h3>

            <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed mb-6 font-sans">
              {isChunkError
                ? 'A network interruption prevented loading this section. Please check your internet connection and try reloading.'
                : 'An unexpected issue occurred while displaying this section. Please retry or return to the main dashboard.'}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleRetry}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5B0617] text-white text-xs font-semibold hover:bg-[#7A1F2B] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617]"
                id="member-error-retry-btn"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Retry Loading</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border border-[#E4E4E7] bg-white text-[#18181B] text-xs font-semibold hover:bg-[#F4F4F5] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617]"
                id="member-error-home-btn"
              >
                <Home className="w-3.5 h-3.5 text-[#52525B]" aria-hidden="true" />
                <span>Return to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default MemberRouteErrorBoundary;
