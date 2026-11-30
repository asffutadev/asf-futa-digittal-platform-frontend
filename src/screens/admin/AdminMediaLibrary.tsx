/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminContextType } from './AdminLayout';
import {
  adminMediaService,
  AdminMediaItem,
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_UPLOAD_BYTES,
} from '../../services/media/media.service';
import {
  Search,
  Upload,
  Image as ImageIcon,
  Trash2,
  X,
  Maximize2,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react';

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function formatUploadDate(iso?: string): string {
  if (!iso) return 'Uploaded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const AdminMediaLibrary: React.FC = () => {
  const outletContext = useOutletContext<AdminContextType | null>();
  const addAuditLog = outletContext?.addAuditLog;

  const [mediaList, setMediaList] = useState<AdminMediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('All Formats');

  // Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<AdminMediaItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Upload Form State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadAltText, setUploadAltText] = useState('');
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const loadMediaAssets = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const assets = await adminMediaService.getMediaAssets();
      setMediaList(assets);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load media assets from the database.');
      setMediaList([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMediaAssets();
  }, [loadMediaAssets]);

  useEffect(() => {
    return () => {
      if (uploadPreviewUrl && uploadPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(uploadPreviewUrl);
      }
    };
  }, [uploadPreviewUrl]);

  const resetUploadForm = () => {
    if (uploadPreviewUrl && uploadPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(uploadPreviewUrl);
    }
    setSelectedFile(null);
    setUploadTitle('');
    setUploadAltText('');
    setUploadPreviewUrl(null);
    setUploadError(null);
  };

  const handleFileChange = (file: File | undefined | null) => {
    setUploadError(null);
    if (!file) return;

    if (!ALLOWED_MEDIA_MIME_TYPES.includes(file.type as any)) {
      setUploadError('Only JPEG, PNG, and WEBP image files are allowed.');
      return;
    }
    if (file.size > MAX_MEDIA_UPLOAD_BYTES) {
      setUploadError('Image exceeds the 5MB maximum upload size.');
      return;
    }

    if (uploadPreviewUrl && uploadPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(uploadPreviewUrl);
    }

    setSelectedFile(file);
    setUploadPreviewUrl(URL.createObjectURL(file));
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleCreateUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select an image file to upload.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    try {
      const uploaded = await adminMediaService.uploadMediaAsset(selectedFile, {
        title: uploadTitle.trim() || selectedFile.name,
        altText: uploadAltText.trim() || uploadTitle.trim() || undefined,
      });
      setMediaList((prev) => [uploaded, ...prev]);
      if (addAuditLog) {
        addAuditLog('Uploaded Media Asset', uploaded.title, uploaded.mimeType || 'image');
      }
      resetUploadForm();
      setIsUploadModalOpen(false);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload image to the media vault.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCopyUrl = async (asset: AdminMediaItem) => {
    try {
      await navigator.clipboard?.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setActionError('Unable to copy asset URL to clipboard.');
    }
  };

  const handleDeleteMedia = async (asset: AdminMediaItem) => {
    setActionError(null);
    if (!window.confirm(`Remove "${asset.title}" from the media library?`)) return;

    setDeletingId(asset.id);
    try {
      await adminMediaService.deleteMediaAsset(asset.id);
      setMediaList((prev) => prev.filter((m) => m.id !== asset.id));
      if (previewMedia?.id === asset.id) {
        setPreviewMedia(null);
      }
      if (addAuditLog) {
        addAuditLog('Deleted Media Asset', asset.title, 'Removed from media library');
      }
    } catch (err: any) {
      setActionError(
        err?.statusCode === 404 || err?.statusCode === 405
          ? 'Media deletion is not enabled on the backend API yet.'
          : err?.message || 'Failed to delete media asset.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const availableFormats = Array.from(
    new Set(
      mediaList
        .map((m) => (m.format || m.mimeType?.split('/').pop() || '').toUpperCase())
        .filter(Boolean)
    )
  );

  const filteredMedia = mediaList.filter((item) => {
    const formatLabel = (item.format || item.mimeType?.split('/').pop() || '').toUpperCase();
    const matchesFormat = selectedFormat === 'All Formats' || formatLabel === selectedFormat;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.altText && item.altText.toLowerCase().includes(q)) ||
      item.url.toLowerCase().includes(q);

    return matchesFormat && matchesSearch;
  });

  return (
    <div className="space-y-6 sm:space-y-8" id="admin-media-library-screen">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B] mb-1">
            <span>Publicity Workspace</span>
            <span>/</span>
            <span className="text-[#5B0617] font-bold">Media Gallery & Visual Assets</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B] tracking-tight">
            Media Library & Visual Assets
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            Upload and manage fellowship images stored in the database media vault.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadMediaAssets()}
            disabled={isLoading}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-stone-100 text-xs font-semibold text-[#18181B] transition-all cursor-pointer disabled:opacity-50"
            title="Refresh media assets"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetUploadForm();
              setIsUploadModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload New Media</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl text-xs font-medium flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button type="button" onClick={() => setActionError(null)} className="text-rose-700 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search uploaded media by title, alt text, or URL..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs sm:text-sm text-[#18181B] focus:bg-white focus:outline-none focus:border-[#5B0617]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          <select
            value={selectedFormat}
            onChange={(e) => setSelectedFormat(e.target.value)}
            aria-label="Filter by image format"
            className="px-3 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
          >
            <option value="All Formats">All Formats</option>
            {availableFormats.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Media Content States */}
      {isLoading ? (
        <div
          id="media-library-loading"
          className="p-12 text-center bg-white rounded-2xl border border-[#E4E4E7] space-y-3"
        >
          <Loader2 className="w-8 h-8 text-[#5B0617] mx-auto animate-spin" />
          <p className="text-xs font-medium text-[#52525B]">Loading media assets from database...</p>
        </div>
      ) : loadError ? (
        <div
          id="media-library-error"
          role="alert"
          className="p-8 text-center bg-rose-50 rounded-2xl border border-rose-200 space-y-3"
        >
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <h3 className="font-serif font-bold text-base text-rose-950">Unable to Load Media Library</h3>
          <p className="text-xs text-rose-800 max-w-md mx-auto">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadMediaAssets()}
            className="px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : filteredMedia.length === 0 ? (
        <div
          id="media-library-empty"
          className="p-12 text-center bg-white rounded-2xl border border-dashed border-[#E4E4E7] space-y-3"
        >
          <ImageIcon className="w-10 h-10 text-[#52525B] mx-auto opacity-50" />
          <h3 className="font-serif font-bold text-base text-[#18181B]">
            {mediaList.length === 0 ? 'No Media Assets Uploaded Yet' : 'No Matching Media Assets'}
          </h3>
          <p className="text-xs text-[#52525B] max-w-md mx-auto">
            {mediaList.length === 0
              ? 'Upload JPEG, PNG, or WEBP images to store them in the fellowship media vault for website placements and announcements.'
              : 'Try adjusting your search query or format filter.'}
          </p>
          {mediaList.length === 0 && (
            <button
              type="button"
              onClick={() => {
                resetUploadForm();
                setIsUploadModalOpen(true);
              }}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload First Image</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredMedia.map((media) => {
            const formatBadge = (media.format || media.mimeType?.split('/').pop() || 'IMG').toUpperCase();
            return (
              <div
                key={media.id}
                className="group bg-white rounded-2xl border border-[#E4E4E7] overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                {/* Thumbnail Container */}
                <div className="relative aspect-4/3 w-full bg-[#FAF8F5] overflow-hidden">
                  <img
                    src={media.url}
                    alt={media.altText || media.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/90 text-[#18181B] border border-[#E4E4E7] shadow-xs">
                      {formatBadge}
                    </span>
                  </div>

                  {/* Quick Overlay Actions */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                    <button
                      type="button"
                      onClick={() => setPreviewMedia(media)}
                      className="p-2 rounded-full bg-white/90 text-[#18181B] hover:bg-white transition-colors cursor-pointer"
                      title="Fullscreen Preview"
                      aria-label={`Preview ${media.title}`}
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(media)}
                      className="p-2 rounded-full bg-white/90 text-[#18181B] hover:bg-white transition-colors cursor-pointer"
                      title="Copy Asset URL"
                      aria-label={`Copy URL for ${media.title}`}
                    >
                      {copiedId === media.id ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteMedia(media)}
                      disabled={deletingId === media.id}
                      className="p-2 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
                      title="Delete Asset"
                      aria-label={`Delete ${media.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Details Content */}
                <div className="p-3.5 flex flex-col flex-1 justify-between gap-2">
                  <div>
                    <h3 className="font-serif font-bold text-xs sm:text-sm text-[#18181B] line-clamp-1">
                      {media.title}
                    </h3>
                    {media.width && media.height ? (
                      <p className="text-[11px] text-[#52525B] mt-0.5">
                        {media.width} × {media.height}px
                      </p>
                    ) : media.altText ? (
                      <p className="text-[11px] text-[#52525B] mt-0.5 line-clamp-1">{media.altText}</p>
                    ) : null}
                  </div>

                  <div className="pt-2 border-t border-[#E4E4E7] flex items-center justify-between text-[10px] text-[#52525B]">
                    <span>{formatUploadDate(media.createdAt)}</span>
                    <span className="font-medium text-[#18181B]">{formatBytes(media.bytes)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload New Media Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 border border-[#E4E4E7] shadow-2xl relative">
            <button
              type="button"
              onClick={() => {
                resetUploadForm();
                setIsUploadModalOpen(false);
              }}
              aria-label="Close upload modal"
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 text-[#52525B] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-[#5B0617] text-white rounded">
                MEDIA VAULT UPLOAD
              </span>
              <h2 className="font-serif font-bold text-xl text-[#18181B] mt-1">
                Upload New Visual Asset
              </h2>
              <p className="text-xs text-[#52525B]">
                Upload JPEG, PNG, or WEBP files (maximum 5MB) to the fellowship media vault.
              </p>
            </div>

            <form onSubmit={handleCreateUpload} className="space-y-4">
              <input
                ref={fileInputRef}
                id="media-file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
                className="sr-only"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileChange(e.dataTransfer.files?.[0]);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className="border-2 border-dashed border-[#E4E4E7] rounded-2xl p-6 text-center hover:border-[#5B0617] hover:bg-[#FAF8F5] transition-all cursor-pointer bg-[#FAF8F5]/50"
              >
                {uploadPreviewUrl ? (
                  <div className="space-y-2">
                    <img
                      src={uploadPreviewUrl}
                      alt="Selected preview"
                      className="max-h-40 mx-auto rounded-xl object-contain"
                    />
                    <p className="text-xs font-semibold text-[#18181B]">
                      {selectedFile?.name} ({formatBytes(selectedFile?.size)})
                    </p>
                    <p className="text-[11px] text-[#5B0617] font-semibold">Click to replace image</p>
                  </div>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-full bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center mx-auto mb-2">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-[#18181B]">Click or drag image here to select</p>
                    <p className="text-[11px] text-[#52525B] mt-0.5">JPEG, PNG, or WEBP up to 5MB</p>
                  </>
                )}
              </div>

              <div>
                <label htmlFor="media-title-input" className="block text-xs font-bold text-[#18181B] mb-1">
                  Asset Title
                </label>
                <input
                  id="media-title-input"
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="e.g., Sunday Fellowship Worship Banner"
                  className="w-full p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#5B0617]"
                />
              </div>

              <div>
                <label htmlFor="media-alt-input" className="block text-xs font-bold text-[#18181B] mb-1">
                  Alt Text / Description
                </label>
                <input
                  id="media-alt-input"
                  type="text"
                  value={uploadAltText}
                  onChange={(e) => setUploadAltText(e.target.value)}
                  placeholder="Accessible description of what the image shows"
                  className="w-full p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:bg-white focus:outline-none focus:border-[#5B0617]"
                />
              </div>

              {uploadError && (
                <div role="alert" className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {uploadError}
                </div>
              )}

              <div className="pt-3 border-t border-[#E4E4E7] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetUploadForm();
                    setIsUploadModalOpen(false);
                  }}
                  disabled={isUploading}
                  className="px-4 py-2 rounded-xl bg-[#FAF8F5] hover:bg-[#E4E4E7] text-xs font-bold text-[#52525B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !selectedFile}
                  className="px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <span>Upload to Vault</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox / Fullscreen Preview Modal */}
      {previewMedia && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden border border-[#E4E4E7] shadow-2xl relative">
            <button
              type="button"
              onClick={() => setPreviewMedia(null)}
              aria-label="Close preview"
              className="absolute top-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black text-white z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="max-h-[60vh] bg-black flex items-center justify-center">
              <img
                src={previewMedia.url}
                alt={previewMedia.altText || previewMedia.title}
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>

            <div className="p-6 space-y-3 bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-serif font-bold text-lg text-[#18181B]">
                    {previewMedia.title}
                  </h3>
                  {previewMedia.altText && (
                    <p className="text-xs text-[#52525B] mt-0.5">{previewMedia.altText}</p>
                  )}
                  <p className="text-[11px] text-[#71717A] mt-1 break-all">{previewMedia.url}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyUrl(previewMedia)}
                  className="px-3 py-1.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-semibold text-[#18181B] flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {copiedId === previewMedia.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
