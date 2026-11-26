/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ImageWithFallback } from '../../../components/common/ImageWithFallback';
import { useWebsiteCopy } from '../../../hooks/useWebsiteCopy';
import { LifeSectionCopy } from '../../../types/websiteCopy';
import { useMediaPlacements } from '../../../hooks/useMediaPlacement';
import { MediaAsset } from '../../../types/media';

interface LifeSectionProps {
  lifeContent?: LifeSectionCopy;
}

const CONCEPT_A_EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

/**
 * Preserve all existing CMS life gallery and student grid placement identifiers
 * so backend/CMS placement contracts remain intact.
 */
const STUDENT_GRID_KEYS = [
  'public.life.student_grid_1',
  'public.life.student_grid_2',
  'public.life.student_grid_3',
  'public.life.student_grid_4',
] as const;

const LIFE_GALLERY_KEYS = [
  'public.life.gallery_1',
  'public.life.gallery_2',
  'public.life.gallery_3',
  'public.life.gallery_4',
  'public.life.gallery_5',
  'public.life.gallery_6',
] as const;

export const ALL_LIFE_PLACEMENT_KEYS: readonly string[] = [
  ...STUDENT_GRID_KEYS,
  ...LIFE_GALLERY_KEYS,
];

const CONCEPT_A_PILLARS = [
  {
    index: '01',
    title: 'Rooted in Christ',
    note: 'Ordinary weeks shaped by shared faith and quiet conviction.',
  },
  {
    index: '02',
    title: 'Growing Together',
    note: 'Friendships built through study, encouragement, and honest community.',
  },
  {
    index: '03',
    title: 'Living It on Campus',
    note: 'Carrying Christian love into lectures, hostels, and everyday FUTA life.',
  },
] as const;

interface DocumentaryPlateSpec {
  id: 'anchor' | 'portrait-left' | 'landscape-center' | 'portrait-right' | 'closing';
  plateNumber: string;
  preferredKeys: readonly string[];
  themeTitle: string;
  caption: string;
  fallbackAlt: string;
  fallbackType: 'worship' | 'bibleStudy' | 'eventHero' | 'userAvatar';
  aspectClass: string;
  objectPosition: string;
  targetWidth: number;
}

const DOCUMENTARY_PLATE_SPECS: readonly DocumentaryPlateSpec[] = [
  {
    id: 'anchor',
    plateNumber: 'Plate 01',
    preferredKeys: [
      'public.life.gallery_4',
      'public.life.gallery_5',
      'public.life.student_grid_2',
      'public.life.gallery_1',
      'public.life.gallery_6',
    ],
    themeTitle: 'Shared Belonging',
    caption: 'Students welcomed together into fellowship life at FUTA.',
    fallbackAlt:
      'Smiling ASF FUTA students standing together in front of a fellowship welcome banner',
    fallbackType: 'worship',
    aspectClass: 'aspect-[3/2]',
    objectPosition: '50% 25%',
    targetWidth: 1200,
  },
  {
    id: 'portrait-left',
    plateNumber: 'Plate 02',
    preferredKeys: [
      'public.life.student_grid_1',
      'public.life.student_grid_3',
      'public.life.gallery_5',
      'public.life.student_grid_2',
      'public.life.gallery_3',
    ],
    themeTitle: 'Rooted in Christ',
    caption: 'Everyday student joy and companionship outdoors on campus.',
    fallbackAlt: 'Smiling ASF FUTA student enjoying outdoor campus fellowship',
    fallbackType: 'userAvatar',
    aspectClass: 'aspect-square sm:aspect-[4/5]',
    objectPosition: '50% 20%',
    targetWidth: 900,
  },
  {
    id: 'landscape-center',
    plateNumber: 'Plate 03',
    preferredKeys: [
      'public.life.student_grid_2',
      'public.life.gallery_5',
      'public.life.gallery_4',
      'public.life.gallery_1',
      'public.life.gallery_6',
    ],
    themeTitle: 'Growing Together',
    caption: 'Creative fellowship and shared laughter across university life.',
    fallbackAlt:
      'Two smiling ASF FUTA students outdoors on campus holding an illustrated drawing',
    fallbackType: 'eventHero',
    aspectClass: 'aspect-[5/4]',
    objectPosition: '50% 22%',
    targetWidth: 900,
  },
  {
    id: 'portrait-right',
    plateNumber: 'Plate 04',
    preferredKeys: [
      'public.life.student_grid_3',
      'public.life.student_grid_1',
      'public.life.gallery_5',
      'public.life.gallery_2',
      'public.life.gallery_3',
    ],
    themeTitle: 'Living It on Campus',
    caption: 'Authentic student faces at the heart of our campus family.',
    fallbackAlt: 'Portrait of a smiling ASF FUTA student in traditional patterned attire',
    fallbackType: 'userAvatar',
    aspectClass: 'aspect-square sm:aspect-[4/5]',
    objectPosition: '50% 18%',
    targetWidth: 900,
  },
  {
    id: 'closing',
    plateNumber: 'Plate 05',
    preferredKeys: [
      'public.life.gallery_5',
      'public.life.student_grid_2',
      'public.life.gallery_4',
      'public.life.gallery_1',
      'public.life.gallery_6',
    ],
    themeTitle: 'Life Beyond the Meeting',
    caption: 'Warm conversation and brotherhood after gathering together.',
    fallbackAlt:
      'ASF FUTA students in traditional attire sharing warm conversation outdoors',
    fallbackType: 'worship',
    aspectClass: 'aspect-[5/4] sm:aspect-[16/10]',
    objectPosition: '50% 22%',
    targetWidth: 1100,
  },
];

