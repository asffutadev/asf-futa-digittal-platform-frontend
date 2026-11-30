/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useOutletContext, useNavigate, useSearchParams } from 'react-router-dom';
import { AdminContextType } from './AdminLayout';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { DataTable, TableColumn } from '../../components/common/table';
import { ContentStatus, ContentType, AdminContentItem } from '../../types/adminTypes';
import { APP_CONFIG } from '../../config/app.config';
import {
  announcementsService,
  isMemberTargetedAnnouncement,
} from '../../services/announcements/announcements.service';
import { Announcement } from '../../types';
import {
  Search,
  Filter,
  Plus,
  Eye,
  FileEdit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Archive,
  Upload,
  X,
  FileText,
  Send,
  RefreshCw,
  ShieldAlert,
  Globe,
  Lock,
  Megaphone,
  Loader2,
} from 'lucide-react';

function mapAnnouncementToAdminItem(a: Announcement): AdminContentItem {
  const formattedDate = a.publishedAt || a.createdAt
    ? new Date(a.publishedAt || a.createdAt || '').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : undefined;

  return {
    id: a.id,
    title: a.title,
    type: 'Announcement',
    category: a.category || 'General',
    status: (a.status as ContentStatus) || 'Published',
    author: a.author || 'Publicity Coordinator',
    authorRole: a.authorRole || 'Publicity Coordinator',
    date: formattedDate,
    summary: a.excerpt || '',
    introduction: a.content || a.message || '',
    isPublic: a.isPublic,
    targetAudience: a.targetAudience,
    audience: a.audience,
    isMemberTargeted: a.isMemberTargeted,
    imageUrl: a.imageUrl,
    priority: a.priority,
    isUrgent: a.isUrgent,
    createdAt: a.createdAt || a.publishedAt || new Date().toISOString(),
    updatedAt: a.updatedAt || a.publishedAt || new Date().toISOString(),
  };
}

