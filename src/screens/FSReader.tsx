/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, ShieldCheck, FileText } from 'lucide-react';

export const FSReader: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5] text-[#18181B] select-none" id="fs-reader-screen">
      
      {/* Sticky Top Reader Header */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E4E4E7] px-4 md:px-8 h-16 flex items-center justify-between max-w-5xl mx-auto w-full">
        <button
          onClick={() => navigate('/fs/materials')}
          className="flex items-center gap-2 text-[#18181B] hover:text-[#5B0617] transition-colors py-2 pr-3 rounded-lg -ml-2"
          id="reader-back-btn"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-semibold text-sm hidden sm:inline">Back to Materials</span>
        </button>

        <div className="flex items-center gap-2 truncate max-w-[200px] sm:max-w-xs md:max-w-md">
          <BookOpen className="w-4 h-4 text-[#5B0617] shrink-0" />
          <span className="font-serif font-bold text-sm text-[#18181B] truncate">
            Fellowship School Manual
          </span>
        </div>

        <div className="w-10" />
      </header>

      {/* Main Content Container */}
      <main className="flex-1 px-4 md:px-8 pt-8 pb-24 max-w-2xl mx-auto w-full">
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5B0617]/10 text-[#5B0617] text-[10px] font-bold uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Protected Fellowship School Stream</span>
          </div>

          <h1 className="font-serif font-bold text-2xl sm:text-3xl text-[#18181B] leading-tight">
            Official Fellowship School Manual Access
          </h1>

          <div className="space-y-4 font-sans text-[#52525B] text-base leading-relaxed">
            <p>
              Fellowship School uses a single official PDF manual streamed directly from the server (<code>GET /api/fs/manual</code>) to currently active Fellowship School students and assigned teachers.
            </p>
            <p>
              Individual static study chapters are no longer stored locally in the browser. Please open the official PDF stream from the Fellowship School Materials screen to view or download the manual.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={() => navigate('/fs/materials')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-colors shadow-xs"
              id="reader-open-manual-stream-btn"
            >
              <FileText className="w-4 h-4" />
              <span>Go to Official Manual PDF Stream</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FSReader;