interface ResolvedPlate extends DocumentaryPlateSpec {
  placementKey: string | null;
  asset: MediaAsset | null;
  optimizedUrl: string | undefined;
  altText: string;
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

function buildLifeImageSrc(
  rawUrl: string | null | undefined,
  targetWidth: number
): string | undefined {
  if (!rawUrl) return undefined;
  const uploadMarker = '/image/upload/';
  if (rawUrl.includes('res.cloudinary.com') && rawUrl.includes(uploadMarker)) {
    const [prefix, rest] = rawUrl.split(uploadMarker);
    if (rest && !rest.startsWith('f_auto') && !rest.startsWith('w_')) {
      return `${prefix}${uploadMarker}f_auto,q_auto,w_${targetWidth},c_limit/${rest}`;
    }
  }
  return rawUrl;
}

function resolveDocumentaryPlates(
  placements: Record<string, MediaAsset | null>
): ResolvedPlate[] {
  const usedUrls = new Set<string>();
  const usedAssetIds = new Set<string>();

  return DOCUMENTARY_PLATE_SPECS.map((spec) => {
    let matchedKey: string | null = null;
    let matchedAsset: MediaAsset | null = null;

    for (const candidateKey of spec.preferredKeys) {
      const candidate = placements[candidateKey] ?? null;
      if (!candidate?.url) continue;
      if (usedUrls.has(candidate.url)) continue;
      if (candidate.id && usedAssetIds.has(candidate.id)) continue;

      matchedKey = candidateKey;
      matchedAsset = candidate;
      usedUrls.add(candidate.url);
      if (candidate.id) usedAssetIds.add(candidate.id);
      break;
    }

    const optimizedUrl = buildLifeImageSrc(matchedAsset?.url, spec.targetWidth);
    const cmsAlt = matchedAsset?.altText?.trim();
    // Preserve valid descriptive CMS alt text when present; guard vague single-word placeholders
    const hasMeaningfulCmsAlt = Boolean(cmsAlt && cmsAlt.split(/\s+/).length >= 4);
    const altText = hasMeaningfulCmsAlt && cmsAlt ? cmsAlt : spec.fallbackAlt;

    return {
      ...spec,
      placementKey: matchedKey,
      asset: matchedAsset,
      optimizedUrl,
      altText,
    };
  });
}

function DocumentaryFigure({
  plate,
  shouldReduceMotion,
  testId,
}: {
  plate: ResolvedPlate;
  shouldReduceMotion: boolean | null;
  testId: string;
}) {
  return (
    <figure
      data-testid={testId}
      data-placement-key={plate.placementKey ?? undefined}
      className="group rounded-[4px] overflow-hidden border border-[#D5CEC7] bg-[#FFFFFF]"
    >
      <div className={`${plate.aspectClass} w-full overflow-hidden bg-[#F3E8EA] relative`}>
        {plate.optimizedUrl ? (
          <ImageWithFallback
            src={plate.optimizedUrl}
            fallbackType={plate.fallbackType}
            preset="card"
            aspectRatio=""
            alt={plate.altText}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: plate.objectPosition }}
            className={
              shouldReduceMotion
                ? 'w-full h-full block'
                : 'w-full h-full block transition-transform duration-700 ease-out lg:group-hover:scale-[1.02]'
            }
          />
        ) : (
          <div
            data-testid={`${testId}-fallback`}
            className="w-full h-full bg-[#F3E8EA] p-6 flex flex-col justify-between relative"
          >
            <div
              className="pointer-events-none absolute inset-3 border border-[#B99A68]/35 rounded-[2px]"
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5B0617]">
                ASF · FUTA Campus
              </span>
              <AnglicanCrossMark className="w-4 h-4 text-[#B99A68] shrink-0" />
            </div>
            <p className="relative z-10 font-body-reading italic text-[17px] text-[#430411] leading-[1.35] max-w-[26ch]">
              {plate.caption}
            </p>
          </div>
        )}
      </div>

      <figcaption className="px-4 py-3.5 border-t border-[#E8E2DC] bg-[#FFFFFF] flex items-start justify-between gap-4">
        <div className="space-y-0.5">
          <p className="font-mono tabular-nums text-[11px] uppercase tracking-[0.16em] text-[#5B0617] font-medium">
            {plate.plateNumber} · {plate.themeTitle}
          </p>
          <p className="font-sans text-[13.5px] text-[#242326]/85 leading-[1.5]">
            {plate.caption}
          </p>
        </div>
        <span className="w-1.5 h-1.5 bg-[#B99A68] mt-1.5 shrink-0" aria-hidden="true" />
      </figcaption>
    </figure>
  );
}

