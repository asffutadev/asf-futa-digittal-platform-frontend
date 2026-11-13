/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

interface AdminLoadingFallbackProps {
  message?: string;
  fullPage?: boolean;
}

export const AdminLoadingFallback: React.FC<AdminLoadingFallbackProps> = ({
  message = 'Loading administrative workspace...',
  fullPage = false
}) => {
  if (fullPage) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-[#FDFBF9] flex flex-col items-center justify-center p-6 text-center"
        id="admin-fullpage-loading"
      >
        <div className="flex flex-col items-center max-w-sm">
          <Loader2 className="w-9 h-9 animate-spin text-[#5B0617] mb-4 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#18181B] mb-1">
            Anglican Students' Fellowship
          </h2>
          <p className="text-xs text-[#52525B] font-medium leading-relaxed">
            {message}
          </p>
          <span className="sr-only">Please wait, loading administrative portal</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full min-h-[340px] flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-[#E4E4E7]/60 bg-[#FAF8F5]/50"
      id="admin-module-loading"
    >
      <Loader2 className="w-8 h-8 animate-spin text-[#5B0617] mb-3 shrink-0" aria-hidden="true" />
      <p className="text-xs sm:text-sm font-medium text-[#52525B]">
        {message}
      </p>
      <span className="sr-only">Please wait, loading module content</span>
    </div>
  );
};

export default AdminLoadingFallback;
