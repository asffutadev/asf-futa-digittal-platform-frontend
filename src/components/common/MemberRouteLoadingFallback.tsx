/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

interface MemberRouteLoadingFallbackProps {
  message?: string;
  id?: string;
}

export const MemberRouteLoadingFallback: React.FC<MemberRouteLoadingFallbackProps> = ({
  message = 'Loading content...',
  id = 'member-loading-fallback',
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full min-h-[340px] flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-[#E4E4E7]/60 bg-[#FAF8F5]/60 my-4"
      id={id}
    >
      <Loader2 className="w-8 h-8 animate-spin text-[#5B0617] mb-3 shrink-0" aria-hidden="true" />
      <p className="text-xs sm:text-sm font-medium text-[#52525B]">
        {message}
      </p>
      <span className="sr-only">Please wait, loading requested page content</span>
    </div>
  );
};

export default MemberRouteLoadingFallback;
