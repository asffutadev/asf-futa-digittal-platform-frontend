/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import { AdminContextType } from './AdminLayout';
import { AdminContentItem, ContentStatus, ContentType } from '../../types/adminTypes';
import {
  announcementsService,
  isMemberTargetedAnnouncement,
} from '../../services/announcements/announcements.service';
import { 
  ArrowLeft, 
  Save, 
  Eye, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  Bold, 
  Italic, 
  List, 
  Quote, 
  Check, 
  FileCheck,
  ImageIcon,
  Link,
  ChevronDown,
  AlertCircle,
  Globe,
  Lock,
  Loader2
} from 'lucide-react';

const STANDARD_AUDIENCE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'General / Fellowship-Wide' },
  { value: 'members', label: 'Members Only (Portal)' },
  { value: 'subgroup', label: 'Subgroup Members Only' },
  { value: 'executives', label: 'Executives Only' },
];

function mapCategoryToSelectValue(category?: string): 'general' | 'ministry' | 'events' | 'urgent' {
  const lower = (category || '').trim().toLowerCase();
  if (lower === 'ministry' || lower === 'ministry updates') return 'ministry';
  if (lower === 'events' || lower === 'upcoming events' || lower === 'fellowship event') return 'events';
  if (lower === 'urgent' || lower === 'urgent alerts') return 'urgent';
  return 'general';
}

function mapSelectValueToCategoryLabel(val: 'general' | 'ministry' | 'events' | 'urgent'): string {
  switch (val) {
    case 'ministry':
      return 'Ministry';
    case 'events':
      return 'Events';
    case 'urgent':
      return 'Urgent';
    default:
      return 'General';
  }
}

