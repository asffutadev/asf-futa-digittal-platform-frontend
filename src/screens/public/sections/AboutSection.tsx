/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useState } from 'react';
import { ArrowRight, BookOpen, Music, Users } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useWebsiteCopy } from '../../../hooks/useWebsiteCopy';
import { AboutSectionCopy } from '../../../types/websiteCopy';
import { useMediaPlacements } from '../../../hooks/useMediaPlacement';
import { ImageWithFallback } from '../../../components/common/ImageWithFallback';
import { MediaAsset } from '../../../types/media';
import { BRAND_CONFIG } from '../../../config/brand.config';

function PrayIcon({ className = 'w-[18px] h-[18px]' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4.5v11.5" />
      <path d="M12 4.5c-1.8 2.4-4 5.2-4.5 8.5-.3 1.7.7 3 2.3 3H12" />
      <path d="M12 4.5c1.8 2.4 4 5.2 4.5 8.5.3 1.7-.7 3-2.3 3H12" />
      <path d="M7.5 16l-2.5 3.5" />
      <path d="M16.5 16l2.5 3.5" />
    </svg>
  );
}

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

const ABOUT_PLACEMENT_KEYS = ['public.about.community_photo'];

const DEFAULT_ABOUT_IMAGE_ALT =
  "Anglican Students' Fellowship (ASF) FUTA students gathered in fellowship on campus";

const CONCEPT_A_EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

function buildAboutImageSrc(rawUrl?: string | null): string | undefined {
  if (!rawUrl) return undefined;
  const uploadMarker = '/image/upload/';
  if (rawUrl.includes('res.cloudinary.com') && rawUrl.includes(uploadMarker)) {
    const [prefix, rest] = rawUrl.split(uploadMarker);
    if (rest && !rest.startsWith('f_auto') && !rest.startsWith('w_')) {
      return `${prefix}${uploadMarker}f_auto,q_auto,w_1200,c_limit/${rest}`;
    }
  }
  return rawUrl;
}

function selectAboutCommunityPhoto(
  placements: Record<string, MediaAsset | null>
): MediaAsset | null {
  const dedicatedAsset = placements['public.about.community_photo'] ?? null;
  return dedicatedAsset?.url ? dedicatedAsset : null;
}

interface AboutSectionProps {
  aboutContent?: AboutSectionCopy;
}

