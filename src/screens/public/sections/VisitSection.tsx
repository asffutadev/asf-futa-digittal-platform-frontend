/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, MapPin, Plus } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useWebsiteCopy } from '../../../hooks/useWebsiteCopy';
import { VisitSectionCopy } from '../../../types/websiteCopy';
import { useMediaPlacements } from '../../../hooks/useMediaPlacement';
import { ImageWithFallback } from '../../../components/common/ImageWithFallback';
import { MediaAsset } from '../../../types/media';

interface VisitSectionProps {
  visitContent?: VisitSectionCopy;
}

const CONCEPT_A_EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

const VISIT_PLACEMENT_KEY = 'public.visit.photo';

const DEFAULT_VISIT_IMAGE_ALT =
  "Anglican Students' Fellowship (ASF) FUTA welcoming students to fellowship";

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

function buildVisitImageSrc(rawUrl?: string | null): string | undefined {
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

function selectVisitPhoto(
  placements: Record<string, MediaAsset | null>
): MediaAsset | null {
  const asset = placements[VISIT_PLACEMENT_KEY] ?? null;
  return asset?.url ? asset : null;
}

export default function VisitSection({ visitContent }: VisitSectionProps = {}) {
  const { visit: fallbackVisit } = useWebsiteCopy();
  const visit = visitContent ?? fallbackVisit;
  const { placements } = useMediaPlacements([VISIT_PLACEMENT_KEY]);
  const shouldReduceMotion = useReducedMotion();
  const faqBaseId = useId();
  const [openFaqId, setOpenFaqId] = useState<string | null>('background');
  const faqButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const canAnimateInView =
    !shouldReduceMotion &&
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function';

  const visitPhotoAsset = selectVisitPhoto(placements);
  const optimizedImageUrl = buildVisitImageSrc(visitPhotoAsset?.url);
  const imageAlt = visitPhotoAsset?.altText?.trim() || DEFAULT_VISIT_IMAGE_ALT;

  const introParagraphs = (visit?.introText ?? '')
    .split('\n')
    .filter((p) => p.trim().length > 0);

  const rawVenue = visit?.serviceVenue?.trim();
  const isVenueUnconfirmed =
    !rawVenue ||
    rawVenue.toUpperCase() === 'TBD' ||
    rawVenue.toUpperCase().includes('TBD (OFFICIAL VENUE)');

  const rawTime = visit?.serviceTime?.trim();
  const isTimeAvailable = Boolean(rawTime);

  const steps = [
    {
      number: '01',
      title: visit?.step1Title ?? '',
      desc: visit?.step1Desc ?? '',
    },
    {
      number: '02',
      title: visit?.step2Title ?? '',
      desc: visit?.step2Desc ?? '',
    },
    {
      number: '03',
      title: visit?.step3Title ?? '',
      desc: visit?.step3Desc ?? '',
    },
  ];

  const visitorFaqs = useMemo(() => {
    const gatheringLabel = visit?.mainGatheringName?.trim() || 'Sunday Worship Service';
    const locationLabel = visit?.locationName?.trim() || 'Federal University of Technology, Akure';
    const timeLabel = isTimeAvailable ? rawTime : 'our scheduled service time';
    const venueNote = isVenueUnconfirmed
      ? 'The confirmed campus venue is shared directly through fellowship channels — please reach out via our official channels in the footer before arriving.'
      : `We currently meet at ${rawVenue} (${locationLabel}).`;

    return [
      {
        id: 'background',
        index: '01',
        question: 'Do I need to be an Anglican or know anyone before coming?',
        answer:
          'Not at all. Freshers, returning students, Anglicans, and students from every Christian background are welcome to walk in without an invitation or prior acquaintance.',
      },
      {
        id: 'gathering-details',
        index: '02',
        question: `When and where does ${gatheringLabel} hold?`,
        answer: `${gatheringLabel} holds at ${timeLabel} on ${locationLabel}. ${venueNote}`,
      },
      {
        id: 'weekly-schedule',
        index: '03',
        question: 'How can I stay updated on weekly gatherings and announcements?',
        answer:
          'Detailed weekly fellowship timetables, Bible study programmes, and official announcements are hosted inside the Member Portal.',
        actionHref: '/portal',
        actionLabel: 'Open Member Portal',
      },
      {
        id: 'reach-fellowship',
        index: '04',
        question: 'How can I reach the fellowship ahead of Sunday?',
        answer:
          'You can connect ahead of time through our verified WhatsApp, Telegram, Instagram, Facebook, or YouTube channels listed below.',
        actionHref: '#public-footer',
        actionLabel: 'View Fellowship Channels',
      },
    ];
  }, [
    visit?.mainGatheringName,
    visit?.locationName,
    isTimeAvailable,
    rawTime,
    isVenueUnconfirmed,
    rawVenue,
  ]);

  const handleFaqKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      const count = visitorFaqs.length;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        faqButtonRefs.current[(index + 1) % count]?.focus();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        faqButtonRefs.current[(index - 1 + count) % count]?.focus();
      } else if (event.key === 'Home') {
        event.preventDefault();
        faqButtonRefs.current[0]?.focus();
      } else if (event.key === 'End') {
        event.preventDefault();
        faqButtonRefs.current[count - 1]?.focus();
      }
    },
    [visitorFaqs.length]
  );

  const handleFooterAnchorClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      if (!href.startsWith('#')) return;
      const target = document.getElementById(href.slice(1));
      if (target) {
        event.preventDefault();
        const prefersReducedMotion =
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    },
    []
  );

  return (
    <section
      id="visit"
      data-section-id="visit"
      aria-labelledby="visit-heading"
      className="scroll-mt-20 bg-[#FDFBF9] text-[#242326] border-t border-[#E8E2DC] pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-24 lg:pb-24 relative overflow-x-clip"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Top Editorial Register Bar */}
        <div className="pb-4 mb-8 sm:mb-10 lg:mb-12 border-b border-[#E8E2DC] flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[#B99A68]" aria-hidden="true" />
            <p
              data-testid="visit-editorial-label"
              className="font-mono tabular-nums text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.2em] text-[#5B0617]"
            >
              04 · YOUR FIRST VISIT
            </p>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#77716D]">
            Come As You Are · FUTA Campus
          </p>
        </div>

        {/* Asymmetrical Editorial Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Column: Welcome Story & 3-Step Guidance */}
          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.42, ease: CONCEPT_A_EASE }}
            className="lg:col-span-7 flex flex-col gap-10"
          >
            <div className="flex flex-col gap-4 sm:gap-5">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617] font-medium">
                First Time at ASF?
              </span>

              <h2
                id="visit-heading"
                className="font-sans font-bold text-[34px] sm:text-[40px] md:text-[44px] lg:text-[50px] text-[#242326] leading-[1.06] tracking-[-0.03em]"
                style={{ textWrap: 'balance' }}
              >
                {visit?.headline ?? ''}
              </h2>

              <div className="flex items-center gap-2" aria-hidden="true">
                <span className="h-[2px] w-12 bg-[#5B0617]" />
                <span className="h-[2px] w-4 bg-[#B99A68]" />
              </div>

              <p className="font-body-reading italic text-[19px] sm:text-[22px] text-[#430411] leading-[1.35] max-w-[50ch]">
                {visit?.subheading ?? ''}
              </p>

              <div className="font-sans text-[15px] sm:text-[16px] text-[#242326]/85 leading-[1.7] space-y-3.5 max-w-[52ch]">
                {introParagraphs.map((paragraph, index) => {
                  const isLast = index === introParagraphs.length - 1;
                  return (
                    <p
                      key={index}
                      className={
                        isLast
                          ? 'font-bold text-[#242326] text-[17px] sm:text-[18px] pt-1'
                          : ''
                      }
                    >
                      {paragraph}
                    </p>
                  );
                })}
              </div>
            </div>

            {/* Hairline 3-Step Visitor Sequence */}
            <div className="border-t border-[#D5CEC7] pt-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617] mb-6">
                What to Expect When You Arrive
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
                {steps.map((step) => (
                  <div key={step.number} className="flex flex-col gap-2">
                    <span className="font-mono tabular-nums text-[13px] font-semibold tracking-[0.16em] text-[#5B0617]">
                      {step.number}
                    </span>
                    <h3 className="font-sans font-bold text-[17px] text-[#242326] tracking-[-0.01em]">
                      {step.title}
                    </h3>
                    <p className="font-sans text-[13.5px] text-[#77716D] leading-[1.55]">
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <p className="font-body-reading text-[22px] sm:text-[24px] text-[#5B0617] italic">
                Come as you are.
              </p>
            </div>
          </motion.div>

          {/* Right Column: Practical Service Details & Photography */}
          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 14 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.48, delay: 0.05, ease: CONCEPT_A_EASE }}
            className="lg:col-span-5 flex flex-col gap-6"
          >
            {/* Practical Information Card */}
            <div
              data-testid="visit-practical-card"
              className="rounded-[4px] border border-[#D5CEC7] border-t-2 border-t-[#5B0617] bg-[#FFFFFF] p-7 sm:p-9 shadow-xs relative overflow-hidden"
            >

              <div className="space-y-3 mb-8">
                <div className="flex items-center gap-3">
                  <span className="h-px w-5 bg-[#B99A68]" aria-hidden="true" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617]">
                    Gathering Details
                  </span>
                </div>

                <h3 className="font-body-reading font-semibold text-[26px] sm:text-[28px] text-[#242326] leading-[1.18] tracking-[-0.015em]">
                  {visit?.visitHeadline ?? ''}
                </h3>

                <p className="font-sans text-[14.5px] text-[#242326]/80 leading-[1.65]">
                  {visit?.visitSubheading ?? ''}
                </p>
              </div>

              {/* Hairline Divider List of Verified Facts */}
              <div className="border-t border-[#E8E2DC] divide-y divide-[#E8E2DC] space-y-4 pt-2">
                <div className="pt-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#77716D]">
                      Location
                    </p>
                    <p
                      data-testid="visit-location-name"
                      className="font-sans font-medium text-[15px] text-[#242326] flex items-center gap-2 mt-1"
                    >
                      <MapPin className="w-4 h-4 text-[#5B0617] shrink-0" aria-hidden="true" />
                      <span>{visit?.locationName ?? ''}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#77716D]">
                      Main Gathering
                    </p>
                    <p
                      data-testid="visit-gathering-name"
                      className="font-sans font-medium text-[15px] text-[#242326] mt-1"
                    >
                      {visit?.mainGatheringName ?? ''}
                    </p>
                  </div>
                </div>

                <div className="pt-4 grid grid-cols-2 gap-4">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#77716D]">
                      Time
                    </p>
                    <p
                      data-testid="visit-service-time"
                      className="font-sans font-medium text-[15px] text-[#242326] mt-1 tabular-nums"
                    >
                      {isTimeAvailable ? rawTime : 'Time to be announced'}
                    </p>
                  </div>

                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#77716D]">
                      Venue
                    </p>
                    <p
                      data-testid="visit-service-venue"
                      className="font-sans font-medium text-[14.5px] text-[#242326] mt-1 italic"
                    >
                      {isVenueUnconfirmed
                        ? 'Please contact fellowship for confirmed venue'
                        : rawVenue}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Optional CMS Media Placement Frame */}
            {optimizedImageUrl ? (
              <figure
                data-testid="visit-photo-frame"
                data-placement-key={VISIT_PLACEMENT_KEY}
                className="rounded-[4px] overflow-hidden border border-[#D5CEC7] bg-[#F3E8EA]"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <ImageWithFallback
                    src={optimizedImageUrl}
                    fallbackType="worship"
                    preset="card"
                    aspectRatio=""
                    alt={imageAlt}
                    style={{ objectPosition: '50% 25%' }}
                    className={
                      shouldReduceMotion
                        ? 'w-full h-full block'
                        : 'w-full h-full block transition-transform duration-700 ease-out lg:group-hover:scale-[1.02]'
                    }
                  />
                </div>
                <figcaption className="px-4 py-3 border-t border-[#E8E2DC] bg-[#FFFFFF] flex items-center justify-between gap-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#77716D]">
                    ASF FUTA · Welcome
                  </span>
                  <span className="w-1.5 h-1.5 bg-[#5B0617] shrink-0" aria-hidden="true" />
                </figcaption>
              </figure>
            ) : (
              <div
                data-testid="visit-photo-fallback"
                className="rounded-[4px] border border-[#D5CEC7] bg-[#F3E8EA] p-6 sm:p-7 flex flex-col justify-between gap-4 relative overflow-hidden min-h-[180px]"
              >
                <div
                  className="pointer-events-none absolute inset-3 border border-[#B99A68]/35 rounded-[2px]"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#5B0617] font-medium">
                    Church of Nigeria · Anglican Communion
                  </span>
                  <AnglicanCrossMark className="w-4 h-4 text-[#B99A68] shrink-0" />
                </div>
                <p className="relative z-10 font-body-reading italic text-[18px] text-[#430411] leading-[1.35]">
                  You are welcome to come and experience fellowship with us.
                </p>
                <div className="relative z-10 flex items-center justify-between border-t border-[#D5CEC7] pt-2.5">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#5E5854]">
                    FUTA Campus Community
                  </span>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#5B0617] font-medium">
                    All Are Welcome
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* First-Time Visitor Q&A Editorial Accordion (Adapted from 21st.dev accessible accordion pattern) */}
        <motion.div
          data-testid="visit-faq-section"
          initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
          whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.44, ease: CONCEPT_A_EASE }}
          className="mt-14 pt-10 sm:mt-16 sm:pt-14 border-t border-[#D5CEC7]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-3">
                <span className="h-px w-5 bg-[#B99A68]" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617] font-medium">
                  Visitor Guide
                </span>
              </div>
              <h3 className="font-body-reading font-semibold text-[26px] sm:text-[30px] text-[#242326] leading-[1.16] tracking-[-0.015em]">
                Common questions before Sunday.
              </h3>
              <p className="font-sans text-[14.5px] text-[#5E5854] leading-[1.65] max-w-[38ch]">
                Clear answers for freshers, returning students, and anyone visiting ASF FUTA for the first time.
              </p>
            </div>

            <div className="lg:col-span-8">
              <ul
                aria-label="First-time visitor questions"
                className="border-t border-b border-[#D5CEC7] divide-y divide-[#D5CEC7] bg-[#FFFFFF]"
              >
                {visitorFaqs.map((item, idx) => {
                  const isOpen = openFaqId === item.id;
                  const buttonId = `${faqBaseId}-btn-${item.id}`;
                  const panelId = `${faqBaseId}-panel-${item.id}`;

                  return (
                    <li
                      key={item.id}
                      data-testid={`visit-faq-item-${item.id}`}
                      className={`transition-colors duration-200 ${
                        isOpen ? 'bg-[#F3E8EA]/35' : 'bg-[#FFFFFF] hover:bg-[#FDFBF9]'
                      }`}
                    >
                      <h4>
                        <button
                          ref={(el) => {
                            faqButtonRefs.current[idx] = el;
                          }}
                          id={buttonId}
                          type="button"
                          data-testid={`visit-faq-trigger-${item.id}`}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                          onKeyDown={(e) => handleFaqKeyDown(e, idx)}
                          className="w-full min-h-[58px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5B0617]"
                        >
                          <div className="flex items-baseline gap-4 min-w-0">
                            <span className="font-mono tabular-nums text-[12px] font-semibold tracking-[0.14em] text-[#5B0617] shrink-0">
                              {item.index}
                            </span>
                            <span className="font-sans font-semibold text-[15.5px] sm:text-[16.5px] text-[#242326] leading-[1.35]">
                              {item.question}
                            </span>
                          </div>
                          <span
                            className={`w-7 h-7 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors ${
                              isOpen
                                ? 'bg-[#5B0617] border-[#5B0617] text-[#FFFFFF]'
                                : 'bg-[#FDFBF9] border-[#D5CEC7] text-[#5B0617]'
                            }`}
                            aria-hidden="true"
                          >
                            <Plus
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                isOpen ? 'rotate-45' : 'rotate-0'
                              }`}
                            />
                          </span>
                        </button>
                      </h4>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={panelId}
                            role="region"
                            aria-labelledby={buttonId}
                            data-testid={`visit-faq-panel-${item.id}`}
                            initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={shouldReduceMotion ? undefined : { height: 0, opacity: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: CONCEPT_A_EASE }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 sm:px-6 pb-5 pt-0.5 pl-[calc(1.25rem+2.25rem)] sm:pl-[calc(1.5rem+2.25rem)] space-y-3">
                              <p className="font-sans text-[14.5px] text-[#242326]/85 leading-[1.68] max-w-[62ch]">
                                {item.answer}
                              </p>
                              {item.actionHref && item.actionLabel && (
                                <a
                                  href={item.actionHref}
                                  onClick={(e) => handleFooterAnchorClick(e, item.actionHref!)}
                                  className="inline-flex items-center gap-2 font-sans text-[13.5px] font-semibold text-[#5B0617] hover:text-[#430411] underline underline-offset-4 decoration-[#B99A68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5B0617]"
                                >
                                  <span>{item.actionLabel}</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