export default function LifeSection({ lifeContent }: LifeSectionProps = {}) {
  const { life: fallbackLife } = useWebsiteCopy();
  const life = lifeContent ?? fallbackLife;
  const { placements } = useMediaPlacements(ALL_LIFE_PLACEMENT_KEYS as string[]);
  const shouldReduceMotion = useReducedMotion();

  const canAnimateInView =
    !shouldReduceMotion &&
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function';

  const plates = useMemo(() => resolveDocumentaryPlates(placements), [placements]);
  const [anchorPlate, portraitLeftPlate, landscapeCenterPlate, portraitRightPlate, closingPlate] =
    plates;

  const headingLines = (life?.heading ?? '').split('\n');
  const supportingParagraphs = (life?.supportingCopy ?? '')
    .split('\n\n')
    .filter((p) => p.length > 0);

  const handleVisitLinkClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    const visitEl =
      document.querySelector('[data-section-id="visit"]') ||
      document.getElementById('visit');
    if (visitEl) {
      event.preventDefault();
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      visitEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }, []);

  return (
    <section
      id="life"
      data-section-id="life"
      aria-labelledby="life-heading"
      className="scroll-mt-20 bg-[#FDFBF9] text-[#242326] border-t border-[#E8E2DC] pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-24 lg:pb-24 relative overflow-x-clip"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Top Editorial Register Bar */}
        <div className="pb-4 mb-8 sm:mb-10 lg:mb-12 border-b border-[#E8E2DC] flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[#B99A68]" aria-hidden="true" />
            <p
              data-testid="life-editorial-label"
              className="font-mono tabular-nums text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.2em] text-[#5B0617]"
            >
              03 · LIFE TOGETHER
            </p>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#77716D]">
            Everyday Fellowship · FUTA Campus
          </p>
        </div>

        {/* Part One: Section Opening & Wide Documentary Anchor */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.42, ease: CONCEPT_A_EASE }}
            className="lg:col-span-5 flex flex-col gap-5 sm:gap-6"
          >
            <h2
              id="life-heading"
              className="font-sans font-bold text-[34px] sm:text-[42px] md:text-[46px] lg:text-[50px] text-[#242326] leading-[1.06] tracking-[-0.03em]"
              style={{ textWrap: 'balance' }}
            >
              {headingLines.map((line, idx) => (
                <React.Fragment key={idx}>
                  {line}
                  {idx < headingLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </h2>

            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="h-[2px] w-12 bg-[#5B0617]" />
              <span className="h-[2px] w-4 bg-[#B99A68]" />
            </div>

            <div className="font-body-reading text-[16px] sm:text-[17px] lg:text-[18px] text-[#242326]/90 leading-[1.7] space-y-4 max-w-[50ch] whitespace-pre-wrap">
              {(supportingParagraphs.length > 0 ? supportingParagraphs : ['']).map(
                (paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                )
              )}
            </div>

            <div className="mt-1 py-5 border-t border-b border-[#D5CEC7]">
              <p className="font-body-reading italic text-[17px] sm:text-[19px] text-[#430411] leading-[1.45]">
                Faith is not only something we gather to practise. It is something we live together.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={canAnimateInView ? { opacity: 0.9, y: 14 } : false}
            whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.48, delay: 0.05, ease: CONCEPT_A_EASE }}
            className="lg:col-span-7"
          >
            <DocumentaryFigure
              plate={anchorPlate}
              shouldReduceMotion={shouldReduceMotion}
              testId="life-plate-anchor"
            />
          </motion.div>
        </div>

        {/* Part Two: Documentary Photo Story & Concept A Themes */}
        <motion.div
          initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
          whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.44, ease: CONCEPT_A_EASE }}
          className="mt-12 pt-10 sm:mt-16 sm:pt-14 border-t border-[#D5CEC7]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end mb-10 sm:mb-12">
            <div className="lg:col-span-6 space-y-3">
              <h3
                data-testid="life-story-heading"
                className="font-body-reading font-semibold text-[30px] sm:text-[36px] lg:text-[40px] text-[#5B0617] leading-[1.12] tracking-[-0.02em]"
              >
                {life?.lifeAtAsfHeading ?? ''}
              </h3>
              <p className="font-sans text-[15px] sm:text-[17px] text-[#242326]/85 leading-[1.65] max-w-[52ch]">
                {life?.lifeAtAsfSubheading ?? ''}
              </p>
            </div>

            <div className="lg:col-span-6 border-t border-[#E8E2DC] pt-5 lg:pt-0 lg:border-t-0 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {CONCEPT_A_PILLARS.map((pillar) => (
                <div key={pillar.index} className="space-y-1">
                  <span className="font-mono tabular-nums text-[11px] font-semibold tracking-[0.16em] text-[#5B0617]">
                    {pillar.index}
                  </span>
                  <h4 className="font-sans text-[14px] font-bold text-[#242326] tracking-[-0.01em]">
                    {pillar.title}
                  </h4>
                  <p className="font-sans text-[13px] text-[#77716D] leading-[1.5]">
                    {pillar.note}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Asymmetrical 3-Plate Sequence */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">
            <div className="md:col-span-4">
              <DocumentaryFigure
                plate={portraitLeftPlate}
                shouldReduceMotion={shouldReduceMotion}
                testId="life-plate-portrait-left"
              />
            </div>

            <div className="md:col-span-4 md:pt-8 flex flex-col gap-6">
              <DocumentaryFigure
                plate={landscapeCenterPlate}
                shouldReduceMotion={shouldReduceMotion}
                testId="life-plate-landscape-center"
              />
              <div className="bg-[#F3E8EA]/55 border-t border-b border-[#D5CEC7] px-5 py-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#5B0617] mb-2">
                  Student Community
                </p>
                <p className="font-body-reading text-[15.5px] text-[#242326]/90 leading-[1.65]">
                  From lecture halls to shared campus walks, faith takes shape as students encourage one another in everyday life.
                </p>
              </div>
            </div>

            <div className="md:col-span-4">
              <DocumentaryFigure
                plate={portraitRightPlate}
                shouldReduceMotion={shouldReduceMotion}
                testId="life-plate-portrait-right"
              />
            </div>
          </div>
        </motion.div>

        {/* Part Three: Closing Documentary Spread & Transition to Visit */}
        <motion.div
          initial={canAnimateInView ? { opacity: 0.9, y: 12 } : false}
          whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.44, ease: CONCEPT_A_EASE }}
          className="mt-12 pt-10 sm:mt-16 sm:pt-14 border-t border-[#D5CEC7] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch"
        >
          <div className="lg:col-span-7">
            <DocumentaryFigure
              plate={closingPlate}
              shouldReduceMotion={shouldReduceMotion}
              testId="life-plate-closing"
            />
          </div>

          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-[4px] bg-[#430411] text-[#FFFFFF] p-7 sm:p-9 flex flex-col justify-between gap-8 border border-[#430411]">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="h-px w-5 bg-[#B99A68]" aria-hidden="true" />
                  <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#B99A68]">
                    Your Next Step
                  </span>
                </div>

                <h3 className="font-body-reading font-semibold text-[26px] sm:text-[30px] text-[#FFFFFF] leading-[1.18] tracking-[-0.015em]">
                  A place to belong on campus.
                </h3>

                <p className="font-sans text-[15px] text-[#F3E8EA]/85 leading-[1.7] max-w-[44ch]">
                  Whether you are stepping onto FUTA for the first time or looking for a grounded Christian family, there is room for you here.
                </p>
              </div>

              <div className="pt-6 border-t border-[#FFFFFF]/15 flex items-center justify-between gap-4">
                <a
                  href="#visit"
                  onClick={handleVisitLinkClick}
                  data-testid="life-visit-link"
                  className="group inline-flex items-center gap-3 min-h-[44px] py-2 font-sans text-[14px] font-semibold text-[#FFFFFF] hover:text-[#F3E8EA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
                >
                  <span>See What Visiting Looks Like</span>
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
          </div>
        </motion.div>
      </div>
    </section>
  );
}
