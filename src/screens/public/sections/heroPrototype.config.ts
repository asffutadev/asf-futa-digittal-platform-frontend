/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface HeroPrototypeSlide {
  id: string;
  topLabel: string;
  activeWord: string;
  badgeText: string;
  bottomLabel: string;
  /**
   * Word-aware mobile SVG geometry sharing identical fontSize and viewBoxHeight
   * across all three words so FELLOWSHIP fits comfortably within ~88-90% width
   * while FAMILY and WORSHIP keep identical cap-height without looking oversized.
   */
  mobileWordMetrics: {
    viewBoxWidth: number;
    viewBoxHeight: number;
    fontSize: number;
    letterSpacing: string;
  };
  /**
   * Ordered backend media placement keys evaluated for this slide.
   * Evaluated live via publicMediaService/useMediaPlacements without hardcoded URLs.
   */
  mediaPlacementKeys: readonly string[];
  /** Subject-focused object-position classes tailored individually to each slide's photography */
  imagePositionClass: string;
  /** Per-image vertical height buffer removing bottom baked-in stamps without blind over-cropping */
  imageCropClass: string;
  /** Subtle Ken Burns start -> end pan offset for gentle cinematic depth */
  kenBurnsTo: {
    x: string;
    y: string;
  };
}

export const HERO_PROTOTYPE_THEME = {
  maroon: '#5B0617',
  deepMaroon: '#430411',
  softMaroon: '#F3E8EA',
  ivory: '#FDFBF9',
  brass: '#B99A68',
  gold: '#D4AF37',
  white: '#FFFFFF',
} as const;

/**
 * Naturally heavy-condensed display typeface stack:
 * `Anton` (authentic ultra-heavy condensed grotesque display) backed by `Oswald` Bold (700)
 * and `Arial Narrow` / `Liberation Sans Narrow` system fallback, eliminating artificial
 * SVG scale distortion while keeping solid and outline echoes pixel-identical.
 */
export const HERO_DISPLAY_FONT_FAMILY =
  '"Anton", "Oswald", "Arial Narrow", "Liberation Sans Narrow", sans-serif';

/**
 * Heavy condensed grotesque stack for the compact gold centre badge.
 */
export const HERO_BADGE_FONT_FAMILY =
  '"Oswald", "Anton", "Plus Jakarta Sans", sans-serif';

/**
 * Complete list of backend placement keys prefetched in a single batch call.
 * Priority per slide is defined on each slide's `mediaPlacementKeys`.
 */
export const HERO_MEDIA_PLACEMENT_PRIORITY = [
  'public.hero.background',
  'public.life.gallery_2',
  'public.life.gallery_6',
  'public.life.gallery_1',
  'public.life.student_grid_2',
  'public.life.gallery_5',
  'public.life.gallery_3',
] as const;

export const HERO_DEFAULT_IMAGE_ALT =
  "Anglican Students' Fellowship FUTA students in fellowship, community, and worship";

/**
 * Concise two-line mobile hero supporting copy & action labels aligned with
 * existing working public routes (`/portal` and `#schedule`).
 */
export const HERO_MOBILE_SUPPORTING_COPY =
  'A campus family at FUTA growing in Christ, grounded in Scripture, and walking together.';

export const HERO_MOBILE_PRIMARY_CTA_LABEL = 'Join a Family Group';
export const HERO_MOBILE_SECONDARY_CTA_LABEL = 'Explore Gatherings';

/**
 * Local-only hero slide configurations (not persisted to CMS).
 * Every slide drives all three word layers from its single `activeWord`.
 */
export const HERO_PROTOTYPE_SLIDES: readonly HeroPrototypeSlide[] = [
  {
    id: 'identity',
    topLabel: "ANGLICAN STUDENTS' FELLOWSHIP",
    activeWord: 'FELLOWSHIP',
    badgeText: 'AT FUTA',
    bottomLabel: 'FAITH • COMMUNITY • PURPOSE',
    mobileWordMetrics: {
      viewBoxWidth: 288,
      viewBoxHeight: 54,
      fontSize: 48,
      letterSpacing: '-0.015em',
    },
    mediaPlacementKeys: [
      'public.hero.background',
      'public.life.gallery_2',
      'public.life.gallery_6',
    ],
    imagePositionClass: 'object-[54%_12%] md:object-[50%_18%]',
    imageCropClass: 'h-[118%] md:h-[110%]',
    kenBurnsTo: { x: '-1.2%', y: '-0.8%' },
  },
  {
    id: 'community',
    topLabel: "ANGLICAN STUDENTS' FELLOWSHIP",
    activeWord: 'FAMILY',
    badgeText: 'ONE BODY',
    bottomLabel: 'PRAYER • STUDY • BROTHERHOOD',
    mobileWordMetrics: {
      viewBoxWidth: 184,
      viewBoxHeight: 54,
      fontSize: 48,
      letterSpacing: '-0.01em',
    },
    mediaPlacementKeys: [
      'public.life.gallery_6',
      'public.life.student_grid_2',
      'public.life.gallery_5',
    ],
    imagePositionClass: 'object-[50%_36%] md:object-[50%_38%]',
    imageCropClass: 'h-[116%] md:h-[110%]',
    kenBurnsTo: { x: '1.2%', y: '-0.6%' },
  },
  {
    id: 'worship',
    topLabel: "ANGLICAN STUDENTS' FELLOWSHIP",
    activeWord: 'WORSHIP',
    badgeText: 'ON CAMPUS',
    bottomLabel: 'WORSHIP • DISCIPLESHIP • MISSION',
    mobileWordMetrics: {
      viewBoxWidth: 222,
      viewBoxHeight: 54,
      fontSize: 48,
      letterSpacing: '-0.015em',
    },
    mediaPlacementKeys: [
      'public.life.gallery_1',
      'public.life.gallery_3',
      'public.life.gallery_2',
    ],
    imagePositionClass: 'object-[50%_10%] md:object-[50%_16%]',
    imageCropClass: 'h-[118%] md:h-[110%]',
    kenBurnsTo: { x: '-1.0%', y: '-1.0%' },
  },
] as const;

/** Entrance/crossfade transition duration before viewing window begins (consistent across devices) */
export const HERO_ENTRANCE_DURATION_MS = 1200;

/** Active viewing hold duration per slide after entrance completes (consistent across devices) */
export const HERO_VIEWING_DURATION_MS = 8000;

/** Backwards-compatible alias referencing the 8000ms viewing duration */
export const HERO_SLIDE_INTERVAL_MS = HERO_VIEWING_DURATION_MS;

/** Crossfade duration between background photos in seconds */
export const HERO_BACKGROUND_CROSSFADE_S = 1.2;

/** Slow Ken Burns zoom duration in seconds */
export const HERO_KEN_BURNS_DURATION_S = 16;
