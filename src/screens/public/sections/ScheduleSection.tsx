/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Calendar, Clock, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { EventItem } from '../../../types';
import { eventsService } from '../../../services/events/events.service';
import { formatEventDate, formatEventTime } from '../../../utils/eventDate';
import { useMediaPlacements } from '../../../hooks/useMediaPlacement';
import { ImageWithFallback } from '../../../components/common/ImageWithFallback';
import { MediaAsset } from '../../../types/media';

export interface ScheduleSectionProps {
  thisWeekBackgroundImage?: string;
  thisWeekImageAlt?: string;
}

type ScheduleLoadStatus =
  | 'loading'
  | 'loaded'
  | 'empty'
  | 'unauthenticated'
  | 'error';

const SCHEDULE_PLACEMENT_KEYS = ['public.life.gallery_3'];

const DEFAULT_SPOTLIGHT_IMAGE_ALT =
  "Anglican Students' Fellowship (ASF) FUTA student bowed in earnest prayer";

const CONCEPT_A_EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

const FELLOWSHIP_RHYTHM_ANCHORS = [
  {
    index: '01',
    title: 'Word & Doctrine',
    note: 'Scriptural exposition and interactive Bible study grounded in Anglican heritage.',
  },
  {
    index: '02',
    title: 'Shared Prayer',
    note: 'Intercession for one another, the FUTA campus, and the Church.',
  },
  {
    index: '03',
    title: 'Campus Worship',
    note: 'Gathered praise, liturgy, and student community life across each semester.',
  },
];

function AnglicanCrossMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v18" />
      <path d="M7.5 8.5h9" />
      <circle cx="12" cy="12" r="9.5" />
    </svg>
  );
}

function buildScheduleImageSrc(rawUrl?: string | null): string | undefined {
  if (!rawUrl) return undefined;
  const uploadMarker = '/image/upload/';
  if (rawUrl.includes('res.cloudinary.com') && rawUrl.includes(uploadMarker)) {
    const [prefix, rest] = rawUrl.split(uploadMarker);
    if (rest && !rest.startsWith('f_auto') && !rest.startsWith('w_')) {
      return `${prefix}${uploadMarker}f_auto,q_auto,w_1000,c_limit/${rest}`;
    }
  }
  return rawUrl;
}

function isUnauthenticatedError(reason: unknown): boolean {
  if (!reason || typeof reason !== 'object') return false;
  const err = reason as {
    statusCode?: number;
    status?: number;
    code?: string;
    message?: string;
  };
  return (
    err.statusCode === 401 ||
    err.status === 401 ||
    err.code === 'NO_SESSION' ||
    err.code === 'UNAUTHENTICATED'
  );
}

function selectSpotlightPlacement(
  placements: Record<string, MediaAsset | null>
): MediaAsset | null {
  const asset = placements['public.life.gallery_3'] ?? null;
  return asset?.url ? asset : null;
}

