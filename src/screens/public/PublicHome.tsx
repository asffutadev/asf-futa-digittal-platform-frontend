/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import PublicHeader from '../../components/public/PublicHeader';
import PublicFooter from './sections/PublicFooter';
import SectionRenderer from './sections/SectionRenderer';
import { useWebsiteConfiguration } from '../../hooks/useWebsiteContent';

export default function PublicHome() {
  const { config, sections, copy, isLoading, error, refresh } = useWebsiteConfiguration();

  // Always scroll to top of page on mount and re-render
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  return (
    <div className="min-h-screen bg-[#FDFBF9] font-sans selection:bg-[#5B0617]/20 selection:text-[#5B0617]">
      <PublicHeader />
      
      <main data-main-content="true" className="min-h-[calc(100vh-5rem)] relative">
        {config ? (
          sections.map(section => (
            <SectionRenderer key={section.id} section={section} copy={copy} />
          ))
        ) : isLoading ? (
          <div
            data-testid="website-cms-loading"
            className="min-h-[calc(100vh-10rem)] flex flex-col items-center justify-center px-4 text-center"
          >
            <div className="w-8 h-8 rounded-full border-2 border-[#5B0617] border-t-transparent animate-spin mb-4" />
            <p className="text-sm font-medium text-[#52525B]">Loading website content...</p>
          </div>
        ) : (
          <div
            data-testid="website-cms-error"
            role="alert"
            className="min-h-[calc(100vh-10rem)] flex flex-col items-center justify-center px-4 text-center max-w-md mx-auto gap-4"
          >
            <h1 className="font-serif text-2xl font-bold text-[#18181B]">
              Unable to Load Website Content
            </h1>
            <p className="text-sm text-[#52525B]">
              {error || 'The published website configuration could not be loaded right now.'}
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="px-5 py-2.5 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#480512] transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