export default function AboutSection({ aboutContent }: AboutSectionProps = {}) {
  const { about: fallbackAbout } = useWebsiteCopy();
  const about = aboutContent ?? fallbackAbout;
  const { placements } = useMediaPlacements(ABOUT_PLACEMENT_KEYS);
  const shouldReduceMotion = useReducedMotion();
  const [crestLoadFailed, setCrestLoadFailed] = useState(false);

  const canAnimateInView =
    !shouldReduceMotion &&
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function';

  const communityPhotoAsset = selectAboutCommunityPhoto(placements);
  const optimizedImageUrl = buildAboutImageSrc(communityPhotoAsset?.url);
  const imageAlt = communityPhotoAsset?.altText?.trim() || DEFAULT_ABOUT_IMAGE_ALT;

  const handleScheduleLinkClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    const scheduleEl =
      document.querySelector('[data-section-id="schedule"]') ||
      document.getElementById('schedule');
    if (scheduleEl) {
      event.preventDefault();
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scheduleEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }, []);

  const pillars = [
    {
      number: '01',
      title: about?.worshipTitle ?? '',
      desc: about?.worshipDesc ?? '',
      Icon: Music,
    },
    {
      number: '02',
      title: about?.learnTitle ?? '',
      desc: about?.learnDesc ?? '',
      Icon: BookOpen,
    },
    {
      number: '03',
      title: about?.prayTitle ?? '',
      desc: about?.prayDesc ?? '',
      Icon: PrayIcon,
    },
    {
      number: '04',
      title: about?.lifeTitle ?? '',
      desc: about?.lifeDesc ?? '',
      Icon: Users,
    },
  ];

  const descriptionParagraphs = (about?.description ?? '')
    .split('\n\n')
    .filter((p) => p.length > 0);

  return (
    <section
      id="about"
      data-section-id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 bg-[#FDFBF9] text-[#242326] border-t border-[#E8E2DC] pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-24 lg:pb-24 relative overflow-x-clip"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Top Editorial Register Bar */}
        <div className="pb-4 mb-8 sm:mb-10 lg:mb-12 border-b border-[#E8E2DC] flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[#B99A68]" aria-hidden="true" />
            <p
              data-testid="about-editorial-label"
              className="font-mono tabular-nums text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.2em] text-[#5B0617]"
            >
              01 · ABOUT ASF
            </p>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#77716D]">
            Christ at the Centre · FUTA Campus
          </p>
        </div>

        {/* Part One: Asymmetrical Photography-Led Editorial Story */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 lg:gap-14 items-start">
          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.42, ease: CONCEPT_A_EASE }}
            className="md:col-span-6 lg:col-span-5 flex flex-col gap-5 sm:gap-6"
          >
            <h2
              id="about-heading"
              className="font-sans font-bold text-[36px] sm:text-[42px] md:text-[44px] lg:text-[54px] xl:text-[56px] text-[#242326] leading-[1.06] tracking-[-0.03em]"
              style={{ textWrap: 'balance' }}
            >
              {about?.headline ?? ''}
            </h2>

            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="h-[2px] w-12 bg-[#5B0617]" />
              <span className="h-[2px] w-4 bg-[#B99A68]" />
            </div>

            <div className="font-body-reading text-[16px] sm:text-[17px] lg:text-[18px] text-[#242326] leading-[1.7] space-y-4 max-w-[50ch] whitespace-pre-wrap">
              {(descriptionParagraphs.length > 0 ? descriptionParagraphs : ['']).map(
                (paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                )
              )}
            </div>
          </motion.div>

          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 14 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.48, delay: 0.05, ease: CONCEPT_A_EASE }}
            className="md:col-span-6 lg:col-span-7"
          >
            {optimizedImageUrl ? (
              <figure
                data-testid="about-photo-frame"
                data-placement-key="public.about.community_photo"
                className="group relative rounded-[4px] overflow-hidden border border-[#D5CEC7] bg-[#F3E8EA]"
              >
                <div className="aspect-[4/3] sm:aspect-[16/11] lg:aspect-[5/4] w-full overflow-hidden">
                  <ImageWithFallback
                    src={optimizedImageUrl}
                    fallbackType="worship"
                    preset="card"
                    aspectRatio=""
                    alt={imageAlt}
                    style={{ objectPosition: '50% 22%' }}
                    className={
                      shouldReduceMotion
                        ? 'w-full h-full block'
                        : 'w-full h-full block transition-transform duration-700 ease-out lg:group-hover:scale-[1.02]'
                    }
                  />
                </div>
                <figcaption className="px-4 py-3 border-t border-[#E8E2DC] bg-[#FFFFFF] flex items-center justify-between gap-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#77716D]">
                    Anglican Students&apos; Fellowship · FUTA
                  </span>
                  <span className="w-1.5 h-1.5 bg-[#5B0617] shrink-0" aria-hidden="true" />
                </figcaption>
              </figure>
            ) : (
              <div
                data-testid="about-photo-fallback"
                className="relative rounded-[4px] border border-[#D5CEC7] bg-[#F3E8EA] p-5 sm:p-7 lg:p-9 min-h-[290px] sm:min-h-[340px] lg:aspect-[5/4] flex flex-col justify-between gap-5"
              >
                <div
                  className="pointer-events-none absolute inset-2.5 sm:inset-3.5 border border-[#B99A68]/40 rounded-[2px]"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#D5CEC7]/90 pb-3">
                  <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#5B0617] font-medium">
                    Church of Nigeria · Anglican Communion
                  </span>
                  <AnglicanCrossMark className="w-4 h-4 text-[#B99A68] shrink-0" />
                </div>

                <div className="relative z-10 my-auto py-2 sm:py-4 flex flex-col items-center text-center gap-3.5 sm:gap-4">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 rounded-full bg-[#FFFFFF] border border-[#D5CEC7] p-2 flex items-center justify-center shadow-xs">
                    {BRAND_CONFIG.officialLogoUrl && !crestLoadFailed ? (
                      <img
                        src={BRAND_CONFIG.officialLogoUrl}
                        alt="Anglican Students' Fellowship Official Crest"
                        onError={() => setCrestLoadFailed(true)}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <AnglicanCrossMark className="w-10 h-10 text-[#5B0617]" />
                    )}
                  </div>

                  <p className="font-body-reading italic text-[19px] sm:text-[22px] lg:text-[26px] text-[#430411] leading-[1.3] max-w-[26ch]">
                    Christ at the Centre. Fellowship in Everyday Life.
                  </p>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#D5CEC7]/90 pt-3">
                  <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#5E5854]">
                    ASF FUTA Campus Community
                  </span>
                  <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#5B0617] font-medium">
                    {BRAND_CONFIG.motto}
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Part Two: Reflective Anglican Statement & Weekly Gatherings Action */}
        <motion.div
          initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
          whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.4, ease: CONCEPT_A_EASE }}
          className="mt-12 pt-10 sm:mt-14 sm:pt-12 lg:mt-16 lg:pt-14 border-t border-[#D5CEC7]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 lg:gap-12 mb-8 sm:mb-10 lg:mb-12">
            <div className="border-l-2 border-[#5B0617] pl-4 sm:pl-6 max-w-2xl">
              <h2 className="font-body-reading font-semibold text-[28px] sm:text-[34px] lg:text-[40px] text-[#5B0617] leading-[1.14] tracking-[-0.02em] mb-2.5">
                It&apos;s More Than a Service.
              </h2>
              <p className="font-sans text-[16px] sm:text-[17px] text-[#242326]/90 leading-[1.65] max-w-[54ch]">
                There is more to ASF than showing up for a meeting. It&apos;s about what happens
                when students choose to walk with Christ, together.
              </p>
            </div>

            <a
              href="#schedule"
              onClick={handleScheduleLinkClick}
              data-testid="about-schedule-link"
              className="group inline-flex items-center justify-center gap-3 self-start lg:self-end shrink-0 min-h-[44px] px-5 py-3 rounded-[4px] bg-[#5B0617] hover:bg-[#430411] text-[#FFFFFF] font-sans text-[14px] font-semibold tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5B0617] whitespace-nowrap"
            >
              <span>See Weekly Gatherings</span>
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

          {/* Part Three: Hairline Four-Theme Spiritual Rhythm Index */}
          <div
            data-testid="about-pillars-index"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-b border-[#D5CEC7]"
          >
            {pillars.map(({ number, title, desc, Icon }) => (
              <article
                key={number}
                data-testid={`about-pillar-${number}`}
                className="py-6 sm:py-7 md:max-lg:py-8 lg:py-8 border-b border-[#E8E2DC] last:border-b-0 md:max-lg:[&:nth-last-child(-n+2)]:border-b-0 lg:border-b-0 md:max-lg:odd:border-r md:max-lg:odd:pr-8 md:max-lg:even:pl-8 lg:border-r lg:last:border-r-0 lg:px-7 lg:first:pl-0 lg:last:pr-0 lg:hover:bg-[#F3E8EA]/35 transition-colors duration-200 flex flex-col"
              >
                <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-[#E8E2DC]/80">
                  <span className="font-mono tabular-nums text-[13px] font-semibold tracking-[0.16em] text-[#5B0617]">
                    {number}
                  </span>
                  <Icon
                    className="w-[18px] h-[18px] text-[#B99A68] shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <h3 className="font-sans text-[18px] sm:text-[19px] font-bold text-[#242326] tracking-[-0.015em] mb-2">
                  {title}
                </h3>

                <p className="font-sans text-[15px] text-[#242326]/85 leading-[1.65]">
                  {desc}
                </p>
              </article>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