export const AdminContentLibrary: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { contentItems, deleteContent, updateContentStatus, addContent, activeRole } =
    useOutletContext<AdminContextType>();

  const isAnnouncementsMode =
    activeRole === 'Publicity Coordinator' || !APP_CONFIG.features.useMockServices;

  const [liveAnnouncements, setLiveAnnouncements] = useState<AdminContentItem[]>([]);
  const [isLoadingAnnouncements, setIsLoadingAnnouncements] = useState(isAnnouncementsMode);
  const [announcementsError, setAnnouncementsError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ContentStatus | 'All'>('All');
  const [selectedType, setSelectedType] = useState<ContentType | 'All'>('All');
  const [selectedAnnouncementCategory, setSelectedAnnouncementCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state (legacy Bible Study Coordinator mock flow)
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [pdfStep, setPdfStep] = useState<'upload' | 'extracting' | 'review'>('upload');
  const [extractionProgress, setExtractionProgress] = useState(0);

  // Extracted study form state (used only in non-Publicity Bible Study Coordinator mock mode)
  const [extractedTitle, setExtractedTitle] = useState('Lesson 46: Parables of the Kingdom');
  const [extractedScripture, setExtractedScripture] = useState('Matthew 13:1-23');
  const [extractedMemoryVerse, setExtractedMemoryVerse] = useState('Matthew 13:9 - He that hath ears to hear, let him hear.');
  const [extractedIntro, setExtractedIntro] = useState('The parables of the kingdom reveal profound spiritual truths about God’s reign, human receptivity, and kingdom growth.');
  const [extractedQuestions, setExtractedQuestions] = useState([
    'What does the seed represent in Jesus’ parable of the sower?',
    'How do worldly cares choke the growth of the spiritual seed in our lives today?',
    'What practical steps can we take to ensure our hearts remain good soil?',
  ]);

  // Publish / Schedule Modal state
  const [publishModalItem, setPublishModalItem] = useState<AdminContentItem | null>(null);
  const [publishOption, setPublishOption] = useState<'now' | 'schedule'>('now');
  const [scheduleDate, setScheduleDate] = useState('2026-03-01');
  const [scheduleTime, setScheduleTime] = useState('18:00');

  // Deletion / Archive Modal state
  const [deleteModalItem, setDeleteModalItem] = useState<AdminContentItem | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [confirmArchiveCheck, setConfirmArchiveCheck] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    if (!isAnnouncementsMode) return;
    setIsLoadingAnnouncements(true);
    setAnnouncementsError(null);
    try {
      const items = await announcementsService.getAnnouncements();
      setLiveAnnouncements(items.map(mapAnnouncementToAdminItem));
    } catch (err: any) {
      setAnnouncementsError(err?.message || 'Unable to load announcements from the database.');
      setLiveAnnouncements([]);
    } finally {
      setIsLoadingAnnouncements(false);
    }
  }, [isAnnouncementsMode]);

  useEffect(() => {
    if (isAnnouncementsMode) {
      void loadAnnouncements();
    }
  }, [isAnnouncementsMode, loadAnnouncements]);

  // Handle query parameter trigger
  useEffect(() => {
    const action = searchParams.get('action');
    const tabParam = searchParams.get('tab');
    if (action === 'upload' && !isAnnouncementsMode) {
      setIsPdfModalOpen(true);
      setPdfStep('upload');
    }
    if (
      tabParam &&
      ['All', 'Draft', 'Pending Review', 'Approved', 'Published', 'Revision Requested', 'Archived'].includes(tabParam)
    ) {
      setActiveTab(tabParam as ContentStatus | 'All');
    }
  }, [searchParams, isAnnouncementsMode]);

  const startPdfExtraction = () => {
    setPdfStep('extracting');
    setExtractionProgress(10);
    const interval = setInterval(() => {
      setExtractionProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setPdfStep('review');
          return 100;
        }
        return prev + 30;
      });
    }, 600);
  };

  const saveExtractedStudy = () => {
    const newItem: AdminContentItem = {
      id: `bs-${Date.now()}`,
      title: extractedTitle,
      type: 'Bible Study',
      status: 'Pending Review',
      author: 'Bible Study Coordinator',
      authorRole: 'Bible Study Coordinator',
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      keyScripture: extractedScripture,
      introduction: extractedIntro,
      discussionQuestions: extractedQuestions,
      lessonNumber: 46,
    };
    addContent(newItem);
    setIsPdfModalOpen(false);
    setPdfStep('upload');
    setExtractionProgress(0);
    navigate(`/admin/content/preview/${newItem.id}`);
  };

  const handleAnnouncementWorkflow = async (
    item: AdminContentItem,
    action: 'submit' | 'approve' | 'publish' | 'archive'
  ) => {
    setActionError(null);
    setActionBusyId(item.id);
    try {
      if (action === 'submit') {
        await announcementsService.submitForReview(item.id);
      } else if (action === 'approve') {
        await announcementsService.approve(item.id);
      } else if (action === 'publish') {
        await announcementsService.publish(item.id);
      } else if (action === 'archive') {
        await announcementsService.archive(item.id);
      }
      await loadAnnouncements();
    } catch (err: any) {
      setActionError(err?.message || `Failed to ${action} announcement.`);
    } finally {
      setActionBusyId(null);
    }
  };

  const sourceItems = isAnnouncementsMode ? liveAnnouncements : contentItems;

  const filteredItems = sourceItems.filter((item) => {
    const matchesTab = activeTab === 'All' || item.status === activeTab;
    const matchesCategoryOrType = isAnnouncementsMode
      ? selectedAnnouncementCategory === 'All' ||
        (item.category || 'General').toLowerCase() === selectedAnnouncementCategory.toLowerCase()
      : selectedType === 'All' || item.type === selectedType;

    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      (item.category && item.category.toLowerCase().includes(q)) ||
      (item.subTheme && item.subTheme.toLowerCase().includes(q)) ||
      item.author.toLowerCase().includes(q);

    return matchesTab && matchesCategoryOrType && matchesSearch;
  });

  const announcementColumns: TableColumn<AdminContentItem>[] = [
    {
      id: 'title',
      header: 'Announcement & Title',
      headerClassName: 'pl-5',
      className: 'pl-5',
      cell: (item) => {
        const memberTargeted = isMemberTargetedAnnouncement(item);
        const showPublicBadge = !memberTargeted && item.isPublic === true;

        return (
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-[#5B0617]">
              <span>ANNOUNCEMENT</span>
              <span>•</span>
              <span className="text-[#52525B]">{item.category || 'General'}</span>
              {memberTargeted ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-100 text-[#52525B] border border-[#E4E4E7] text-[10px] font-semibold">
                  <Lock className="w-2.5 h-2.5 shrink-0" />
                  <span>Members only</span>
                </span>
              ) : showPublicBadge ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#5B0617]/8 text-[#5B0617] border border-[#5B0617]/20 text-[10px] font-semibold">
                  <Globe className="w-2.5 h-2.5 shrink-0" />
                  <span>Public website</span>
                </span>
              ) : null}
            </div>
            <p
              className="font-serif font-bold text-sm text-[#18181B] hover:text-[#5B0617] cursor-pointer"
              onClick={() => navigate(`/admin/content/preview/${item.id}`)}
            >
              {item.title}
            </p>
          </div>
        );
      },
    },
    {
      id: 'summary',
      header: 'Summary',
      className: 'font-medium text-[#52525B] max-w-xs truncate',
      cell: (item) => item.summary || item.introduction || 'No summary provided',
    },
    {
      id: 'author',
      header: 'Author',
      cell: (item) => (
        <div>
          <p className="font-medium text-[#18181B]">{item.author}</p>
          <p className="text-[10px] text-[#52525B]">{item.authorRole || 'Publicity Coordinator'}</p>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (item) => <StatusBadge status={item.status} size="sm" />,
    },
    {
      id: 'date',
      header: 'Date',
      className: 'text-[#52525B] whitespace-nowrap',
      cell: (item) => item.date || 'Recently',
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      headerClassName: 'pr-5',
      className: 'pr-5 whitespace-nowrap',
      cell: (item) => {
        const isBusy = actionBusyId === item.id;
        return (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => navigate(`/admin/content/preview/${item.id}`)}
              className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#18181B] transition-colors cursor-pointer"
              title="Preview Announcement"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => navigate(`/admin/content/edit/${item.id}`)}
              className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#18181B] transition-colors cursor-pointer"
              title="Edit Announcement"
            >
              <FileEdit className="w-3.5 h-3.5" />
            </button>

            {(item.status === 'Draft' || item.status === 'Revision Requested') && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleAnnouncementWorkflow(item, 'submit')}
                className="px-2.5 py-1 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isBusy ? 'Updating...' : 'Submit Review'}
              </button>
            )}

            {item.status === 'Pending Review' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleAnnouncementWorkflow(item, 'approve')}
                className="px-2.5 py-1 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isBusy ? 'Updating...' : 'Approve'}
              </button>
            )}

            {item.status === 'Approved' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleAnnouncementWorkflow(item, 'publish')}
                className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isBusy ? 'Publishing...' : 'Publish'}
              </button>
            )}

            {item.status !== 'Archived' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setDeleteReason('');
                  setConfirmArchiveCheck(false);
                  setDeleteModalItem(item);
                }}
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                title="Archive Announcement"
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  const studyColumns: TableColumn<AdminContentItem>[] = [
    {
      id: 'title',
      header: 'Lesson & Title',
      headerClassName: 'pl-5',
      className: 'pl-5',
      cell: (item) => {
        const memberTargeted = item.type === 'Announcement' && isMemberTargetedAnnouncement(item);
        const showPublicBadge = item.type === 'Announcement' && !memberTargeted && item.isPublic === true;

        return (
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-[#5B0617]">
              {item.type === 'Announcement' ? (
                <>
                  <span>ANNOUNCEMENT</span>
                  <span>•</span>
                  <span className="text-[#52525B]">{item.category || 'General'}</span>
                  {memberTargeted ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-100 text-[#52525B] border border-[#E4E4E7] text-[10px] font-semibold">
                      <Lock className="w-2.5 h-2.5 shrink-0" />
                      <span>Members only</span>
                    </span>
                  ) : showPublicBadge ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#5B0617]/8 text-[#5B0617] border border-[#5B0617]/20 text-[10px] font-semibold">
                      <Globe className="w-2.5 h-2.5 shrink-0" />
                      <span>Public website</span>
                    </span>
                  ) : null}
                </>
              ) : (
                <>
                  <span>LESSON {item.lessonNumber || 1}</span>
                  <span>•</span>
                  <span className="text-[#52525B]">{item.type}</span>
                </>
              )}
            </div>
            <p
              className="font-serif font-bold text-sm text-[#18181B] hover:text-[#5B0617] cursor-pointer"
              onClick={() => navigate(`/admin/content/preview/${item.id}`)}
            >
              {item.title}
            </p>
          </div>
        );
      },
    },
    {
      id: 'scripture',
      header: 'Key Scripture',
      className: 'font-medium text-[#18181B] max-w-xs truncate',
      cell: (item) =>
        item.type === 'Announcement'
          ? item.summary || item.introduction || 'Publicity Notice'
          : item.keyScripture || 'Matthew 5:1-12',
    },
    {
      id: 'preparedBy',
      header: 'Prepared By',
      cell: (item) => (
        <div>
          <p className="font-medium text-[#18181B]">{item.author}</p>
          <p className="text-[10px] text-[#52525B]">
            {item.authorRole || (item.type === 'Announcement' ? 'Publicity Coordinator' : 'Bible Study Coordinator')}
          </p>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (item) => <StatusBadge status={item.status} size="sm" />,
    },
    {
      id: 'date',
      header: 'Date',
      className: 'text-[#52525B] whitespace-nowrap',
      cell: (item) => item.date || 'Jan 2026',
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      headerClassName: 'pr-5',
      className: 'pr-5 whitespace-nowrap',
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => navigate(`/admin/content/preview/${item.id}`)}
            className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#18181B] transition-colors"
            title="Preview Member Experience"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => navigate(`/admin/content/edit/${item.id}`)}
            className="p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#18181B] transition-colors"
            title="Edit Content"
          >
            <FileEdit className="w-3.5 h-3.5" />
          </button>

          {item.status !== 'Published' && (
            <button
              onClick={() => setPublishModalItem(item)}
              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px] transition-colors"
            >
              Publish / Schedule
            </button>
          )}

          <button
            onClick={() => setDeleteModalItem(item)}
            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
            title="Archive / Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const statusTabs: Array<ContentStatus | 'All'> = isAnnouncementsMode
    ? ['All', 'Draft', 'Pending Review', 'Approved', 'Published', 'Revision Requested', 'Archived']
    : ['All', 'Draft', 'Pending Review', 'Approved', 'Published', 'Archived'];

  return (
    <div className="space-y-6" id="admin-content-library-screen">
      {/* Breadcrumb & Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B] mb-1">
            <span>{isAnnouncementsMode ? 'Publicity' : 'Content'}</span>
            <span>/</span>
            <span className="text-[#5B0617] font-bold">
              {isAnnouncementsMode ? 'Announcements' : 'Bible Study Outlines'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#18181B] tracking-tight">
            {isAnnouncementsMode ? 'Announcements & Fellowship News' : 'Bible Study Content Library'}
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
            {isAnnouncementsMode
              ? 'Create, edit, submit for review, publish, and archive announcements for ASF members.'
              : 'Manage, review, publish, and schedule Bible Study materials for the ASF ecosystem.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAnnouncementsMode ? (
            <button
              type="button"
              onClick={() => void loadAnnouncements()}
              disabled={isLoadingAnnouncements}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#18181B] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingAnnouncements ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setIsPdfModalOpen(true);
                setPdfStep('upload');
              }}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#5B0617] text-[#5B0617] hover:bg-[#5B0617]/5 text-xs font-bold transition-all"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Study (PDF)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/admin/content/new')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs sm:text-sm font-semibold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isAnnouncementsMode ? 'New Announcement' : 'New Study Outline'}</span>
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

      {/* Filter Tabs & Search Header */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-sm space-y-4">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#E4E4E7] no-scrollbar">
          {statusTabs.map((status) => {
            const count =
              status === 'All' ? sourceItems.length : sourceItems.filter((i) => i.status === status).length;

            return (
              <button
                key={status}
                type="button"
                onClick={() => setActiveTab(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === status
                    ? 'bg-[#5B0617] text-white'
                    : 'text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`px-1.5 py-0.2 text-[10px] rounded-full ${
                    activeTab === status ? 'bg-white/20 text-white' : 'bg-stone-100 text-[#52525B]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#52525B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAnnouncementsMode
                  ? 'Search announcements by title, category, or author...'
                  : 'Search by title, scripture reference, or author...'
              }
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs sm:text-sm text-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B0617]/20 transition-all"
            />
          </div>

          <div className="w-full sm:w-auto shrink-0 flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#52525B] shrink-0 hidden sm:block" />
            {isAnnouncementsMode ? (
              <select
                value={selectedAnnouncementCategory}
                onChange={(e) => setSelectedAnnouncementCategory(e.target.value)}
                aria-label="Filter announcements by category"
                className="w-full sm:w-auto px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
              >
                <option value="All">All Categories</option>
                <option value="General">General</option>
                <option value="Ministry">Ministry</option>
                <option value="Events">Events</option>
                <option value="Urgent">Urgent</option>
              </select>
            ) : (
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as ContentType | 'All')}
                className="w-full sm:w-auto px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
              >
                <option value="All">All Categories</option>
                <option value="Bible Study">Bible Study Outlines</option>
                <option value="Announcement">Announcements</option>
                <option value="Event">Events</option>
                <option value="FS Material">Foundational School</option>
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Loading / Error / Table */}
      {isAnnouncementsMode && isLoadingAnnouncements ? (
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-12 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#5B0617] mx-auto" />
          <p className="text-xs font-medium text-[#52525B]">Loading announcements from database...</p>
        </div>
      ) : isAnnouncementsMode && announcementsError ? (
        <div role="alert" className="bg-rose-50 rounded-2xl border border-rose-200 p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="font-serif font-bold text-base text-rose-950">Unable to Load Announcements</p>
          <p className="text-xs text-rose-800 max-w-md mx-auto">{announcementsError}</p>
          <button
            type="button"
            onClick={() => void loadAnnouncements()}
            className="px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : (
        <DataTable<AdminContentItem>
          data={filteredItems}
          columns={isAnnouncementsMode ? announcementColumns : studyColumns}
          keyExtractor={(item) => item.id}
          tableClassName="content-library-table w-full text-left border-collapse"
          rowClassName="hover:bg-[#FAF8F5]/60 transition-colors"
          tbodyClassName="divide-y divide-[#E4E4E7] text-xs"
          ariaLabel={isAnnouncementsMode ? 'Announcements Library' : 'Bible Study Content Library'}
          emptyState={
            isAnnouncementsMode ? (
              <div className="bg-white rounded-2xl border border-[#E4E4E7] p-12 text-center space-y-3">
                <Megaphone className="w-10 h-10 text-stone-400 mx-auto" />
                <p className="font-serif font-bold text-base text-[#18181B]">No Announcements Found</p>
                <p className="text-xs text-[#52525B] max-w-sm mx-auto">
                  There are no announcements matching your criteria. Create a new announcement to publish updates for the fellowship.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E4E4E7] p-12 text-center space-y-3">
                <BookOpen className="w-10 h-10 text-stone-400 mx-auto" />
                <p className="font-serif font-bold text-base text-[#18181B]">No Outlines Found</p>
                <p className="text-xs text-[#52525B] max-w-sm mx-auto">
                  There are no items matching your criteria. Try adjusting search terms or upload a new Bible Study PDF.
                </p>
              </div>
            )
          }
          renderMobileCard={(item) => (
            <div key={item.id} className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.status} size="sm" />
                    <span className="text-[11px] font-bold text-[#5B0617]">
                      {item.type === 'Announcement' ? (item.category || 'General') : `LESSON ${item.lessonNumber || 1}`}
                    </span>
                    {item.type === 'Announcement' && isMemberTargetedAnnouncement(item) ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-stone-100 text-[#52525B] border border-[#E4E4E7] text-[10px] font-semibold">
                        <Lock className="w-2.5 h-2.5 shrink-0" />
                        <span>Members only</span>
                      </span>
                    ) : item.type === 'Announcement' && item.isPublic === true ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#5B0617]/8 text-[#5B0617] border border-[#5B0617]/20 text-[10px] font-semibold">
                        <Globe className="w-2.5 h-2.5 shrink-0" />
                        <span>Public website</span>
                      </span>
                    ) : null}
                  </div>
                  <h3 className="font-serif font-bold text-base text-[#18181B]">{item.title}</h3>
                  <p className="text-xs text-[#52525B]">
                    {item.type === 'Announcement' ? 'Summary: ' : 'Scripture: '}
                    <strong className="text-[#18181B]">
                      {item.type === 'Announcement'
                        ? item.summary || item.introduction || 'No summary provided'
                        : item.keyScripture || 'Matthew 5:1-12'}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="text-xs text-[#52525B] pt-2 border-t border-[#E4E4E7] flex items-center justify-between">
                <span>
                  Author: <strong className="text-[#18181B] font-medium">{item.author}</strong>
                </span>
                <span>{item.date || 'Recently'}</span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/admin/content/preview/${item.id}`)}
                  className="flex-1 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-semibold text-[#18181B] flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/admin/content/edit/${item.id}`)}
                  className="flex-1 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <FileEdit className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          )}
        />
      )}

      {/* 1. PDF UPLOAD & AI EXTRACTION MODAL (Bible Study Coordinator only) */}
      {isPdfModalOpen && !isAnnouncementsMode && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-6 border border-[#E4E4E7] shadow-2xl relative my-8">
            <button
              onClick={() => setIsPdfModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 text-[#52525B]"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-[#5B0617] text-white rounded">
                  STUDY IMPORT PIPELINE
                </span>
                <span className="text-xs text-[#52525B] font-medium">
                  Step {pdfStep === 'upload' ? '1' : pdfStep === 'extracting' ? '2' : '3'} of 3
                </span>
              </div>
              <h2 className="font-serif font-bold text-xl text-[#18181B]">
                {pdfStep === 'upload' && 'Upload Bible Study PDF'}
                {pdfStep === 'extracting' && 'Extracting Theology & Context...'}
                {pdfStep === 'review' && 'Review & Correct Extracted Outline'}
              </h2>
            </div>

            {pdfStep === 'upload' && (
              <div className="space-y-4">
                <div
                  onClick={startPdfExtraction}
                  className="border-2 border-dashed border-[#5B0617]/30 bg-[#FAF8F5] rounded-2xl p-8 text-center cursor-pointer hover:bg-[#5B0617]/5 transition-all space-y-3"
                >
                  <div className="w-12 h-12 rounded-full bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center mx-auto">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-serif font-bold text-base text-[#18181B]">
                      Click to upload or drag & drop Bible Study PDF
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">
                      Supports PDF, DOCX, or scanned lesson manual outlines (Up to 25MB)
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E4E4E7] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#5B0617]" />
                    <span className="font-semibold text-[#18181B]">Sample_Lesson_46_Parables.pdf</span>
                  </div>
                  <button
                    onClick={startPdfExtraction}
                    className="px-3 py-1.5 rounded-lg bg-[#5B0617] text-white font-bold text-xs hover:bg-[#7A1F2B]"
                  >
                    Process File
                  </button>
                </div>
              </div>
            )}

            {pdfStep === 'extracting' && (
              <div className="py-8 space-y-6 text-center">
                <div className="w-16 h-16 rounded-full bg-amber-100 text-[#805600] flex items-center justify-center mx-auto">
                  <RefreshCw className="w-8 h-8 animate-spin" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-serif font-bold text-lg text-[#18181B]">Processing Document...</h3>
                  <p className="text-xs text-[#52525B] max-w-sm mx-auto">
                    Analyzing scriptures, isolating memory verses, formatting study questions, and organizing outline sections.
                  </p>
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <div className="w-full bg-stone-200 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-[#5B0617] h-full transition-all duration-300" style={{ width: `${extractionProgress}%` }} />
                  </div>
                  <span className="text-[11px] text-[#52525B] font-bold">{extractionProgress}% Complete</span>
                </div>
              </div>
            )}

            {pdfStep === 'review' && (
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Text successfully extracted! Review and adjust content before adding to library.</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1">Lesson Title</label>
                    <input
                      type="text"
                      value={extractedTitle}
                      onChange={(e) => setExtractedTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-serif font-bold text-[#18181B]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#18181B] mb-1">Primary Scripture</label>
                      <input
                        type="text"
                        value={extractedScripture}
                        onChange={(e) => setExtractedScripture(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#18181B] mb-1">Memory Verse</label>
                      <input
                        type="text"
                        value={extractedMemoryVerse}
                        onChange={(e) => setExtractedMemoryVerse(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#18181B] mb-1">Introduction</label>
                    <textarea
                      rows={3}
                      value={extractedIntro}
                      onChange={(e) => setExtractedIntro(e.target.value)}
                      className="w-full p-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-serif leading-relaxed text-[#18181B]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-bold text-[#18181B]">Discussion Guide Questions</label>
                      <button
                        onClick={() => setExtractedQuestions([...extractedQuestions, 'New discussion question...'])}
                        className="text-[11px] font-bold text-[#5B0617] hover:underline"
                      >
                        + Add Question
                      </button>
                    </div>
                    <div className="space-y-2">
                      {extractedQuestions.map((q, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-stone-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={q}
                            onChange={(e) => {
                              const updated = [...extractedQuestions];
                              updated[idx] = e.target.value;
                              setExtractedQuestions(updated);
                            }}
                            className="flex-1 px-3 py-1.5 rounded-lg bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B]"
                          />
                          <button
                            onClick={() => setExtractedQuestions(extractedQuestions.filter((_, i) => i !== idx))}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-end gap-2">
                  <button
                    onClick={() => setIsPdfModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-[#18181B]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveExtractedStudy}
                    className="px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold shadow-sm"
                  >
                    Save & Open Preview
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PUBLISH & SCHEDULE MODAL (Bible Study Coordinator mock flow) */}
      {publishModalItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 border border-[#E4E4E7] shadow-2xl relative">
            <button
              onClick={() => setPublishModalItem(null)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 text-[#52525B]"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-emerald-700 text-white rounded">
                BROADCAST CONTROL
              </span>
              <h2 className="font-serif font-bold text-xl text-[#18181B] mt-1">
                {isAnnouncementsMode ? 'Publish Announcement' : 'Publish or Schedule Outline'}
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                Target: <strong className="text-[#18181B]">{publishModalItem.title}</strong>
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <label
                onClick={() => setPublishOption('now')}
                className={`p-4 rounded-2xl border cursor-pointer flex items-start gap-3 transition-all ${
                  publishOption === 'now' ? 'border-[#5B0617] bg-[#5B0617]/5' : 'border-[#E4E4E7] bg-[#FAF8F5]'
                }`}
              >
                <input
                  type="radio"
                  name="publishType"
                  checked={publishOption === 'now'}
                  onChange={() => setPublishOption('now')}
                  className="mt-1 accent-[#5B0617]"
                />
                <div>
                  <h4 className="font-serif font-bold text-sm text-[#18181B]">Publish Immediately</h4>
                  <p className="text-xs text-[#52525B] mt-0.5">
                    {isAnnouncementsMode
                      ? 'Make announcement immediately visible on ASF Member App.'
                      : 'Make outline immediately visible on ASF Member App.'}
                  </p>
                </div>
              </label>

              {!isAnnouncementsMode && (
                <label
                  onClick={() => setPublishOption('schedule')}
                  className={`p-4 rounded-2xl border cursor-pointer flex items-start gap-3 transition-all ${
                    publishOption === 'schedule' ? 'border-[#5B0617] bg-[#5B0617]/5' : 'border-[#E4E4E7] bg-[#FAF8F5]'
                  }`}
                >
                  <input
                    type="radio"
                    name="publishType"
                    checked={publishOption === 'schedule'}
                    onChange={() => setPublishOption('schedule')}
                    className="mt-1 accent-[#5B0617]"
                  />
                  <div className="space-y-2 w-full">
                    <div>
                      <h4 className="font-serif font-bold text-sm text-[#18181B]">Schedule Broadcast</h4>
                      <p className="text-xs text-[#52525B] mt-0.5">Set a future date for automatic release.</p>
                    </div>
                    {publishOption === 'schedule' && (
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#52525B]">Date</label>
                          <input
                            type="date"
                            value={scheduleDate}
                            onChange={(e) => setScheduleDate(e.target.value)}
                            className="w-full p-2 text-xs bg-white border border-[#E4E4E7] rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-[#52525B]">Time</label>
                          <input
                            type="time"
                            value={scheduleTime}
                            onChange={(e) => setScheduleTime(e.target.value)}
                            className="w-full p-2 text-xs bg-white border border-[#E4E4E7] rounded-lg"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </label>
              )}
            </div>

            <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-end gap-2">
              <button
                onClick={() => setPublishModalItem(null)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-[#18181B]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  updateContentStatus(publishModalItem.id, 'Published');
                  setPublishModalItem(null);
                }}
                className="px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold shadow-sm"
              >
                {publishOption === 'now' ? 'Confirm & Publish' : 'Confirm Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. ARCHIVE / DELETE MODAL */}
      {deleteModalItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 border border-[#E4E4E7] shadow-2xl relative">
            <button
              onClick={() => setDeleteModalItem(null)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-stone-100 text-[#52525B]"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <div className="flex items-center gap-2 text-rose-700 font-bold text-xs mb-1">
                <ShieldAlert className="w-4 h-4" />
                <span>ARCHIVE CONFIRMATION</span>
              </div>
              <h2 className="font-serif font-bold text-xl text-[#18181B]">
                {isAnnouncementsMode ? 'Archive Announcement' : 'Archive or Delete Study Outline'}
              </h2>
              <p className="text-xs text-[#52525B] mt-1">
                Target: <strong className="text-[#18181B]">{deleteModalItem.title}</strong>
              </p>
            </div>

            {!isAnnouncementsMode && deleteModalItem.status === 'Published' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-xs text-amber-900">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Dual Approval Requirement</span>
                </p>
                <p className="text-[11px] leading-relaxed">
                  Published materials require approval from both the Bible Study Coordinator and Executive Committee before permanent removal.
                </p>
                <div className="pt-2 flex items-center justify-between font-bold text-[10px] text-amber-800 border-t border-amber-200/60">
                  <span>Approval Progress: 1 of 2 Signed</span>
                  <span className="px-2 py-0.5 bg-amber-200 rounded">Coordinator Pending</span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#18181B] mb-1">Reason for Archive</label>
                <textarea
                  rows={2}
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder={
                    isAnnouncementsMode
                      ? 'e.g. Event concluded or notice superseded...'
                      : 'e.g. Content replaced by updated semester lesson...'
                  }
                  className="w-full p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B]"
                />
              </div>

              <label className="flex items-start gap-2 cursor-pointer text-xs text-[#52525B]">
                <input
                  type="checkbox"
                  checked={confirmArchiveCheck}
                  onChange={(e) => setConfirmArchiveCheck(e.target.checked)}
                  className="mt-0.5 accent-[#5B0617]"
                />
                <span>
                  {isAnnouncementsMode
                    ? 'I understand this announcement will be moved to Archived status.'
                    : 'I understand this outline will be moved to the official historical archive.'}
                </span>
              </label>
            </div>

            <div className="pt-4 border-t border-[#E4E4E7] flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteModalItem(null)}
                className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-[#18181B]"
              >
                Cancel
              </button>
              <button
                disabled={!confirmArchiveCheck}
                onClick={() => {
                  const target = deleteModalItem;
                  setDeleteModalItem(null);
                  if (isAnnouncementsMode) {
                    void handleAnnouncementWorkflow(target, 'archive');
                  } else {
                    deleteContent(target.id);
                  }
                }}
                className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                  confirmArchiveCheck
                    ? 'bg-rose-700 hover:bg-rose-800 text-white shadow-sm cursor-pointer'
                    : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                }`}
              >
                Confirm Archive
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
