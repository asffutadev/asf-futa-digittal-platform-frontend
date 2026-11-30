/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Megaphone,
  Calendar,
  ImageIcon,
  Globe,
  BookOpen,
  ChevronRight,
  Plus,
  RefreshCw,
  AlertCircle,
  Loader2,
  Inbox,
  Lock
} from 'lucide-react';
import { AdminContextType } from './AdminLayout';
import { announcementsService, isMemberTargetedAnnouncement } from '../../services/announcements/announcements.service';
import { eventsService } from '../../services/events/events.service';
import { bibleStudyService } from '../../services/bibleStudy/bibleStudy.service';
import { Announcement, EventItem, BibleStudyItem } from '../../types';

export const AdminPublicityDashboard: React.FC = () => {
  const navigate = useNavigate();
  const outletContext = useOutletContext<AdminContextType | null>();
  const hasPermission = outletContext?.hasPermission ?? (() => true);

  const canViewAnnouncements = hasPermission('announcements.view');
  const canCreateAnnouncement = hasPermission('announcements.create');
  const canViewEvents = hasPermission('events.view');
  const canViewMedia = hasPermission('media.view');
  const canViewWebsite = hasPermission('website.view');
  const canViewBibleStudy = hasPermission('bibleStudy.view');

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [bibleStudies, setBibleStudies] = useState<BibleStudyItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [announcementsError, setAnnouncementsError] = useState<string | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [bibleStudiesError, setBibleStudiesError] = useState<boolean>(false);

  const isMountedRef = useRef(true);
  const inFlightRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadPublicityData = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsLoading(true);
    setAnnouncementsError(null);
    setEventsError(null);
    setBibleStudiesError(false);

    try {
      const [annRes, evtRes, bsRes] = await Promise.allSettled([
        canViewAnnouncements ? announcementsService.getAnnouncements() : Promise.resolve([] as Announcement[]),
        canViewEvents ? eventsService.getEvents() : Promise.resolve([] as EventItem[]),
        canViewBibleStudy ? bibleStudyService.getStudies() : Promise.resolve([] as BibleStudyItem[]),
      ]);

      if (!isMountedRef.current) return;

      if (annRes.status === 'fulfilled') {
        setAnnouncements(Array.isArray(annRes.value) ? annRes.value : []);
      } else {
        setAnnouncements([]);
        const err: any = annRes.reason;
        setAnnouncementsError(err?.message || 'Unable to load announcements from the server.');
      }

      if (evtRes.status === 'fulfilled') {
        setEvents(Array.isArray(evtRes.value) ? evtRes.value : []);
      } else {
        setEvents([]);
        const err: any = evtRes.reason;
        setEventsError(err?.message || 'Unable to load events from the server.');
      }

      if (bsRes.status === 'fulfilled') {
        setBibleStudies(Array.isArray(bsRes.value) ? bsRes.value : []);
      } else {
        setBibleStudies([]);
        setBibleStudiesError(true);
      }
    } finally {
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [canViewAnnouncements, canViewEvents, canViewBibleStudy]);

  useEffect(() => {
    loadPublicityData();
  }, [loadPublicityData]);

  const publishedCount = announcements.filter(i => i.status === 'Published').length;
  const draftCount = announcements.filter(i => i.status === 'Draft').length;
  const pendingReviewCount = announcements.filter(
    i => i.status === 'Pending Review' || i.status === 'Approved'
  ).length;
  const activeEventsCount = events.filter(e => e.status !== 'Cancelled').length;

  const recentAnnouncements = [...announcements]
    .sort((a, b) => {
      const ta = new Date(a.publishedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.publishedAt || b.createdAt || 0).getTime();
      return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
    })
    .slice(0, 5);

  const formatAnnouncementDate = (item: Announcement) => {
    const rawDate = item.publishedAt || item.createdAt;
    if (!rawDate) return 'No publish date';
    const dt = new Date(rawDate);
    if (Number.isNaN(dt.getTime())) return 'No publish date';
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="space-y-6 sm:space-y-8 select-none" id="publicity-coordinator-workspace">

      {/* Welcome Header */}
      <section className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-[#5B0617] text-white rounded">
              PUBLICITY WORKSPACE
            </span>
            <span className="text-xs text-[#52525B] font-medium">• Media &amp; Communications Desk</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B] tracking-tight">
            Welcome back, Coordinator
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1 max-w-2xl">
            Manage Bible study outlines, announcements, event promotions, the fellowship photo gallery, and public website copy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={loadPublicityData}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-[#18181B] text-xs font-bold transition-all disabled:opacity-50"
            id="publicity-refresh-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {canViewBibleStudy && (
            <button
              onClick={() => navigate('/admin/bible-study')}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#5B0617] text-[#5B0617] hover:bg-[#5B0617]/5 text-xs font-bold transition-all"
              id="publicity-bible-study-btn"
            >
              <BookOpen className="w-4 h-4" />
              <span>Bible Study Outlines</span>
            </button>
          )}

          {canCreateAnnouncement && (
            <button
              onClick={() => navigate('/admin/content/new')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all shadow-sm"
              id="publicity-create-announcement-btn"
            >
              <Plus className="w-4 h-4" />
              <span>New Announcement</span>
            </button>
          )}
        </div>
      </section>

      {/* Announcements API Error Alert */}
      {announcementsError && (
        <div
          role="alert"
          id="publicity-dashboard-error"
          className="bg-rose-50 border border-rose-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-900"
        >
          <div className="flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">Unable to Load Live Announcement Metrics</span>
              <span>{announcementsError}</span>
            </div>
          </div>
          <button
            onClick={loadPublicityData}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold shrink-0 self-start sm:self-center disabled:opacity-50"
            id="publicity-retry-btn"
          >
            Retry
          </button>
        </div>
      )}

      {/* Live Publication Summary Row */}
      {canViewAnnouncements && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" id="publicity-live-metrics">
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Published</div>
            <div className="mt-2 text-2xl font-bold text-[#18181B]" id="publicity-published-count">
              {isLoading ? '—' : announcementsError ? 'Unavailable' : publishedCount}
            </div>
            <div className="text-[11px] text-[#52525B]">Live announcements</div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#805600]">Pending Review</div>
            <div className="mt-2 text-2xl font-bold text-[#18181B]" id="publicity-pending-count">
              {isLoading ? '—' : announcementsError ? 'Unavailable' : pendingReviewCount}
            </div>
            <div className="text-[11px] text-[#52525B]">Awaiting approval</div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#52525B]">Drafts</div>
            <div className="mt-2 text-2xl font-bold text-[#18181B]" id="publicity-draft-count">
              {isLoading ? '—' : announcementsError ? 'Unavailable' : draftCount}
            </div>
            <div className="text-[11px] text-[#52525B]">In preparation</div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B0617]">Active Events</div>
            <div className="mt-2 text-2xl font-bold text-[#18181B]" id="publicity-events-count">
              {isLoading ? '—' : eventsError ? 'Unavailable' : activeEventsCount}
            </div>
            <div className="text-[11px] text-[#52525B]">Live fellowship events</div>
          </div>
        </section>
      )}

      {/* Task List / Operational Modules */}
      <section className="flex flex-col gap-3.5">

        {/* Manage Bible Study Outlines */}
        {canViewBibleStudy && (
          <div
            onClick={() => navigate('/admin/bible-study')}
            className="group bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 flex items-center gap-4 sm:gap-6 hover:border-[#5B0617] hover:shadow-md transition-all duration-200 cursor-pointer"
            id="publicity-module-bible-study"
          >
            <div className="w-12 h-12 rounded-full bg-[#FFDADA] flex items-center justify-center shrink-0 text-[#5B0617] group-hover:scale-105 transition-transform">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-[#18181B] group-hover:text-[#5B0617] transition-colors">
                  Upload &amp; Edit Bible Study
                </h3>
                <span className="px-2 py-0.5 bg-[#FAF8F5] text-[#5B0617] border border-[#5B0617]/20 text-[10px] font-bold rounded-full" id="publicity-bible-study-badge">
                  {isLoading
                    ? 'Loading...'
                    : bibleStudiesError
                    ? 'PDF & Series'
                    : `${bibleStudies.length} ${bibleStudies.length === 1 ? 'Outline' : 'Outlines'}`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                Upload syllabus PDFs, create study series, edit lesson outlines, reschedule Tuesdays, and publish weekly Bible studies.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#E4E4E7] group-hover:text-[#5B0617] group-hover:translate-x-1 transition-all shrink-0" />
          </div>
        )}

        {/* Manage Announcements */}
        {canViewAnnouncements && (
          <div
            onClick={() => navigate('/admin/content')}
            className="group bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 flex items-center gap-4 sm:gap-6 hover:border-[#5B0617] hover:shadow-md transition-all duration-200 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-full bg-[#FFDADA] flex items-center justify-center shrink-0 text-[#5B0617] group-hover:scale-105 transition-transform">
              <Megaphone className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-[#18181B] group-hover:text-[#5B0617] transition-colors">
                  Manage Announcements
                </h3>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold rounded-full" id="publicity-published-badge">
                  {isLoading
                    ? 'Loading...'
                    : announcementsError
                    ? 'Unavailable'
                    : `${publishedCount} Published`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                Draft, schedule, and publish weekly updates, service broadcasts, and congregational notices.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#E4E4E7] group-hover:text-[#5B0617] group-hover:translate-x-1 transition-all shrink-0" />
          </div>
        )}

        {/* Manage Events */}
        {canViewEvents && (
          <div
            onClick={() => navigate('/admin/events')}
            className="group bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 flex items-center gap-4 sm:gap-6 hover:border-[#5B0617] hover:shadow-md transition-all duration-200 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-full bg-[#FFDADA] flex items-center justify-center shrink-0 text-[#5B0617] group-hover:scale-105 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#18181B] group-hover:text-[#5B0617] transition-colors">
                Manage Events
              </h3>
              <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                Update event schedules, program locations, speakers, and promotional banners.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#E4E4E7] group-hover:text-[#5B0617] group-hover:translate-x-1 transition-all shrink-0" />
          </div>
        )}

        {/* Manage Gallery / Media */}
        {canViewMedia && (
          <div
            onClick={() => navigate('/admin/media')}
            className="group bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 flex items-center gap-4 sm:gap-6 hover:border-[#5B0617] hover:shadow-md transition-all duration-200 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-full bg-[#FFDADA] flex items-center justify-center shrink-0 text-[#5B0617] group-hover:scale-105 transition-transform">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#18181B] group-hover:text-[#5B0617] transition-colors">
                Manage Gallery
              </h3>
              <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                Upload and organize photos, event albums, and promotional flyers from recent fellowship gatherings.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#E4E4E7] group-hover:text-[#5B0617] group-hover:translate-x-1 transition-all shrink-0" />
          </div>
        )}

        {/* Edit Website Copy */}
        {canViewWebsite && (
          <div
            onClick={() => navigate('/admin/website-content')}
            className="group bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 flex items-center gap-4 sm:gap-6 hover:border-[#5B0617] hover:shadow-md transition-all duration-200 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-full bg-[#FFDADA] flex items-center justify-center shrink-0 text-[#5B0617] group-hover:scale-105 transition-transform">
              <Globe className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-[#18181B] group-hover:text-[#5B0617] transition-colors">
                  Edit Website Copy &amp; Narrative
                </h3>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold rounded-full flex items-center gap-1">
                  CMS Editor
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#52525B] mt-0.5">
                Edit hero headlines, narratives, core values pillars, and meeting locations on the public website.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-[#E4E4E7] group-hover:text-[#5B0617] group-hover:translate-x-1 transition-all shrink-0" />
          </div>
        )}

      </section>

      {/* Recent Publicity Status Stream */}
      {canViewAnnouncements && (
        <section className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
            <div>
              <h2 className="font-serif font-bold text-base text-[#18181B]">
                Recent Announcement Publications
              </h2>
              <p className="text-xs text-[#52525B]">Live announcement records from the fellowship server</p>
            </div>

            <button
              onClick={() => navigate('/admin/content')}
              className="text-xs font-bold text-[#5B0617] hover:underline"
            >
              View All Content
            </button>
          </div>

          {isLoading ? (
            <div
              id="publicity-announcements-loading"
              className="py-8 flex items-center justify-center gap-2 text-xs text-[#52525B]"
            >
              <Loader2 className="w-4 h-4 animate-spin text-[#5B0617]" />
              <span>Loading live announcements...</span>
            </div>
          ) : announcementsError ? (
            <div className="p-6 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E4E4E7] text-xs text-[#52525B]">
              Live announcements could not be loaded right now. Use Retry above to try again.
            </div>
          ) : recentAnnouncements.length === 0 ? (
            <div
              id="publicity-announcements-empty"
              className="p-6 text-center bg-[#FAF8F5] rounded-xl border border-dashed border-[#E4E4E7] space-y-1.5"
            >
              <Inbox className="w-7 h-7 text-[#5B0617]/70 mx-auto" />
              <p className="text-xs font-bold text-[#18181B]">No announcements published yet</p>
              <p className="text-xs text-[#52525B]">
                Live announcements returned by the backend will appear here once created.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E4E4E7]">
              {recentAnnouncements.map((item) => (
                <div
                  key={item.id}
                  onClick={() =>
                    navigate(item.status === 'Published' ? `/announcements/${item.id}` : '/admin/content')
                  }
                  className="py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#FAF8F5] px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#FAF8F5] border border-[#E4E4E7] flex items-center justify-center text-[#5B0617] shrink-0">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[#18181B] line-clamp-1">{item.title}</h4>
                      <p className="text-[11px] text-[#52525B]">
                        {formatAnnouncementDate(item)} • {item.category || 'General'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isMemberTargetedAnnouncement(item) ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-[#52525B] border border-[#E4E4E7]">
                        <Lock className="w-2.5 h-2.5 shrink-0" />
                        <span>Members only</span>
                      </span>
                    ) : item.isPublic === true ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#5B0617]/8 text-[#5B0617] border border-[#5B0617]/20">
                        <Globe className="w-2.5 h-2.5 shrink-0" />
                        <span>Public website</span>
                      </span>
                    ) : null}
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      item.status === 'Published'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}>
                      {item.status || 'Published'}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#52525B]" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

    </div>
  );
};