export default function ScheduleSection({
  thisWeekBackgroundImage,
  thisWeekImageAlt,
}: ScheduleSectionProps = {}) {
  const [upcomingEvents, setUpcomingEvents] = useState<EventItem[]>([]);
  const [featuredEvent, setFeaturedEvent] = useState<EventItem | null>(null);
  const [scheduleStatus, setScheduleStatus] = useState<ScheduleLoadStatus>('loading');

  const { placements } = useMediaPlacements(SCHEDULE_PLACEMENT_KEYS);
  const shouldReduceMotion = useReducedMotion();

  const canAnimateInView =
    !shouldReduceMotion &&
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function';

  useEffect(() => {
    let isMounted = true;
    setScheduleStatus('loading');

    Promise.allSettled([
      eventsService.getUpcomingEvents({ publicOnly: true }),
      Promise.resolve(null),
    ])
      .then(([eventsRes, featuredRes]) => {
        if (!isMounted) return;

        const activeUpcoming =
          eventsRes.status === 'fulfilled'
            ? eventsRes.value.filter((event) => event.status !== 'Cancelled')
            : [];

        const activeFeatured =
          featuredRes.status === 'fulfilled' &&
          featuredRes.value &&
          featuredRes.value.status !== 'Cancelled'
            ? featuredRes.value
            : null;

        setUpcomingEvents(activeUpcoming);
        setFeaturedEvent(activeFeatured);

        if (activeUpcoming.length > 0 || activeFeatured !== null) {
          setScheduleStatus('loaded');
          return;
        }

        const eventsRejected = eventsRes.status === 'rejected';
        const featuredRejected = featuredRes.status === 'rejected';

        if (
          (eventsRejected && isUnauthenticatedError(eventsRes.reason)) ||
          (featuredRejected && isUnauthenticatedError(featuredRes.reason))
        ) {
          setScheduleStatus('unauthenticated');
          return;
        }

        if (eventsRejected || featuredRejected) {
          setScheduleStatus('error');
          return;
        }

        setScheduleStatus('empty');
      })
      .catch(() => {
        if (!isMounted) return;
        setUpcomingEvents([]);
        setFeaturedEvent(null);
        setScheduleStatus('error');
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLifeLinkClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    const lifeEl =
      document.querySelector('[data-section-id="life"]') ||
      document.getElementById('life');
    if (lifeEl) {
      event.preventDefault();
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      lifeEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }, []);

  // Public programme lists do not define an implicit featured event.
  // Only an explicitly resolved backend featured event may appear in the spotlight.
  const spotlightEvent = featuredEvent;

  const placementAsset = selectSpotlightPlacement(placements);
  const eventImageRaw = spotlightEvent?.imageUrl || spotlightEvent?.image;
  const rawBackgroundImage =
    thisWeekBackgroundImage || eventImageRaw || placementAsset?.url;
  const activeBackgroundImage = buildScheduleImageSrc(rawBackgroundImage);

  const resolvedSpotlightAlt = thisWeekImageAlt?.trim()
    ? thisWeekImageAlt.trim()
    : eventImageRaw && spotlightEvent
      ? `${spotlightEvent.title} gathering at ASF FUTA`
      : placementAsset?.altText?.trim() || DEFAULT_SPOTLIGHT_IMAGE_ALT;

  const isFeaturedFromPlacement =
    !thisWeekBackgroundImage && !eventImageRaw && Boolean(placementAsset?.url);

  const visibleEvents = upcomingEvents.slice(0, 4);

  return (
    <section
      id="schedule"
      data-section-id="schedule"
      data-schedule-state={scheduleStatus}
      aria-labelledby="schedule-heading"
      className="scroll-mt-20 bg-[#FDFBF9] text-[#242326] border-t border-[#E8E2DC] pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-24 lg:pb-24 relative overflow-x-clip"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Top Editorial Register Bar */}
        <div className="pb-4 mb-8 sm:mb-10 lg:mb-12 border-b border-[#E8E2DC] flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[#B99A68]" aria-hidden="true" />
            <p
              data-testid="schedule-editorial-label"
              className="font-mono tabular-nums text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.2em] text-[#5B0617]"
            >
              02 · OUR RHYTHM
            </p>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#77716D]">
            Weekly Gatherings · FUTA Campus
          </p>
        </div>

        {/* Asymmetrical Editorial Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Editorial Intro + Weekly Gatherings / State Handling */}
          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.42, ease: CONCEPT_A_EASE }}
            className="lg:col-span-7 flex flex-col gap-8 sm:gap-10"
          >
            <div className="flex flex-col gap-4 sm:gap-5">
              <h2
                id="schedule-heading"
                className="font-sans font-bold text-[34px] sm:text-[40px] md:text-[44px] lg:text-[50px] text-[#242326] leading-[1.06] tracking-[-0.03em]"
                style={{ textWrap: 'balance' }}
              >
                A Week at ASF
              </h2>

              <div className="flex items-center gap-2" aria-hidden="true">
                <span className="h-[2px] w-12 bg-[#5B0617]" />
                <span className="h-[2px] w-4 bg-[#B99A68]" />
              </div>

              <p className="font-body-reading text-[16px] sm:text-[18px] text-[#242326]/85 leading-[1.65] max-w-[54ch]">
                Every gathering has its own rhythm, but they all point us back to Christ.
              </p>
            </div>

            {scheduleStatus === 'loading' && (
              <div
                data-testid="schedule-loading"
                role="status"
                aria-live="polite"
                className="border-t border-b border-[#D5CEC7] divide-y divide-[#E8E2DC]"
              >
                <div className="py-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5B0617]">
                    Loading fellowship schedule...
                  </p>
                </div>
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 animate-pulse"
                    aria-hidden="true"
                  >
                    <div className="sm:col-span-4 space-y-2">
                      <div className="h-3 w-28 bg-[#E8E2DC]" />
                      <div className="h-3 w-20 bg-[#F3E8EA]" />
                    </div>
                    <div className="sm:col-span-8 space-y-2.5">
                      <div className="h-5 w-3/4 bg-[#E8E2DC]" />
                      <div className="h-3.5 w-1/2 bg-[#F3E8EA]" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {scheduleStatus === 'loaded' && visibleEvents.length > 0 && (
              <ul
                data-testid="schedule-events-list"
                className="border-t border-b border-[#D5CEC7] divide-y divide-[#E8E2DC]"
              >
                {visibleEvents.map((gathering) => {
                  const formattedDate = formatEventDate(gathering.startTime);
                  const displayTime = formatEventTime(
                    gathering.startTime,
                    gathering.endTime
                  );
                  const verifiedLocation = (
                    gathering.location ||
                    gathering.venue ||
                    ''
                  ).trim();
                  const metaSegments = [gathering.category, gathering.mode].filter(
                    Boolean
                  );

                  return (
                    <li
                      key={gathering.id}
                      data-testid={`schedule-event-${gathering.id}`}
                      className="py-6 sm:py-7 lg:hover:bg-[#F3E8EA]/35 transition-colors duration-200"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start">
                        <div className="sm:col-span-4 flex flex-col gap-1.5">
                          <span className="font-mono tabular-nums text-[12px] font-semibold uppercase tracking-[0.14em] text-[#5B0617]">
                            {formattedDate || gathering.category}
                          </span>
                          {displayTime && (
                            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[13px] text-[#242326]/85">
                              <Clock
                                className="w-3.5 h-3.5 text-[#B99A68] shrink-0"
                                aria-hidden="true"
                              />
                              <span>{displayTime}</span>
                            </span>
                          )}
                          {metaSegments.length > 0 && (
                            <p className="font-sans text-[12px] text-[#77716D] pt-0.5">
                              {metaSegments.join(' · ')}
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-8 flex flex-col gap-2">
                          <h3 className="font-sans font-bold text-[19px] sm:text-[21px] text-[#242326] tracking-[-0.015em] leading-[1.25]">
                            {gathering.title}
                          </h3>

                          {gathering.theme && (
                            <p className="font-body-reading italic text-[14px] text-[#5B0617]">
                              Theme: &ldquo;{gathering.theme}&rdquo;
                            </p>
                          )}

                          {gathering.description && (
                            <p className="font-sans text-[14px] sm:text-[15px] text-[#242326]/80 leading-[1.6] line-clamp-2">
                              {gathering.description}
                            </p>
                          )}

                          {verifiedLocation && (
                            <div className="pt-1 flex items-center gap-1.5 font-sans text-[13px] text-[#77716D] font-medium">
                              <MapPin
                                className="w-3.5 h-3.5 text-[#B99A68] shrink-0"
                                aria-hidden="true"
                              />
                              <span>{verifiedLocation}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {scheduleStatus === 'loaded' && visibleEvents.length > 0 && (
              <a
                href="/events"
                data-testid="schedule-events-link"
                className="group inline-flex items-center gap-2.5 min-h-[44px] font-sans text-[14px] font-semibold text-[#5B0617] hover:text-[#430411] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
              >
                <span>View full semester schedule</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </a>
            )}

            {scheduleStatus === 'loaded' &&
              visibleEvents.length === 0 &&
              spotlightEvent && (
                <div
                  data-testid="schedule-spotlight-only-note"
                  className="border-t border-b border-[#D5CEC7] py-8 sm:py-10 space-y-2.5"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617]">
                    Highlighted Gathering
                  </p>
                  <h3 className="font-body-reading font-semibold text-[22px] sm:text-[25px] text-[#242326]">
                    {spotlightEvent.title} is featured for this week
                  </h3>
                  <p className="font-sans text-[15px] text-[#77716D] leading-[1.65] max-w-[52ch]">
                    Additional weekly listings will appear here as soon as they are published to the timetable.
                  </p>
                </div>
              )}

            {scheduleStatus === 'empty' && (
              <div
                data-testid="schedule-empty"
                className="border-t border-b border-[#D5CEC7] py-8 sm:py-10 space-y-3"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617]">
                  Timetable Notice
                </p>
                <h3 className="font-body-reading font-semibold text-[22px] sm:text-[25px] text-[#242326] leading-[1.25]">
                  No fellowship gatherings published yet
                </h3>
                <p className="font-sans text-[15px] text-[#77716D] leading-[1.65] max-w-[52ch]">
                  Published gatherings will appear here once the semester timetable is released by the fellowship secretariat.
                </p>
              </div>
            )}

            {scheduleStatus === 'unauthenticated' && (
              <div
                data-testid="schedule-unauthenticated"
                className="border-t border-b border-[#D5CEC7] py-8 sm:py-10"
              >
                <div className="space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617]">
                    Fellowship Rhythm · Public Overview
                  </p>
                  <h3 className="font-body-reading font-semibold text-[23px] sm:text-[26px] text-[#242326] leading-[1.25]">
                    Live schedule details are hosted inside the member portal
                  </h3>
                  <p className="font-sans text-[15px] sm:text-[16px] text-[#242326]/80 leading-[1.7] max-w-[56ch]">
                    Specific meeting times and venue updates are not listed on this public overview. Across every semester at FUTA, our fellowship life continues around three shared commitments.
                  </p>
                </div>

                <div className="mt-7 pt-6 border-t border-[#E8E2DC] grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {FELLOWSHIP_RHYTHM_ANCHORS.map((anchor) => (
                    <div key={anchor.index} className="space-y-1.5">
                      <span className="font-mono tabular-nums text-[11px] font-semibold tracking-[0.16em] text-[#5B0617]">
                        {anchor.index}
                      </span>
                      <h4 className="font-sans text-[15px] font-bold text-[#242326] tracking-[-0.01em]">
                        {anchor.title}
                      </h4>
                      <p className="font-sans text-[13.5px] text-[#77716D] leading-[1.55]">
                        {anchor.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {scheduleStatus === 'error' && (
              <div
                data-testid="schedule-error"
                role="status"
                className="border-t border-b border-[#D5CEC7] py-8 sm:py-10 space-y-3"
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617]">
                  Schedule Unavailable
                </p>
                <h3 className="font-body-reading font-semibold text-[22px] sm:text-[25px] text-[#242326] leading-[1.25]">
                  Unable to load the fellowship schedule right now
                </h3>
                <p className="font-sans text-[15px] text-[#77716D] leading-[1.65] max-w-[52ch]">
                  The programme timetable could not be retrieved at this moment. Please refresh the page or check back shortly.
                </p>
              </div>
            )}
          </motion.div>

          {/* Right Column: Photography-Led Deep Maroon Editorial Spotlight Panel */}
          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 14 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.48, delay: 0.05, ease: CONCEPT_A_EASE }}
            className="lg:col-span-5 lg:sticky lg:top-24"
          >
            <div className="rounded-[4px] overflow-hidden border border-[#430411] bg-[#430411] text-[#FFFFFF]">
              {/* Dedicated Photography Frame */}
              {activeBackgroundImage ? (
                <div
                  data-testid="schedule-spotlight-photo"
                  data-placement-key={
                    isFeaturedFromPlacement ? 'public.life.gallery_3' : undefined
                  }
                  className="relative aspect-[16/10] w-full overflow-hidden bg-[#5B0617]"
                >
                  <ImageWithFallback
                    src={activeBackgroundImage}
                    fallbackType="worship"
                    preset="card"
                    aspectRatio=""
                    alt={resolvedSpotlightAlt}
                    style={{ objectPosition: '50% 25%' }}
                    className="w-full h-full block"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#430411] via-[#430411]/35 to-transparent"
                    aria-hidden="true"
                  />
                </div>
              ) : (
                <div
                  data-testid="schedule-spotlight-fallback"
                  className="relative aspect-[16/9] w-full bg-gradient-to-br from-[#5B0617] to-[#430411] p-6 flex flex-col justify-between border-b border-[#FFFFFF]/10"
                >
                  <div
                    className="pointer-events-none absolute inset-3 border border-[#B99A68]/30 rounded-[2px]"
                    aria-hidden="true"
                  />
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#F3E8EA]/80">
                      ASF · FUTA Sanctuary
                    </span>
                    <AnglicanCrossMark className="w-4 h-4 text-[#B99A68]" />
                  </div>
                  <p className="relative z-10 font-body-reading italic text-[19px] text-[#FFFFFF]/95 max-w-[26ch]">
                    Gathered in Christ across every week of campus life.
                  </p>
                </div>
              )}

              {/* Deep Maroon Editorial Content */}
              <div className="px-6 py-7 sm:px-8 sm:py-8 flex flex-col gap-6">
                <div className="flex items-center gap-3">
                  <span className="h-px w-5 bg-[#B99A68]" aria-hidden="true" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B99A68]">
                    This Week at ASF
                  </span>
                </div>

                {scheduleStatus === 'loading' && (
                  <div className="space-y-3" data-testid="schedule-spotlight-loading">
                    <h3 className="font-body-reading font-semibold text-[22px] text-[#FFFFFF] leading-[1.25]">
                      Preparing This Week&apos;s Spotlight
                    </h3>
                    <p className="font-sans text-[14px] text-[#F3E8EA]/80 leading-[1.65]">
                      Checking for the highlighted fellowship gathering.
                    </p>
                  </div>
                )}

                {scheduleStatus === 'loaded' && spotlightEvent && (
                  <div className="flex flex-col gap-5" data-testid="schedule-spotlight-event">
                    <div className="space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F3E8EA]/75">
                        Up Next · {spotlightEvent.category}
                      </p>
                      <h3 className="font-sans font-bold text-[22px] sm:text-[24px] text-[#FFFFFF] leading-[1.2] tracking-[-0.02em]">
                        {spotlightEvent.title}
                      </h3>
                      {spotlightEvent.theme && (
                        <p className="font-body-reading italic text-[15px] text-[#F3E8EA]/90">
                          &ldquo;{spotlightEvent.theme}&rdquo;
                        </p>
                      )}
                      {spotlightEvent.description && (
                        <p className="font-sans text-[14px] text-[#F3E8EA]/80 leading-[1.65] line-clamp-3 pt-1">
                          {spotlightEvent.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#FFFFFF]/15 space-y-2.5 font-sans text-[14px] text-[#F3E8EA]">
                      {(formatEventDate(spotlightEvent.startTime) ||
                        formatEventTime(
                          spotlightEvent.startTime,
                          spotlightEvent.endTime
                        )) && (
                        <div className="flex items-start gap-2.5">
                          <Calendar
                            className="w-4 h-4 text-[#B99A68] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {[
                              formatEventDate(spotlightEvent.startTime),
                              formatEventTime(
                                spotlightEvent.startTime,
                                spotlightEvent.endTime
                              ),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </div>
                      )}

                      {(spotlightEvent.location || spotlightEvent.venue) && (
                        <div className="flex items-start gap-2.5">
                          <MapPin
                            className="w-4 h-4 text-[#B99A68] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            {spotlightEvent.location || spotlightEvent.venue}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-5 border-t border-[#FFFFFF]/15">
                      <a
                        href="/events"
                        data-testid="schedule-events-link"
                        className="group inline-flex items-center gap-2.5 min-h-[44px] py-2 font-sans text-[14px] font-semibold text-[#FFFFFF] hover:text-[#F3E8EA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
                      >
                        <span>View full semester schedule</span>
                        <ArrowRight
                          className={
                            shouldReduceMotion
                              ? 'w-4 h-4 text-[#B99A68]'
                              : 'w-4 h-4 text-[#B99A68] transition-transform duration-150 group-hover:translate-x-0.5'
                          }
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </div>
                )}

                {scheduleStatus === 'empty' && (
                  <div className="flex flex-col gap-5" data-testid="schedule-spotlight-empty">
                    <div className="space-y-2">
                      <h3 className="font-body-reading font-semibold text-[22px] sm:text-[24px] text-[#FFFFFF] leading-[1.25]">
                        No Featured Gathering Listed
                      </h3>
                      <p className="font-sans text-[14px] text-[#F3E8EA]/80 leading-[1.65]">
                        When the fellowship secretariat highlights a gathering for the week, it will appear here.
                      </p>
                    </div>

                    <div className="pt-5 border-t border-[#FFFFFF]/15">
                      <a
                        href="/events"
                        data-testid="schedule-events-link"
                        className="group inline-flex items-center gap-2.5 min-h-[44px] py-2 font-sans text-[14px] font-semibold text-[#FFFFFF] hover:text-[#F3E8EA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
                      >
                        <span>View full semester schedule</span>
                        <ArrowRight
                          className={
                            shouldReduceMotion
                              ? 'w-4 h-4 text-[#B99A68]'
                              : 'w-4 h-4 text-[#B99A68] transition-transform duration-150 group-hover:translate-x-0.5'
                          }
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </div>
                )}

                {scheduleStatus === 'unauthenticated' && (
                  <div
                    className="flex flex-col gap-5"
                    data-testid="schedule-spotlight-unauthenticated"
                  >
                    <div className="space-y-2">
                      <h3 className="font-body-reading font-semibold text-[22px] sm:text-[24px] text-[#FFFFFF] leading-[1.25]">
                        Fellowship in Every Season
                      </h3>
                      <p className="font-sans text-[14px] sm:text-[15px] text-[#F3E8EA]/85 leading-[1.65]">
                        Weekly programme schedules are available inside the member portal. Continue below to see everyday student life across ASF FUTA.
                      </p>
                    </div>

                    <div className="pt-5 border-t border-[#FFFFFF]/15">
                      <a
                        href="#life"
                        onClick={handleLifeLinkClick}
                        data-testid="schedule-life-link"
                        className="group inline-flex items-center gap-2.5 min-h-[44px] py-2 font-sans text-[14px] font-semibold text-[#FFFFFF] hover:text-[#F3E8EA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
                      >
                        <span>Explore Life at ASF</span>
                        <ArrowRight
                          className={
                            shouldReduceMotion
                              ? 'w-4 h-4 text-[#B99A68]'
                              : 'w-4 h-4 text-[#B99A68] transition-transform duration-150 group-hover:translate-x-0.5'
                          }
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </div>
                )}

                {scheduleStatus === 'error' && (
                  <div className="flex flex-col gap-4" data-testid="schedule-spotlight-error">
                    <h3 className="font-body-reading font-semibold text-[22px] text-[#FFFFFF] leading-[1.25]">
                      Spotlight Temporarily Unavailable
                    </h3>
                    <p className="font-sans text-[14px] text-[#F3E8EA]/80 leading-[1.65]">
                      Featured gathering details could not be loaded right now.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
