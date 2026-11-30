/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { AdminContextType } from './AdminLayout';
import { AdminContentItem } from '../../types/adminTypes';
import { APP_CONFIG } from '../../config/app.config';
import {
  announcementsService,
  isMemberTargetedAnnouncement,
} from '../../services/announcements/announcements.service';
import { MobilePreviewFrame } from '../../components/admin/MobilePreviewFrame';
import { StatusBadge } from '../../components/admin/StatusBadge';
import {
  ArrowLeft,
  FileEdit,
  CheckCircle2,
  BookOpen,
  Quote,
  Share2,
  Bookmark,
  Calendar as CalendarIcon,
  Megaphone,
  Archive,
  Send,
  Eye,
  X,
  Globe,
  Lock,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export const AdminContentPreview: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { contentItems, updateContentStatus } = useOutletContext<AdminContextType>();

  const localMatch = contentItems.find((i) => i.id === id) || (APP_CONFIG.features.useMockServices ? contentItems[0] : undefined);
  const [liveItem, setLiveItem] = useState<AdminContentItem | null>(localMatch || null);
  const [isLoading, setIsLoading] = useState<boolean>(!localMatch && Boolean(id));
  const [actionError, setActionError] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchLiveAnnouncement = useCallback(async () => {
    if (!id || localMatch) return;
    setIsLoading(true);
    try {
      const ann = await announcementsService.getAnnouncementById(id);
      if (ann) {
        setLiveItem({
          id: ann.id,
          type: 'Announcement',
          title: ann.title,
          category: ann.category,
          status: (ann.status as any) || 'Draft',
          author: ann.author || 'Publicity Coordinator',
          authorRole: ann.authorRole || 'Publicity Coordinator',
          date: ann.publishedAt
            ? new Date(ann.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : undefined,
          summary: ann.excerpt,
          introduction: ann.content || ann.message,
          imageUrl: ann.imageUrl,
          isPublic: ann.isPublic,
          targetAudience: ann.targetAudience,
          audience: ann.audience,
          isMemberTargeted: ann.isMemberTargeted,
          createdAt: ann.createdAt || ann.publishedAt,
          updatedAt: ann.updatedAt || ann.publishedAt,
        });
      } else {
        setLiveItem(null);
      }
    } catch {
      setLiveItem(null);
    } finally {
      setIsLoading(false);
    }
  }, [id, localMatch]);

  useEffect(() => {
    if (localMatch) {
      setLiveItem(localMatch);
      setIsLoading(false);
    } else {
      void fetchLiveAnnouncement();
    }
  }, [localMatch, fetchLiveAnnouncement]);

  const item = liveItem;
  const isAnnouncement = item?.type === 'Announcement';

  const handleConfirmPublish = async () => {
    if (!item) return;
    setActionError(null);
    setIsUpdatingStatus(true);
    try {
      if (isAnnouncement && !APP_CONFIG.features.useMockServices) {
        const updated = await announcementsService.publish(item.id);
        setLiveItem((prev) => (prev ? { ...prev, status: (updated.status as any) || 'Published', isPublished: true } : prev));
      }
      updateContentStatus(item.id, 'Published');
      setIsPublishModalOpen(false);
      setToastMessage('Published successfully.');
      setTimeout(() => setToastMessage(null), 3500);
    } catch (err: any) {
      setIsPublishModalOpen(false);
      setActionError(err?.message || 'Unable to publish item.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleArchive = async () => {
    if (!item) return;
    setActionError(null);
    setIsUpdatingStatus(true);
    try {
      if (isAnnouncement && !APP_CONFIG.features.useMockServices) {
        const updated = await announcementsService.archive(item.id);
        setLiveItem((prev) => (prev ? { ...prev, status: (updated.status as any) || 'Archived', isPublished: false } : prev));
      }
      updateContentStatus(item.id, 'Archived');
      setToastMessage('Moved to archive.');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (err: any) {
      setActionError(err?.message || 'Unable to archive item.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center bg-white rounded-2xl border border-[#E4E4E7] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#5B0617] mx-auto" />
        <p className="text-xs font-medium text-[#52525B]">Loading member experience preview...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-2xl mx-auto p-10 text-center bg-white rounded-2xl border border-[#E4E4E7] space-y-4">
        <Megaphone className="w-10 h-10 text-[#52525B] mx-auto opacity-60" />
        <h2 className="font-serif font-bold text-lg text-[#18181B]">Content Item Not Found</h2>
        <p className="text-xs text-[#52525B]">
          This item could not be found in the database. Return to the library to select another item.
        </p>
        <button
          type="button"
          onClick={() => navigate('/admin/content')}
          className="px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] cursor-pointer"
        >
          Back to Announcements
        </button>
      </div>
    );
  }

  const memberTargeted = isAnnouncement && isMemberTargetedAnnouncement(item);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24 relative select-none" id="admin-content-preview-screen">
      {/* Preview Mode Banner */}
      <div className="bg-amber-100/80 border border-amber-300 text-amber-900 rounded-xl px-4 py-2 flex items-center justify-center gap-2 text-xs font-semibold shadow-xs">
        <Eye className="w-4 h-4 text-amber-800" />
        <span>Preview Mode: This is how members will see the {isAnnouncement ? 'announcement' : 'study outline'}.</span>
      </div>

      {actionError && (
        <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Top Header & Admin Actions */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/content')}
            className="p-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] hover:bg-[#F3EFEA] text-[#18181B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#5B0617]">
                MEMBER EXPERIENCE PREVIEW
              </span>
              <StatusBadge status={item.status} size="sm" />
            </div>
            <h1 className="text-base sm:text-lg font-serif font-bold text-[#18181B] truncate max-w-md">
              {item.title}
            </h1>
          </div>
        </div>

        {/* Quick Admin Action Toolbar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/admin/content/edit/${item.id}`)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-semibold text-[#18181B] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileEdit className="w-4 h-4 text-[#5B0617]" />
            <span>Edit</span>
          </button>

          {item.status !== 'Published' && (
            <button
              type="button"
              onClick={() => setIsPublishModalOpen(true)}
              disabled={isUpdatingStatus}
              className="px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Publish</span>
            </button>
          )}
        </div>
      </div>

      {/* Member Mirror Frame Wrapper */}
      <MobilePreviewFrame title={item.title} category={item.type}>
        {isAnnouncement ? (
          <div className="space-y-5 text-[#18181B]">
            {item.imageUrl && (
              <div className="w-full h-48 rounded-xl overflow-hidden relative bg-stone-100 border border-[#E4E4E7]">
                <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#5B0617]/10 text-[#5B0617] px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1">
                <Megaphone className="w-3 h-3" />
                <span>{item.category || 'Announcement'}</span>
              </span>
              {memberTargeted ? (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-stone-100 text-[#52525B] border border-[#E4E4E7] text-[10px] font-semibold">
                  <Lock className="w-3 h-3" />
                  <span>Members Only</span>
                </span>
              ) : item.isPublic ? (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#5B0617]/10 text-[#5B0617] text-[10px] font-semibold">
                  <Globe className="w-3 h-3" />
                  <span>Public Website</span>
                </span>
              ) : null}
            </div>

            <div className="space-y-2 border-b border-[#E4E4E7] pb-3">
              <h1 className="font-serif font-bold text-xl text-[#18181B] leading-tight">
                {item.title}
              </h1>

              {item.date && (
                <div className="flex items-center gap-1.5 text-xs text-[#52525B]">
                  <CalendarIcon className="w-3.5 h-3.5 text-[#5B0617]" />
                  <span>{item.date}</span>
                </div>
              )}
            </div>

            <div className="font-serif text-sm leading-relaxed text-[#18181B] space-y-3 whitespace-pre-line">
              <p>{item.introduction || item.summary || 'No announcement message body provided.'}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6 text-[#18181B]">
            <div className="space-y-2 border-b border-[#E4E4E7] pb-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B0617] bg-[#5B0617]/10 px-2 py-0.5 rounded">
                  ASF BIBLE STUDY • LESSON {item.lessonNumber || 1}
                </span>
                {item.date && <span className="text-xs text-[#52525B] font-medium">{item.date}</span>}
              </div>

              <h1 className="font-serif font-bold text-xl sm:text-2xl text-[#5B0617] leading-tight">
                {item.title}
              </h1>

              {item.subTheme && (
                <p className="text-xs sm:text-sm font-semibold text-[#805600]">{item.subTheme}</p>
              )}

              {item.annualTheme && (
                <div className="text-[11px] text-[#52525B] pt-1">
                  Theme: <span className="font-medium text-[#18181B]">{item.annualTheme}</span>
                </div>
              )}
            </div>

            {item.keyScripture && (
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#52525B] block">
                    KEY SCRIPTURE READING
                  </span>
                  <span className="font-serif font-bold text-sm text-[#5B0617]">
                    {item.keyScripture}
                  </span>
                </div>
                <BookOpen className="w-5 h-5 text-[#5B0617]/60" />
              </div>
            )}

            {item.aims && item.aims.length > 0 && (
              <div className="space-y-2 bg-amber-50/50 p-4 rounded-xl border border-amber-200/60">
                <h3 className="font-serif font-bold text-xs uppercase tracking-wider text-amber-900">
                  STUDY AIMS & OUTCOMES
                </h3>
                <ul className="space-y-1.5 text-xs text-[#18181B] pl-4 list-disc">
                  {item.aims.map((aim, idx) => (
                    <li key={idx} className="leading-relaxed">{aim}</li>
                  ))}
                </ul>
              </div>
            )}

            {item.introduction && (
              <div className="space-y-2">
                <h3 className="font-serif font-bold text-sm text-[#5B0617] uppercase tracking-wider">
                  INTRODUCTION
                </h3>
                <p className="font-serif text-sm leading-relaxed text-[#18181B] whitespace-pre-line">
                  {item.introduction}
                </p>
              </div>
            )}

            {item.memoryVerse && item.memoryVerse.text && (
              <div className="p-4 rounded-2xl bg-[#5B0617] text-white space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-amber-300">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest">
                    MEMORY VERSE • {item.memoryVerse.reference}
                  </span>
                  <Quote className="w-4 h-4 opacity-80" />
                </div>
                <p className="font-serif italic text-sm leading-relaxed text-white">
                  "{item.memoryVerse.text}"
                </p>
              </div>
            )}

            {item.discussionQuestions && item.discussionQuestions.length > 0 && (
              <div className="space-y-3 pt-2">
                <h3 className="font-serif font-bold text-sm text-[#5B0617] uppercase tracking-wider">
                  STUDY GUIDE & QUESTIONS
                </h3>
                <div className="space-y-2">
                  {item.discussionQuestions.map((q, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs space-y-1">
                      <span className="font-bold text-[#5B0617]">Question {idx + 1}:</span>
                      <p className="text-[#18181B] font-medium leading-relaxed">{q}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-between text-xs text-[#52525B]">
              <button type="button" className="flex items-center gap-1 hover:text-[#5B0617]">
                <Bookmark className="w-4 h-4" />
                <span>Bookmark Study</span>
              </button>
              <button type="button" className="flex items-center gap-1 hover:text-[#5B0617]">
                <Share2 className="w-4 h-4" />
                <span>Share Outline</span>
              </button>
            </div>
          </div>
        )}
      </MobilePreviewFrame>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E4E4E7] p-4 flex items-center justify-between max-w-4xl mx-auto shadow-lg z-30 rounded-t-2xl">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/admin/content/edit/${item.id}`)}
            className="px-4 py-2.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#18181B] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileEdit className="w-4 h-4" />
            <span>Edit</span>
          </button>

          {item.status !== 'Archived' && (
            <button
              type="button"
              onClick={() => void handleArchive()}
              disabled={isUpdatingStatus}
              className="px-4 py-2.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#52525B] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Archive className="w-4 h-4" />
              <span>Archive</span>
            </button>
          )}
        </div>

        {item.status !== 'Published' && (
          <button
            type="button"
            onClick={() => setIsPublishModalOpen(true)}
            disabled={isUpdatingStatus}
            className="px-5 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>Publish Now</span>
          </button>
        )}
      </div>

      {/* PUBLISH CONFIRMATION MODAL */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl border border-[#E4E4E7] shadow-xl overflow-hidden">
            <div className="p-4 border-b border-[#E4E4E7] flex items-center justify-between bg-[#FAF8F5]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#FFDADA] text-[#5B0617] flex items-center justify-center font-bold">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#18181B]">
                    {isAnnouncement ? 'Publish Announcement' : 'Publish Outline'}
                  </h3>
                  <p className="text-[11px] text-[#52525B]">Make visible to fellowship members</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="p-1 rounded-lg text-[#52525B] hover:bg-stone-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-[#52525B]">
                Publish "<strong className="text-[#18181B]">{item.title}</strong>" so it becomes visible to fellowship members?
              </p>
            </div>

            <div className="p-4 border-t border-[#E4E4E7] bg-[#FAF8F5] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#52525B] hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPublish()}
                disabled={isUpdatingStatus}
                className="px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isUpdatingStatus ? 'Publishing...' : 'Publish Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#18181B] text-white px-4 py-2.5 rounded-xl shadow-lg border border-white/10 flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
