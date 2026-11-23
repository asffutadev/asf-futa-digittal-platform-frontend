/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft, Eye, Download, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';
import { fsService } from '../services/fs/fs.service';

interface FSMaterialsProps {
  isOfflineSimulated?: boolean;
  onToggleOffline?: () => void;
  isRestrictedSimulated?: boolean;
  onToggleRestricted?: () => void;
}

export const FSMaterials: React.FC<FSMaterialsProps> = ({
  isOfflineSimulated = false,
  isRestrictedSimulated = false,
}) => {
  const navigate = useNavigate();

  // Official FS Manual PDF Stream State (GET /api/fs/manual)
  const [isStreamingManual, setIsStreamingManual] = useState(false);
  const [manualStreamError, setManualStreamError] = useState<string | null>(null);
  const [manualPdfUrl, setManualPdfUrl] = useState<string | null>(null);

  const handleOpenOfficialManual = async () => {
    if (isRestrictedSimulated) {
      navigate('/fs/restricted');
      return;
    }
    if (isOfflineSimulated) {
      navigate('/fs/offline');
      return;
    }

    setIsStreamingManual(true);
    setManualStreamError(null);
    try {
      const blob = await fsService.getManualBlob();
      if (manualPdfUrl) {
        URL.revokeObjectURL(manualPdfUrl);
      }
      const url = URL.createObjectURL(blob);
      setManualPdfUrl(url);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'MANUAL_ACCESS_DENIED') {
        navigate('/fs/restricted');
        return;
      }
      if (err?.status === 404 || err?.code === 'MANUAL_NOT_FOUND') {
        setManualStreamError('The Fellowship School manual PDF has not been uploaded for this session yet.');
      } else {
        setManualStreamError(err?.message || 'Unable to stream the official Fellowship School manual.');
      }
    } finally {
      setIsStreamingManual(false);
    }
  };

  return (
    <div className="flex flex-col px-4 md:px-8 pt-4 pb-12 w-full max-w-5xl mx-auto select-none" id="fs-materials-screen">
      
      {/* Top Bar Navigation & Back */}
      <div className="flex items-center justify-between mb-6">
        <button 
          onClick={() => navigate('/fs')}
          className="flex items-center gap-2 text-[#52525B] hover:text-[#18181B] text-xs font-semibold uppercase tracking-wider transition-colors py-1.5"
          id="materials-back-to-fs-btn"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Overview</span>
        </button>

        {isRestrictedSimulated && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#BA1A1A]/10 text-[#BA1A1A] text-[11px] font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>Restricted Access Mode</span>
          </div>
        )}
      </div>

      {/* Screen Title & Description */}
      <div className="mb-8">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#5B0617] bg-[#5B0617]/10 px-2.5 py-1 rounded-md inline-block mb-2">
          FELLOWSHIP SCHOOL
        </span>
        <h1 className="font-bold text-2xl sm:text-3xl text-[#18181B] font-serif mb-1">
          Official Study Manual
        </h1>
        <p className="text-xs sm:text-sm text-[#52525B] max-w-xl font-sans leading-relaxed">
          Access the official Fellowship School PDF manual streamed from the server for currently active students and assigned teachers.
        </p>
      </div>

      {/* Official Global FS Manual PDF Stream Banner (GET /api/fs/manual) */}
      <div className="mb-8 bg-gradient-to-r from-[#5B0617] to-[#7A1F2B] rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4" id="fs-official-pdf-banner">
        <div className="space-y-1">
          <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest bg-white/15 px-2.5 py-0.5 rounded text-[#FEBE56]">
            OFFICIAL CURRICULUM PDF
          </span>
          <h2 className="text-base sm:text-lg font-serif font-bold">
            Fellowship School Complete Manual (PDF)
          </h2>
          <p className="text-xs text-white/80 max-w-xl leading-relaxed">
            Stream or download the complete official Fellowship School PDF manual directly from the server. Available to currently active FS students and FS teachers.
          </p>
          {manualStreamError && (
            <div role="alert" className="mt-2 flex items-center gap-2 text-xs bg-rose-950/60 border border-rose-400/30 text-rose-100 px-3 py-2 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
              <span>{manualStreamError}</span>
            </div>
          )}
        </div>

        <button
          onClick={handleOpenOfficialManual}
          disabled={isStreamingManual}
          className="px-4 py-2.5 rounded-xl bg-[#FEBE56] hover:bg-[#eab04d] text-[#18181B] font-bold text-xs transition-all shadow-xs flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
          id="fs-open-official-pdf-btn"
        >
          {isStreamingManual ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading PDF...</span>
            </>
          ) : (
            <>
              <Eye className="w-4 h-4" />
              <span>Open Manual PDF</span>
            </>
          )}
        </button>
      </div>

      {/* Access Guidance Card */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-serif font-bold text-[#18181B]">
              Verified Manual Access Policy
            </h3>
            <p className="text-[11px] text-[#52525B]">
              Access to FS materials is verified securely using your enrollment or teaching assignment.
            </p>
          </div>
        </div>
        <p className="text-xs text-[#52525B] leading-relaxed">
          The Fellowship School manual is protected and served dynamically as a PDF document. Only members with an active Fellowship School student enrollment or an active teaching assignment are authorized to stream or download the manual.
        </p>
      </div>

      {/* Embedded PDF Viewer Modal when streamed */}
      {manualPdfUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-manual-pdf-title"
          id="fs-member-pdf-viewer-modal"
        >
          <div className="bg-white rounded-2xl border border-[#E4E4E7] max-w-4xl w-full h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-[#E4E4E7] flex items-center justify-between bg-[#FAF8F5]">
              <span id="member-manual-pdf-title" className="text-sm font-serif font-bold text-[#18181B]">
                Fellowship School Manual (PDF)
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={manualPdfUrl}
                  download="ASF-Foundational-School-Manual.pdf"
                  className="px-3 py-1.5 rounded-lg bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  onClick={() => {
                    URL.revokeObjectURL(manualPdfUrl);
                    setManualPdfUrl(null);
                  }}
                  aria-label="Close PDF viewer"
                  className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] text-xs font-bold text-[#52525B] hover:text-[#18181B] bg-white"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[#18181B]/5">
              <iframe
                src={manualPdfUrl}
                title="Fellowship School Manual PDF"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FSMaterials;