export const AdminContentEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { contentItems, addContent, updateContent, activeRole } = useOutletContext<AdminContextType>();

  const isEditing = Boolean(id);

  // Form State
  const [type, setType] = useState<ContentType>(activeRole === 'Publicity Coordinator' ? 'Announcement' : 'Bible Study');
  const [title, setTitle] = useState('');
  const [announcementCategory, setAnnouncementCategory] = useState<'general' | 'ministry' | 'events' | 'urgent'>('general');
  const [priority, setPriority] = useState<'standard' | 'high'>('standard');
  const [targetAudience, setTargetAudience] = useState<string>('all');
  const [isPublic, setIsPublic] = useState<boolean>(false);
  const [savedAudiencePresent, setSavedAudiencePresent] = useState<boolean>(false);
  const [savedMemberTargetedFlag, setSavedMemberTargetedFlag] = useState<boolean>(false);
  const [audienceTouched, setAudienceTouched] = useState<boolean>(false);
  const [subTheme, setSubTheme] = useState('');
  const [annualTheme, setAnnualTheme] = useState('The Reign of God: Marriage And Christian Lifestyle');
  const [author, setAuthor] = useState(activeRole === 'Publicity Coordinator' ? 'Publicity Coordinator' : 'Brother Samuel Adebayo');
  const [status, setStatus] = useState<ContentStatus>('Draft');
  const [lessonNumber, setLessonNumber] = useState<number>(1);
  const [keyScripture, setKeyScripture] = useState('');
  const [summary, setSummary] = useState('');
  const [aims, setAims] = useState<string[]>(['To understand the scriptural blueprint for Christian living.']);
  const [introduction, setIntroduction] = useState('');
  const [memoryVerseRef, setMemoryVerseRef] = useState('Amos 3:3');
  const [memoryVerseText, setMemoryVerseText] = useState('Can two walk together, except they agree?');
  const [discussionQuestions, setDiscussionQuestions] = useState<string[]>([
    'What key principles stand out from our primary scripture reading today?'
  ]);
  const [prayerPoints, setPrayerPoints] = useState<string[]>([
    'Lord Jesus, anchor our hearts in Your eternal truth and holiness.'
  ]);

  const [scriptureVerified, setScriptureVerified] = useState(false);
  const [savingSuccess, setSavingSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingRecord, setIsLoadingRecord] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const hydratedIdRef = useRef<string | null>(null);

  const isMemberTargeted = isMemberTargetedAnnouncement({
    targetAudience,
    isMemberTargeted: audienceTouched ? false : savedMemberTargetedFlag,
  });

  useEffect(() => {
    let active = true;

    const hydrateFromAdminItem = (existing: AdminContentItem) => {
      const existingMemberTargeted = isMemberTargetedAnnouncement({
        targetAudience: existing.targetAudience,
        audience: existing.audience,
        isMemberTargeted: existing.isMemberTargeted,
      });
      const existingAudience = existing.targetAudience ?? existing.audience;
      const resolvedAudience = existingAudience || (existingMemberTargeted ? 'members' : 'all');

      setType(existing.type);
      setTitle(existing.title || '');
      setAnnouncementCategory(mapCategoryToSelectValue(existing.category));
      setPriority(
        existing.priority === 'Important' || existing.priority === 'Urgent' || existing.isUrgent
          ? 'high'
          : 'standard'
      );
      setSavedAudiencePresent(Boolean(existingAudience));
      setSavedMemberTargetedFlag(existingMemberTargeted);
      setAudienceTouched(false);
      setTargetAudience(resolvedAudience);
      setIsPublic(existingMemberTargeted ? false : Boolean(existing.isPublic));
      setSubTheme(existing.subTheme || '');
      setAnnualTheme(existing.annualTheme || 'The Reign of God: Marriage And Christian Lifestyle');
      setAuthor(existing.author || '');
      setStatus(existing.status);
      setLessonNumber(existing.lessonNumber || 1);
      setKeyScripture(existing.keyScripture || '');
      setSummary(existing.summary || '');
      setAims(existing.aims && existing.aims.length > 0 ? existing.aims : ['To understand scriptural principles.']);
      setIntroduction(existing.introduction || '');
      if (existing.memoryVerse) {
        setMemoryVerseRef(existing.memoryVerse.reference);
        setMemoryVerseText(existing.memoryVerse.text);
      }
      if (existing.discussionQuestions && existing.discussionQuestions.length > 0) {
        setDiscussionQuestions(existing.discussionQuestions);
      }
      if (existing.prayerPoints && existing.prayerPoints.length > 0) {
        setPrayerPoints(existing.prayerPoints);
      }
    };

    if (!isEditing || !id) {
      hydratedIdRef.current = null;
      return;
    }

    if (hydratedIdRef.current === id) {
      return;
    }

    const existing = contentItems.find(i => i.id === id);
    if (existing) {
      hydratedIdRef.current = id;
      hydrateFromAdminItem(existing);
      return;
    }

    setIsLoadingRecord(true);
    setSaveError(null);
    announcementsService
      .getAnnouncementById(id)
      .then((ann) => {
        if (!active || !ann) return;
        hydratedIdRef.current = id;
        const memberTargeted = isMemberTargetedAnnouncement(ann);
        const existingAudience = ann.targetAudience ?? ann.audience ?? ann.targetScope;

        setType('Announcement');
        setTitle(ann.title || '');
        setAnnouncementCategory(ann.isUrgent ? 'urgent' : mapCategoryToSelectValue(ann.category));
        setPriority(ann.isUrgent || ann.priority === 'Important' || ann.priority === 'Urgent' ? 'high' : 'standard');
        setSavedAudiencePresent(Boolean(existingAudience));
        setSavedMemberTargetedFlag(memberTargeted);
        setAudienceTouched(false);
        const existingAudienceValue =
          typeof existingAudience === 'string'
            ? existingAudience
            : existingAudience
              ? 'members'
              : (memberTargeted ? 'members' : 'all');
        setTargetAudience(existingAudienceValue);
        setIsPublic(memberTargeted ? false : Boolean(ann.isPublic));
        setAuthor(ann.author || 'Publicity Coordinator');
        setStatus((ann.status as ContentStatus) || 'Draft');
        setSummary(ann.excerpt || '');
        setIntroduction(ann.content || ann.message || '');
      })
      .catch((err: any) => {
        if (!active) return;
        setSaveError(err?.message || 'Unable to load announcement details.');
      })
      .finally(() => {
        if (active) {
          setIsLoadingRecord(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, isEditing, contentItems]);

  const handleVerifyScripture = () => {
    if (!keyScripture.trim()) return;
    setScriptureVerified(true);
  };

  const handleAddAim = () => {
    setAims(prev => [...prev, '']);
  };

  const handleUpdateAim = (index: number, val: string) => {
    setAims(prev => prev.map((a, i) => i === index ? val : a));
  };

  const handleRemoveAim = (index: number) => {
    setAims(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddQuestion = () => {
    setDiscussionQuestions(prev => [...prev, '']);
  };

  const handleUpdateQuestion = (index: number, val: string) => {
    setDiscussionQuestions(prev => prev.map((q, i) => i === index ? val : q));
  };

  const handleRemoveQuestion = (index: number) => {
    setDiscussionQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const handleAudienceChange = (nextAudience: string) => {
    setAudienceTouched(true);
    setSavedMemberTargetedFlag(false);
    setTargetAudience(nextAudience);
    if (isMemberTargetedAnnouncement(nextAudience)) {
      setIsPublic(false);
    }
    setSaveError(null);
  };

  const handlePublicToggleChange = (nextChecked: boolean) => {
    if (isMemberTargeted) {
      setIsPublic(false);
      return;
    }
    setIsPublic(nextChecked);
    setSaveError(null);
  };

  const handleSave = async (targetStatus: ContentStatus = status): Promise<string | null> => {
    setSaveError(null);
    if (!title.trim()) {
      setSaveError(
        type === 'Announcement'
          ? 'Please enter an announcement title before saving.'
          : 'Please enter a title for the content.'
      );
      return null;
    }

    const effectiveIsAnnouncement = type === 'Announcement';
    if (effectiveIsAnnouncement && isMemberTargeted && isPublic) {
      setIsPublic(false);
      setSaveError('Member-targeted announcements cannot be shown on the public website.');
      return null;
    }

    const effectiveIsPublic = effectiveIsAnnouncement
      ? (isMemberTargeted ? false : isPublic)
      : false;
    const categoryLabel = effectiveIsAnnouncement
      ? mapSelectValueToCategoryLabel(announcementCategory)
      : undefined;
    const shouldIncludeAudience = audienceTouched || savedAudiencePresent || targetAudience !== 'all';
    const audienceValueToSave = shouldIncludeAudience ? targetAudience : undefined;

    const payload: Omit<AdminContentItem, 'id' | 'createdAt' | 'updatedAt'> = {
      type,
      title: title.trim(),
      subTheme,
      annualTheme,
      author,
      authorRole: activeRole,
      status: targetStatus,
      ...(categoryLabel ? { category: categoryLabel } : {}),
      ...(effectiveIsAnnouncement
        ? {
            priority: priority === 'high' ? 'Important' : 'Normal',
            isUrgent: announcementCategory === 'urgent',
            isPublic: effectiveIsPublic,
            isMemberTargeted,
            ...(audienceValueToSave !== undefined ? { targetAudience: audienceValueToSave } : {}),
          }
        : {}),
      lessonNumber,
      keyScripture,
      summary,
      aims: aims.filter(a => a.trim() !== ''),
      introduction,
      memoryVerse: {
        reference: memoryVerseRef,
        text: memoryVerseText
      },
      discussionQuestions: discussionQuestions.filter(q => q.trim() !== ''),
      prayerPoints: prayerPoints.filter(p => p.trim() !== ''),
      isPublished: targetStatus === 'Published'
    };

    if (effectiveIsAnnouncement) {
      setIsSaving(true);
      try {
        const messageText = (introduction || summary || title).trim();
        const priorityValue =
          announcementCategory === 'urgent'
            ? 'Urgent'
            : priority === 'high'
            ? 'Important'
            : 'Normal';

        let savedRecordId: string | undefined = id;

        if (isEditing && id) {
          const updated = await announcementsService.editRevision(id, {
            title: title.trim(),
            message: messageText,
            category: categoryLabel,
            priority: priorityValue,
            isUrgent: announcementCategory === 'urgent',
            isPublic: effectiveIsPublic,
            ...(audienceValueToSave !== undefined ? { targetAudience: audienceValueToSave } : {}),
            ...(isMemberTargeted ? { isMemberTargeted: true } : {}),
          });
          savedRecordId = updated.id || id;
          if (contentItems.some(i => i.id === id)) {
            updateContent({
              ...payload,
              id,
              createdAt: contentItems.find(i => i.id === id)?.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          } else {
            const addedId = addContent(payload);
            savedRecordId = addedId || savedRecordId;
          }
        } else {
          const created = await announcementsService.createAnnouncement({
            title: title.trim(),
            message: messageText,
            category: categoryLabel,
            priority: priorityValue,
            isUrgent: announcementCategory === 'urgent',
            isPublic: effectiveIsPublic,
            ...(audienceValueToSave !== undefined ? { targetAudience: audienceValueToSave } : {}),
            ...(isMemberTargeted ? { isMemberTargeted: true } : {}),
          });
          const localId = addContent(payload);
          savedRecordId = localId || created.id;
        }

        setSavingSuccess(true);
        setTimeout(() => setSavingSuccess(false), 2500);
        return savedRecordId || null;
      } catch (err: any) {
        setSaveError(err?.message || 'Unable to save announcement. Please try again.');
        return null;
      } finally {
        setIsSaving(false);
      }
    }

    let targetId = id;
    if (isEditing && id) {
      updateContent({
        ...payload,
        id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    } else {
      targetId = addContent(payload);
    }

    setSavingSuccess(true);
    setTimeout(() => setSavingSuccess(false), 2000);
    return targetId || null;
  };

  const handleContinueToPreview = async () => {
    const savedId = await handleSave();
    if (savedId) {
      navigate(`/admin/content/preview/${savedId}`);
    }
  };

  const isAnnouncement = type === 'Announcement';
  const hasCustomAudienceOption =
    Boolean(targetAudience) &&
    !STANDARD_AUDIENCE_OPTIONS.some((opt) => opt.value === targetAudience);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 select-none" id="admin-content-editor-screen">
      
      {/* Top Header & Navigation Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/content')}
            className="p-2 rounded-xl bg-white border border-[#E4E4E7] hover:bg-[#FAF8F5] text-[#18181B] transition-colors"
            aria-label="Back to content library"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#5B0617]">
              {isAnnouncement ? 'PUBLICITY DRAFTING DESK' : 'BIBLE STUDY EDITORIAL WORKSPACE'}
            </span>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B]">
              {isEditing ? `Edit: ${title || 'Content'}` : (isAnnouncement ? 'Create Announcement' : 'Create New Outline')}
            </h1>
          </div>
        </div>

        {/* Workflow Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSave('Draft')}
            disabled={isSaving || isLoadingRecord}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-semibold text-[#18181B] flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            id="save-draft-header-btn"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#52525B]" />
            ) : (
              <Save className="w-4 h-4 text-[#52525B]" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save Draft'}</span>
          </button>

          <button
            type="button"
            onClick={handleContinueToPreview}
            disabled={isSaving || isLoadingRecord}
            className="px-4 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            id="continue-to-preview-btn"
          >
            <Eye className="w-4 h-4" />
            <span>Preview</span>
          </button>
        </div>
      </div>

      {isLoadingRecord && (
        <div
          id="announcement-editor-loading"
          className="p-3 bg-[#FAF8F5] border border-[#E4E4E7] text-[#52525B] rounded-xl text-xs font-medium flex items-center gap-2"
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#5B0617] shrink-0" />
          <span>Loading saved announcement details...</span>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          id="content-editor-error"
          className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl text-xs font-medium flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{saveError}</span>
        </div>
      )}

      {savingSuccess && (
        <div
          role="status"
          id="content-editor-success"
          className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-in fade-in"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{isAnnouncement ? 'Announcement' : 'Outline'} saved successfully!</span>
        </div>
      )}

      {/* FORM FIELDS */}
      {isAnnouncement ? (
        /* ANNOUNCEMENT FORM */
        <div className="space-y-6 bg-white p-6 md:p-8 rounded-2xl border border-[#E4E4E7] shadow-sm">
          
          {/* Content Type Selector */}
          <div className="space-y-1">
            <label htmlFor="content-type-select" className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">Content Type</label>
            <select
              id="content-type-select"
              value={type}
              onChange={(e) => setType(e.target.value as ContentType)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
            >
              <option value="Announcement">Announcement</option>
              <option value="Bible Study">Bible Study Outline</option>
              <option value="Event">Event Program</option>
              <option value="FS Material">FS Material</option>
            </select>
          </div>

          {/* Title Input */}
          <div className="space-y-1">
            <label htmlFor="announcement-title-input" className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">Announcement Title *</label>
            <input
              id="announcement-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (saveError) setSaveError(null);
              }}
              placeholder="e.g., Upcoming Summer Retreat / Shift in Prayer Meeting Venue"
              className="w-full px-4 py-3 rounded-xl bg-white border border-[#E4E4E7] text-sm font-semibold text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#5B0617]/20"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Dropdown */}
            <div className="space-y-1">
              <label htmlFor="announcement-category-select" className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">Category</label>
              <div className="relative">
                <select
                  id="announcement-category-select"
                  value={announcementCategory}
                  onChange={(e) => setAnnouncementCategory(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none pr-8 appearance-none"
                >
                  <option value="general">General News</option>
                  <option value="ministry">Ministry Updates</option>
                  <option value="events">Upcoming Events</option>
                  <option value="urgent">Urgent Alerts</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#52525B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Priority Toggle */}
            <div className="space-y-1">
              <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">Priority</label>
              <div className="flex bg-[#FAF8F5] rounded-xl p-1 border border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setPriority('standard')}
                  className={`flex-1 py-1.5 text-center rounded-lg text-xs font-semibold transition-all ${
                    priority === 'standard'
                      ? 'bg-white text-[#5B0617] shadow-xs border border-[#E4E4E7]'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => setPriority('high')}
                  className={`flex-1 py-1.5 text-center rounded-lg text-xs font-semibold transition-all ${
                    priority === 'high'
                      ? 'bg-[#5B0617] text-white shadow-xs'
                      : 'text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  High Priority
                </button>
              </div>
            </div>
          </div>

          {/* Audience & Public Website Visibility */}
          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAF8F5]/70 p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className="space-y-1">
                <label
                  htmlFor="announcement-audience-select"
                  className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]"
                >
                  Target Audience
                </label>
                <div className="relative">
                  <select
                    id="announcement-audience-select"
                    value={targetAudience}
                    disabled={isSaving || isLoadingRecord}
                    onChange={(e) => handleAudienceChange(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#5B0617]/20 pr-8 appearance-none disabled:opacity-60"
                  >
                    {STANDARD_AUDIENCE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                    {hasCustomAudienceOption && (
                      <option value={targetAudience}>{targetAudience}</option>
                    )}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#52525B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B] block">
                  Website Visibility
                </span>
                <div
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                    isMemberTargeted
                      ? 'bg-stone-100/80 border-[#E4E4E7] opacity-80'
                      : 'bg-white border-[#E4E4E7]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isMemberTargeted ? (
                      <Lock className="w-4 h-4 text-[#52525B] shrink-0" />
                    ) : (
                      <Globe className={`w-4 h-4 shrink-0 ${isPublic ? 'text-[#5B0617]' : 'text-[#52525B]'}`} />
                    )}
                    <label
                      htmlFor="announcement-is-public-toggle"
                      className={`text-xs font-semibold cursor-pointer ${
                        isMemberTargeted ? 'text-[#52525B] cursor-not-allowed' : 'text-[#18181B]'
                      }`}
                    >
                      Show on public website
                    </label>
                  </div>

                  <input
                    id="announcement-is-public-toggle"
                    type="checkbox"
                    role="switch"
                    aria-checked={isMemberTargeted ? false : isPublic}
                    aria-describedby={
                      isMemberTargeted
                        ? 'announcement-is-public-help announcement-member-target-warning'
                        : 'announcement-is-public-help'
                    }
                    checked={isMemberTargeted ? false : isPublic}
                    disabled={isMemberTargeted || isSaving || isLoadingRecord}
                    onChange={(e) => handlePublicToggleChange(e.target.checked)}
                    className="h-4 w-4 accent-[#5B0617] rounded cursor-pointer disabled:cursor-not-allowed shrink-0"
                  />
                </div>
                <p id="announcement-is-public-help" className="text-[11px] text-[#52525B] leading-relaxed">
                  Controls public website visibility independently of editorial review or published status.
                </p>
              </div>
            </div>

            {isMemberTargeted && (
              <div
                id="announcement-member-target-warning"
                role="note"
                className="flex items-start gap-2 rounded-lg bg-white border border-[#E4E4E7] px-3 py-2.5 text-xs text-[#52525B]"
              >
                <Lock className="w-3.5 h-3.5 text-[#5B0617] shrink-0 mt-0.5" />
                <span>
                  Member-targeted announcements are restricted to signed-in fellowship members and cannot be shown on the public website.
                </span>
              </div>
            )}
          </div>

          {/* Cover Image Drag & Drop Simulation */}
          <div className="space-y-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">Cover Image</label>
            <div className="border-2 border-dashed border-[#E4E4E7] hover:border-[#5B0617] rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-[#FAF8F5] cursor-pointer group transition-colors">
              <div className="w-12 h-12 rounded-full bg-[#FFDADA] flex items-center justify-center text-[#5B0617] mb-2 group-hover:scale-105 transition-transform">
                <ImageIcon className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-[#18181B]">Click to upload an announcement banner</p>
              <p className="text-[11px] text-[#52525B]">or drag and drop. Recommended ratio 16:9.</p>
            </div>
          </div>

          {/* Body Content */}
          <div className="space-y-1">
            <label htmlFor="announcement-body-input" className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">Body Content</label>
            <div className="border border-[#E4E4E7] rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#5B0617]/20 transition-all">
              <div className="bg-[#FAF8F5] border-b border-[#E4E4E7] px-3 py-1.5 flex items-center gap-2">
                <button type="button" className="p-1 text-[#52525B] hover:text-[#18181B] hover:bg-stone-200 rounded" aria-label="Bold">
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button type="button" className="p-1 text-[#52525B] hover:text-[#18181B] hover:bg-stone-200 rounded" aria-label="Italic">
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button type="button" className="p-1 text-[#52525B] hover:text-[#18181B] hover:bg-stone-200 rounded" aria-label="List">
                  <List className="w-3.5 h-3.5" />
                </button>
                <button type="button" className="p-1 text-[#52525B] hover:text-[#18181B] hover:bg-stone-200 rounded" aria-label="Link">
                  <Link className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                id="announcement-body-input"
                rows={6}
                value={introduction}
                onChange={(e) => setIntroduction(e.target.value)}
                placeholder="Start writing the announcement details here..."
                className="w-full p-4 text-xs font-serif leading-relaxed text-[#18181B] border-none focus:outline-none resize-y"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[#E4E4E7] flex flex-col sm:flex-row justify-end gap-3">
            <button
              type="button"
              onClick={() => handleSave('Draft')}
              disabled={isSaving || isLoadingRecord}
              id="save-draft-footer-btn"
              className="px-5 py-2.5 rounded-xl border border-[#5B0617] text-[#5B0617] hover:bg-[#5B0617]/5 text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Saving...' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={handleContinueToPreview}
              disabled={isSaving || isLoadingRecord}
              id="preview-footer-btn"
              className="px-6 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Eye className="w-4 h-4" />
              <span>Preview</span>
            </button>
          </div>

        </div>
      ) : (
        /* BIBLE STUDY OUTLINE FORM */
        <div className="space-y-6">
          {/* SECTION 1: Theme & Topic */}
          <section className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="border-b border-[#E4E4E7] pb-3">
              <h2 className="font-serif font-bold text-base text-[#18181B] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#5B0617] text-white text-xs font-sans flex items-center justify-center font-bold">1</span>
                <span>Theme & Topic Overview</span>
              </h2>
              <p className="text-xs text-[#52525B]">Define title, series categorization, and core lesson details.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Content Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ContentType)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
                >
                  <option value="Bible Study">Bible Study Outline</option>
                  <option value="Announcement">Announcement</option>
                  <option value="Event">Event Program</option>
                  <option value="FS Material">FS Material</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Lesson / Outline Number</label>
                <input
                  type="number"
                  value={lessonNumber}
                  onChange={(e) => setLessonNumber(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Study Title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Universal Concepts of Marriage"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-sm font-serif font-bold text-[#18181B] focus:outline-none focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Sub-Theme / Series</label>
                <input
                  type="text"
                  value={subTheme}
                  onChange={(e) => setSubTheme(e.target.value)}
                  placeholder="e.g. The Concept of Marriage (1)"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Author / Contributor</label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Annual / Semester Theme</label>
                <input
                  type="text"
                  value={annualTheme}
                  onChange={(e) => setAnnualTheme(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Brief Executive Summary</label>
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Summarize the core theme of this outline for members..."
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* SECTION 2: Scripture & Learning Aims */}
          <section className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="border-b border-[#E4E4E7] pb-3">
              <h2 className="font-serif font-bold text-base text-[#18181B] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#5B0617] text-white text-xs font-sans flex items-center justify-center font-bold">2</span>
                <span>Scripture & Learning Aims</span>
              </h2>
              <p className="text-xs text-[#52525B]">Specify key scriptures and define learning objectives.</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Primary Key Scripture Reference</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={keyScripture}
                    onChange={(e) => {
                      setKeyScripture(e.target.value);
                      setScriptureVerified(false);
                    }}
                    placeholder="e.g. Gen 2:24 or Eph 5:22-33"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyScripture}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      scriptureVerified
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-[#FAF8F5] text-[#18181B] border-[#E4E4E7] hover:bg-[#F3EFEA]'
                    }`}
                  >
                    {scriptureVerified ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Verified</span>
                      </>
                    ) : (
                      <>
                        <FileCheck className="w-3.5 h-3.5 text-[#5B0617]" />
                        <span>Verify Scripture</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Dynamic Learning Aims */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#18181B]">Lesson Aims / Learning Outcomes</label>
                  <button
                    type="button"
                    onClick={handleAddAim}
                    className="text-xs font-semibold text-[#5B0617] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Aim</span>
                  </button>
                </div>

                {aims.map((aim, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#52525B] w-5">{idx + 1}.</span>
                    <input
                      type="text"
                      value={aim}
                      onChange={(e) => handleUpdateAim(idx, e.target.value)}
                      placeholder="e.g. To understand the divine covenant of marriage..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none"
                    />
                    {aims.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAim(idx)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 3: Main Lesson Content & Toolbar */}
          <section className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="border-b border-[#E4E4E7] pb-3">
              <h2 className="font-serif font-bold text-base text-[#18181B] flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#5B0617] text-white text-xs font-sans flex items-center justify-center font-bold">3</span>
                <span>Main Lesson Content</span>
              </h2>
              <p className="text-xs text-[#52525B]">Editorial text, memory verse, and discussion guide.</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#18181B]">Introduction Text</label>
                <textarea
                  rows={4}
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                  placeholder="Write the introduction for the study outline..."
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-serif leading-relaxed text-[#18181B] focus:outline-none focus:bg-white"
                />
              </div>

              {/* Memory Verse Block */}
              <div className="p-4 rounded-xl bg-[#5B0617]/5 border border-[#5B0617]/20 space-y-3">
                <div className="flex items-center gap-2 text-[#5B0617]">
                  <Quote className="w-4 h-4" />
                  <h3 className="font-bold text-xs">Memory Verse</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#52525B]">Scripture Reference</label>
                    <input
                      type="text"
                      value={memoryVerseRef}
                      onChange={(e) => setMemoryVerseRef(e.target.value)}
                      placeholder="e.g. Amos 3:3"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-semibold text-[#52525B]">Memory Verse Text</label>
                    <input
                      type="text"
                      value={memoryVerseText}
                      onChange={(e) => setMemoryVerseText(e.target.value)}
                      placeholder="Can two walk together, except they agree?"
                      className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs font-serif italic text-[#18181B] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Discussion Questions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#18181B]">Discussion Questions</label>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="text-xs font-semibold text-[#5B0617] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>

                {discussionQuestions.map((q, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#5B0617] w-5">Q{idx + 1}.</span>
                    <input
                      type="text"
                      value={q}
                      onChange={(e) => handleUpdateQuestion(idx, e.target.value)}
                      placeholder="e.g. How does Christian marriage reflect Christ and the Church?"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B] focus:outline-none"
                    />
                    {discussionQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(idx)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

    </div>
  );
};
