/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  BookMarked, 
  FileText, 
  CheckCircle2, 
  Eye, 
  X, 
  Upload, 
  AlertCircle, 
  Loader2, 
  Download 
} from 'lucide-react';
import { fsService, MAX_FS_MANUAL_SIZE_BYTES } from '../../services/fs/fs.service';
import { FSManualUploadResult, FSManualInfo } from '../../types';

export const AdminFSMaterials: React.FC = () => {
  // Global FS Manual PDF Upload & Preview State (Backend: POST /api/fs/manual & GET /api/fs/manual)
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [isUploadingManual, setIsUploadingManual] = useState(false);
  const [lastUploadedManual, setLastUploadedManual] = useState<FSManualUploadResult | null>(null);
  const [manualInfo, setManualInfo] = useState<FSManualInfo | null>(null);
  const [isLoadingManualInfo, setIsLoadingManualInfo] = useState(true);
  const [manualInfoError, setManualInfoError] = useState<string | null>(null);
  const [isPreviewingManual, setIsPreviewingManual] = useState(false);
  const [manualPreviewUrl, setManualPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadManualInfo = useCallback(async () => {
    setIsLoadingManualInfo(true);
    setManualInfoError(null);
    try {
      const info = await fsService.getManualInfo();
      setManualInfo(info);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED' || err?.code === 'MANUAL_ACCESS_DENIED') {
        setManualInfoError('Access denied: You lack permission to view Fellowship School manual information.');
      } else {
        setManualInfoError(err?.message || 'Unable to retrieve manual info from server.');
      }
    } finally {
      setIsLoadingManualInfo(false);
    }
  }, []);

  useEffect(() => {
    loadManualInfo();
  }, [loadManualInfo]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;

    const isPdfMime = file.type === 'application/pdf';
    const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      showToast('Invalid file format. Please select a PDF document (.pdf).', 'error');
      setSelectedPdfFile(null);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FS_MANUAL_SIZE_BYTES) {
      showToast('File size exceeds the 20 MB maximum limit for the Fellowship School manual.', 'error');
      setSelectedPdfFile(null);
      e.target.value = '';
      return;
    }

    setSelectedPdfFile(file);
  };

  const handleUploadGlobalManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPdfFile) {
      showToast('Please select a PDF manual file to upload.', 'error');
      return;
    }

    if (selectedPdfFile.size > MAX_FS_MANUAL_SIZE_BYTES) {
      showToast('File size exceeds the 20 MB maximum limit for the Fellowship School manual.', 'error');
      return;
    }

    setIsUploadingManual(true);
    try {
      const result = await fsService.uploadManual(selectedPdfFile);
      setLastUploadedManual(result);
      setSelectedPdfFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      showToast(`Uploaded FS Manual "${result.fileName}" successfully.`);
      // Refresh manual info from server
      await loadManualInfo();
    } catch (err: any) {
      const code = err?.code || err?.details?.error?.code;
      if (err?.status === 403 || code === 'OFFICE_REQUIRED') {
        showToast('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may upload or replace the Fellowship School manual.', 'error');
      } else if (code === 'INVALID_FILE_TYPE') {
        showToast('Invalid file format (INVALID_FILE_TYPE). Only PDF files are accepted.', 'error');
      } else {
        showToast(err?.message || 'Failed to upload FS Manual PDF.', 'error');
      }
    } finally {
      setIsUploadingManual(false);
    }
  };

  const handlePreviewGlobalManual = async () => {
    setIsPreviewingManual(true);
    try {
      const blob = await fsService.getManualBlob();
      if (manualPreviewUrl) {
        URL.revokeObjectURL(manualPreviewUrl);
      }
      const objectUrl = URL.createObjectURL(blob);
      setManualPreviewUrl(objectUrl);
    } catch (err: any) {
      if (err?.status === 404 || err?.code === 'MANUAL_NOT_FOUND') {
        showToast('No FS Manual has been uploaded to the server yet (404 MANUAL_NOT_FOUND).', 'error');
      } else if (err?.status === 403 || err?.code === 'MANUAL_ACCESS_DENIED') {
        showToast('Access denied (403 MANUAL_ACCESS_DENIED): Only active FS students and FS teachers may stream the manual.', 'error');
      } else {
        showToast(err?.message || 'Unable to stream FS Manual PDF.', 'error');
      }
    } finally {
      setIsPreviewingManual(false);
    }
  };

  const handleCloseManualPreview = () => {
    if (manualPreviewUrl) {
      URL.revokeObjectURL(manualPreviewUrl);
      setManualPreviewUrl(null);
    }
  };

  return (
    <div className="space-y-6 select-none relative" id="fs-materials-screen">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role={toastMessage.type === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold animate-in fade-in slide-in-from-bottom-4 ${
            toastMessage.type === 'error'
              ? 'bg-rose-950 text-white border-rose-800'
              : 'bg-[#18181B] text-white border-white/10'
          }`}
        >
          {toastMessage.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-[#5B0617] text-white rounded">
              FELLOWSHIP SCHOOL
            </span>
            <span className="text-xs text-[#52525B] font-medium">• Official Study Manual</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B] tracking-tight">
            Global FS Manual Management
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            Upload or replace the authoritative Fellowship School PDF manual and stream the active document from the server.
          </p>
        </div>
      </div>

      {/* Global FS Manual PDF Upload & Stream Section */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs space-y-4" id="fs-global-manual-upload-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-[#5B0617]/10 text-[#5B0617] rounded">
                GLOBAL FS MANUAL (PDF)
              </span>
              {lastUploadedManual && (
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Uploaded: {lastUploadedManual.fileName}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-[#18181B]">
              Official Fellowship School Manual PDF
            </h2>
            <p className="text-xs text-[#52525B]">
              Upload or replace the single global PDF manual streamed to active Fellowship School students and teachers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handlePreviewGlobalManual}
              disabled={isPreviewingManual}
              className="px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-xs font-bold text-[#18181B] transition-all flex items-center gap-1.5 disabled:opacity-50"
              id="fs-preview-global-manual-btn"
            >
              {isPreviewingManual ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B0617]" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-[#5B0617]" />
              )}
              <span>Preview Active PDF</span>
            </button>
          </div>
        </div>

        {/* Active Manual Server Status (GET /api/fs/manual/info) */}
        {isLoadingManualInfo ? (
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex items-center gap-2 text-xs text-[#52525B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#5B0617]" />
            <span>Checking active manual metadata from server (GET /api/fs/manual/info)...</span>
          </div>
        ) : manualInfoError ? (
          <div role="alert" className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{manualInfoError}</span>
          </div>
        ) : manualInfo ? (
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-[#18181B]">{manualInfo.fileName}</p>
                <p className="text-[11px] text-[#52525B]">
                  {(manualInfo.fileSize / (1024 * 1024)).toFixed(1)} MB • Uploaded {new Date(manualInfo.createdAt).toLocaleDateString()}
                  {manualInfo.uploadedBy ? ` by ${manualInfo.uploadedBy}` : ''}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              Active on Server
            </span>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]">
            <p className="font-bold text-[#18181B]">No Manual Uploaded</p>
            <p className="text-[11px] text-[#52525B] mt-0.5">
              No official Fellowship School PDF manual has been uploaded to the server yet (MANUAL_NOT_FOUND). Please upload the initial study manual below.
            </p>
          </div>
        )}

        <form onSubmit={handleUploadGlobalManual} className="pt-2 border-t border-[#E4E4E7] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleFileChange}
              aria-label="Select Fellowship School Manual PDF file"
              className="w-full text-xs text-[#52525B] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#FAF8F5] file:text-[#18181B] hover:file:bg-[#E4E4E7]/50 cursor-pointer border border-[#E4E4E7] rounded-xl p-1.5"
              id="fs-global-manual-file-input"
            />
          </div>
          <button
            type="submit"
            disabled={!selectedPdfFile || isUploadingManual}
            className="px-5 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
            id="fs-upload-global-manual-btn"
          >
            {isUploadingManual ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading PDF...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                <span>Upload Manual PDF</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Global PDF Stream Preview Modal */}
      {manualPreviewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fs-manual-preview-title"
          id="fs-global-manual-preview-modal"
        >
          <div className="bg-white rounded-2xl border border-[#E4E4E7] max-w-4xl w-full h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E4E4E7] flex items-center justify-between bg-[#FAF8F5]">
              <div className="flex items-center gap-2">
                <BookMarked className="w-4 h-4 text-[#5B0617]" />
                <h2 id="fs-manual-preview-title" className="text-sm sm:text-base font-serif font-bold text-[#18181B]">
                  Fellowship School Official Manual (PDF Stream)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={manualPreviewUrl}
                  download={lastUploadedManual?.fileName || 'ASF-Foundational-School-Manual.pdf'}
                  className="px-3 py-1.5 rounded-lg bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </a>
                <button
                  onClick={handleCloseManualPreview}
                  aria-label="Close PDF preview"
                  className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[#18181B]/5">
              <iframe
                src={manualPreviewUrl}
                title="Fellowship School Manual PDF Preview"
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
