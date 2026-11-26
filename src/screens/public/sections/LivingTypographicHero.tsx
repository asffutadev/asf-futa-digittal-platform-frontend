/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useWebsiteCopy } from '../../../hooks/useWebsiteCopy';
import { useMediaPlacements } from '../../../hooks/useMediaPlacement';
import { DEFAULT_WEBSITE_COPY } from '../../../services/websiteCopy/websiteCopy.service';
import { HeroSectionCopy } from '../../../types/websiteCopy';
import { MediaAsset } from '../../../types/media';
import {
  HERO_BACKGROUND_CROSSFADE_S,
  HERO_BADGE_FONT_FAMILY,
  HERO_DEFAULT_IMAGE_ALT,
  HERO_DISPLAY_FONT_FAMILY,
  HERO_ENTRANCE_DURATION_MS,
  HERO_KEN_BURNS_DURATION_S,
  HERO_MEDIA_PLACEMENT_PRIORITY,
  HERO_MOBILE_PRIMARY_CTA_LABEL,
  HERO_MOBILE_SECONDARY_CTA_LABEL,
  HERO_MOBILE_SUPPORTING_COPY,
  HERO_PROTOTYPE_SLIDES,
  HERO_PROTOTYPE_THEME,
  HERO_VIEWING_DURATION_MS,
} from './heroPrototype.config';

interface LivingTypographicHeroProps {
  heroContent?: HeroSectionCopy;
  onSwitchToClassic?: () => void;
  enableSlideDemo?: boolean;
}

const DESKTOP_VIEWBOX_WIDTH = 1000;
const DESKTOP_VIEWBOX_HEIGHT = 168;
const DESKTOP_FONT_SIZE = 170;
const DESKTOP_SLICE_CLIP_HEIGHT = 49;
const DESKTOP_ECHO_OFFSET_PCT = 31.5;

const TABLET_VIEWBOX_WIDTH = 1000;
const TABLET_VIEWBOX_HEIGHT = 124;
const TABLET_FONT_SIZE = 104;
const TABLET_SLICE_CLIP_HEIGHT = 34;
const TABLET_ECHO_OFFSET_PCT = 25.5;

const MOBILE_SLICE_CLIP_HEIGHT = 16;
const MOBILE_ECHO_OFFSET_PCT = 28.5;

const HOVER_ECHO_EXTRA_PX = 6;
const SWIPE_THRESHOLD_PX = 42;

type ViewportTier = 'mobile' | 'tablet' | 'desktop';

function detectViewportTier(): ViewportTier {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'desktop';
  if (window.matchMedia('(max-width: 639px)').matches) return 'mobile';
  if (window.matchMedia('(max-width: 1023px)').matches) return 'tablet';
  return 'desktop';
}

/**
 * Applies lightweight Cloudinary delivery tuning to an existing backend-supplied
 * upload URL without inventing external asset sources or altering stored metadata.
 */
function buildHeroImageSrc(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const uploadMarker = '/image/upload/';
  if (rawUrl.includes('res.cloudinary.com') && rawUrl.includes(uploadMarker)) {
    const [prefix, rest] = rawUrl.split(uploadMarker);
    if (rest && !rest.startsWith('f_auto') && !rest.startsWith('w_')) {
      return `${prefix}${uploadMarker}f_auto,q_auto,w_1600,c_limit/${rest}`;
    }
  }
  return rawUrl;
}

function formatSlideNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

interface LockupWordTextProps {
  word: string;
  isOutline: boolean;
  viewBoxWidth: number;
  viewBoxHeight: number;
  fontSize: number;
  letterSpacing: string;
  strokeWidth: number;
}

/**
 * Shared SVG typography helper guaranteeing identical font metrics, baseline,
 * horizontal center, and naturally heavy-condensed proportions across solid and outlined layers.
 */
function LockupWordText({
  word,
  isOutline,
  viewBoxWidth,
  viewBoxHeight,
  fontSize,
  letterSpacing,
  strokeWidth,
}: LockupWordTextProps) {
  return (
    <text
      x={viewBoxWidth / 2}
      y={viewBoxHeight / 2}
      textAnchor="middle"
      dominantBaseline="central"
      style={{
        fontFamily: HERO_DISPLAY_FONT_FAMILY,
        fontWeight: 400,
        fontSize: `${fontSize}px`,
        letterSpacing,
        textTransform: 'uppercase',
      }}
      fill={isOutline ? 'none' : HERO_PROTOTYPE_THEME.white}
      stroke={isOutline ? 'rgba(255, 255, 255, 0.88)' : 'none'}
      strokeWidth={isOutline ? strokeWidth : 0}
      strokeLinejoin="round"
      vectorEffect={isOutline ? 'non-scaling-stroke' : undefined}
    >
      {word}
    </text>
  );
}

export default function LivingTypographicHero({
  heroContent,
  onSwitchToClassic,
  enableSlideDemo = true,
}: LivingTypographicHeroProps) {
  const { hero: fallbackHero } = useWebsiteCopy();
  const hero = heroContent ?? fallbackHero;
  const shouldReduceMotion = Boolean(useReducedMotion());

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const [viewportTier, setViewportTier] = useState<ViewportTier>(detectViewportTier);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [slideEpoch, setSlideEpoch] = useState(0);
  const [slidePhase, setSlidePhase] = useState<'entering' | 'viewing'>(
    shouldReduceMotion ? 'viewing' : 'entering'
  );

  // Five logically distinct pause/block flags (manual user pause is never cleared by hover/blur/visibility)
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [isLockupHovered, setIsLockupHovered] = useState(false);

  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const remainingViewingMsRef = useRef<number>(HERO_VIEWING_DURATION_MS);
  const viewingStartedAtRef = useRef<number | null>(null);
  const isPointerInteractionRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const instanceId = useId().replace(/:/g, '');
  const upperClipId = `hero-upper-slice-${instanceId}`;
  const lowerClipId = `hero-lower-slice-${instanceId}`;

  const { placements } = useMediaPlacements([...HERO_MEDIA_PLACEMENT_PRIORITY]);

  const isMobileViewport = viewportTier === 'mobile';
  const isTabletViewport = viewportTier === 'tablet';
  const isCompactViewport = isMobileViewport || isTabletViewport;

  // Lightweight restrained midground gradient parallax on desktop only (disabled on mobile/tablet & reduced motion)
  const overlayParallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion || isCompactViewport ? [0, 0] : [0, -14]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mobileMql = window.matchMedia('(max-width: 639px)');
    const tabletMql = window.matchMedia('(max-width: 1023px)');

    const update = () => {
      if (mobileMql.matches) {
        setViewportTier('mobile');
      } else if (tabletMql.matches) {
        setViewportTier('tablet');
      } else {
        setViewportTier('desktop');
      }
    };

    update();
    if (typeof mobileMql.addEventListener === 'function') {
      mobileMql.addEventListener('change', update);
      tabletMql.addEventListener('change', update);
      return () => {
        mobileMql.removeEventListener('change', update);
        tabletMql.removeEventListener('change', update);
      };
    }
    mobileMql.addListener(update);
    tabletMql.addListener(update);
    return () => {
      mobileMql.removeListener(update);
      tabletMql.removeListener(update);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const activeSlide = HERO_PROTOTYPE_SLIDES[activeSlideIndex] ?? HERO_PROTOTYPE_SLIDES[0];

  const selectedMedia = useMemo<{ key: string; asset: MediaAsset; src: string } | null>(() => {
    for (const key of activeSlide.mediaPlacementKeys) {
      const candidate = placements[key];
      const src = buildHeroImageSrc(candidate?.url);
      if (candidate && src && !failedUrls[src]) {
        return { key, asset: candidate, src };
      }
    }
    return null;
  }, [activeSlide.mediaPlacementKeys, placements, failedUrls]);

  const backgroundSrc = selectedMedia?.src ?? null;
  const isCurrentImageLoaded = Boolean(backgroundSrc && loadedUrls[backgroundSrc]);
  const backgroundAlt =
    selectedMedia?.key === 'public.hero.background' && selectedMedia.asset.altText
      ? selectedMedia.asset.altText
      : HERO_DEFAULT_IMAGE_ALT;

  const isAutoplayBlocked =
    !enableSlideDemo ||
    HERO_PROTOTYPE_SLIDES.length <= 1 ||
    shouldReduceMotion ||
    isUserPaused ||
    isHovered ||
    isFocused ||
    isTabHidden;

  // Phase 1 per slide: consistent 1200ms entrance across all devices before 8000ms viewing timer begins
  useEffect(() => {
    remainingViewingMsRef.current = HERO_VIEWING_DURATION_MS;
    viewingStartedAtRef.current = null;

    if (shouldReduceMotion) {
      setSlidePhase('viewing');
      return;
    }

    setSlidePhase('entering');
    const entranceTimer = window.setTimeout(() => {
      setSlidePhase('viewing');
    }, HERO_ENTRANCE_DURATION_MS);

    return () => window.clearTimeout(entranceTimer);
  }, [slideEpoch, shouldReduceMotion]);

  // Phase 2 per slide: consistent 8000ms viewing countdown once settled & unblocked
  useEffect(() => {
    if (slidePhase !== 'viewing' || isAutoplayBlocked) {
      if (viewingStartedAtRef.current !== null) {
        const elapsed = Math.max(0, Date.now() - viewingStartedAtRef.current);
        remainingViewingMsRef.current = Math.max(0, remainingViewingMsRef.current - elapsed);
        viewingStartedAtRef.current = null;
      }
      return;
    }

    const waitMs = Math.max(0, remainingViewingMsRef.current);
    viewingStartedAtRef.current = Date.now();

    const advanceTimer = window.setTimeout(() => {
      viewingStartedAtRef.current = null;
      setActiveSlideIndex((prev) => (prev + 1) % HERO_PROTOTYPE_SLIDES.length);
      setSlideEpoch((epoch) => epoch + 1);
    }, waitMs);

    return () => {
      window.clearTimeout(advanceTimer);
      if (viewingStartedAtRef.current !== null) {
        const elapsed = Math.max(0, Date.now() - viewingStartedAtRef.current);
        remainingViewingMsRef.current = Math.max(0, remainingViewingMsRef.current - elapsed);
        viewingStartedAtRef.current = null;
      }
    };
  }, [slidePhase, slideEpoch, isAutoplayBlocked]);

  const handleSelectSlide = useCallback((index: number) => {
    const normalizedIndex =
      ((index % HERO_PROTOTYPE_SLIDES.length) + HERO_PROTOTYPE_SLIDES.length) %
      HERO_PROTOTYPE_SLIDES.length;
    setActiveSlideIndex(normalizedIndex);
    setSlideEpoch((epoch) => epoch + 1);
  }, []);

  const handleToggleUserPause = useCallback(() => {
    setIsUserPaused((prev) => !prev);
  }, []);

  const handleStageFocus = useCallback((event: React.FocusEvent<HTMLDivElement>) => {
    if (isPointerInteractionRef.current) {
      isPointerInteractionRef.current = false;
      return;
    }
    try {
      if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
        setIsFocused(true);
        return;
      }
    } catch {
      // Fallback when pseudo-selector matching is unsupported
    }
    setIsFocused(true);
  }, []);

  const handleStageBlur = useCallback((event: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget as Node | null;
    if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
      setIsFocused(false);
    }
  }, []);

  const handleTouchStart = useCallback((event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || !enableSlideDemo || HERO_PROTOTYPE_SLIDES.length <= 1) return;

      const touch = event.changedTouches[0];
      if (!touch) return;

      const deltaX = touch.clientX - start.x;
      const deltaY = touch.clientY - start.y;

      if (Math.abs(deltaX) >= SWIPE_THRESHOLD_PX && Math.abs(deltaX) > Math.abs(deltaY) * 1.35) {
        setIsUserPaused(true);
        if (deltaX < 0) {
          handleSelectSlide(activeSlideIndex + 1);
        } else {
          handleSelectSlide(activeSlideIndex - 1);
        }
      }
    },
    [activeSlideIndex, enableSlideDemo, handleSelectSlide]
  );

  const handleScheduleAnchorClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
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

  const activeWord = activeSlide.activeWord;
  const upperHoverOffset =
    !shouldReduceMotion && !isMobileViewport && isLockupHovered ? -HOVER_ECHO_EXTRA_PX : 0;
  const lowerHoverOffset =
    !shouldReduceMotion && !isMobileViewport && isLockupHovered ? HOVER_ECHO_EXTRA_PX : 0;

  // Responsive SVG geometry across all three deliberate tiers (mobile / tablet / desktop)
  const svgMetrics = useMemo(() => {
    if (isMobileViewport) {
      const vw = activeSlide.mobileWordMetrics.viewBoxWidth;
      const minPx = Math.round(vw * 0.96);
      const fluidVw = Math.round((vw / 322) * 1000) / 10;
      const maxPx = Math.round(vw * 1.15);
      return {
        viewBoxWidth: vw,
        viewBoxHeight: activeSlide.mobileWordMetrics.viewBoxHeight,
        fontSize: activeSlide.mobileWordMetrics.fontSize,
        letterSpacing: activeSlide.mobileWordMetrics.letterSpacing,
        sliceClipHeight: MOBILE_SLICE_CLIP_HEIGHT,
        echoOffsetPct: MOBILE_ECHO_OFFSET_PCT,
        strokeWidth: 1.0,
        lockupWidthCss: `clamp(${minPx}px, ${fluidVw}vw, ${maxPx}px)`,
      };
    }

    if (isTabletViewport) {
      return {
        viewBoxWidth: TABLET_VIEWBOX_WIDTH,
        viewBoxHeight: TABLET_VIEWBOX_HEIGHT,
        fontSize: TABLET_FONT_SIZE,
        letterSpacing: '-0.02em',
        sliceClipHeight: TABLET_SLICE_CLIP_HEIGHT,
        echoOffsetPct: TABLET_ECHO_OFFSET_PCT,
        strokeWidth: 1.1,
        lockupWidthCss: undefined,
      };
    }

    return {
      viewBoxWidth: DESKTOP_VIEWBOX_WIDTH,
      viewBoxHeight: DESKTOP_VIEWBOX_HEIGHT,
      fontSize: DESKTOP_FONT_SIZE,
      letterSpacing: '-0.025em',
      sliceClipHeight: DESKTOP_SLICE_CLIP_HEIGHT,
      echoOffsetPct: DESKTOP_ECHO_OFFSET_PCT,
      strokeWidth: 1.15,
      lockupWidthCss: undefined,
    };
  }, [activeSlide.mobileWordMetrics, isMobileViewport, isTabletViewport]);

  const hasCmsHeadline = Boolean(hero?.headline && hero.headline.trim().length > 0);
  const hasSupportingText = Boolean(hero?.supportingText && hero.supportingText.trim().length > 0);
  const hasPrimaryCta = Boolean(hero?.primaryCtaText && hero.primaryCtaText.trim().length > 0);
  const hasSecondaryCta = Boolean(hero?.secondaryCtaText && hero.secondaryCtaText.trim().length > 0);

  const mobileSupportingText = !hasSupportingText
    ? ''
    : hero.supportingText === DEFAULT_WEBSITE_COPY.hero.supportingText ||
        hero.supportingText.length > 115
      ? HERO_MOBILE_SUPPORTING_COPY
      : hero.supportingText;

  const autoplayStateLabel = isUserPaused
    ? 'paused-by-user'
    : isAutoplayBlocked
      ? 'paused-auto'
      : 'playing';

  const progressAnimationPlayState = isAutoplayBlocked ? 'paused' : 'running';

  return (
    <section
      ref={sectionRef}
      data-section-id="hero"
      data-hero-variant="living-typographic-prototype"
      data-autoplay-state={autoplayStateLabel}
      data-viewport-mode={viewportTier}
      className="relative w-full bg-[#430411] text-[#FDFBF9] overflow-hidden"
    >
      <style>{`@keyframes asfHeroProgressFill { from { transform: scaleX(0); } to { transform: scaleX(1); } }`}</style>

      {/* Hero Stage sized cleanly below the shared 80px (h-20) sticky header */}
      <div
        className="relative w-full min-h-[calc(100svh-5rem)] sm:h-[calc(100svh-5rem)] sm:min-h-[600px] sm:max-h-[920px] flex flex-col justify-end sm:justify-between items-center px-4 sm:px-6 lg:px-10 pt-3 sm:pt-7 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-6 overflow-hidden select-none touch-pan-y"
        onPointerDownCapture={() => {
          isPointerInteractionRef.current = true;
        }}
        onKeyDownCapture={() => {
          isPointerInteractionRef.current = false;
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setIsLockupHovered(false);
        }}
        onFocusCapture={handleStageFocus}
        onBlurCapture={handleStageBlur}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Layer 1: Background Photography with Per-Image Subject Framing, Crossfade & Ken Burns */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, #5B0617 0%, #430411 66%, #28020A 100%)',
            }}
          />

          <AnimatePresence mode="sync" initial={false}>
            {backgroundSrc && (
              <motion.div
                key={`${activeSlide.id}-${backgroundSrc}`}
                data-testid="hero-background-layer"
                className="absolute inset-0 overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: isCurrentImageLoaded ? 1 : 0 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0.15 : HERO_BACKGROUND_CROSSFADE_S,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <motion.div
                  className="w-full h-full will-change-transform"
                  initial={{ scale: 1, x: '0%', y: '0%' }}
                  animate={
                    shouldReduceMotion
                      ? { scale: 1, x: '0%', y: '0%' }
                      : isCompactViewport
                        ? { scale: 1.02, x: '0%', y: '0%' }
                        : {
                            scale: 1.07,
                            x: activeSlide.kenBurnsTo.x,
                            y: activeSlide.kenBurnsTo.y,
                          }
                  }
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.01 }
                      : { duration: HERO_KEN_BURNS_DURATION_S, ease: 'easeInOut' }
                  }
                >
                  <img
                    src={backgroundSrc}
                    alt={backgroundAlt}
                    data-placement-key={selectedMedia?.key || ''}
                    onLoad={() =>
                      setLoadedUrls((prev) =>
                        prev[backgroundSrc] ? prev : { ...prev, [backgroundSrc]: true }
                      )
                    }
                    onError={() =>
                      setFailedUrls((prev) =>
                        prev[backgroundSrc] ? prev : { ...prev, [backgroundSrc]: true }
                      )
                    }
                    referrerPolicy="no-referrer"
                    className={`w-full ${activeSlide.imageCropClass} max-w-none object-cover ${activeSlide.imagePositionClass}`}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Layer 2: Midground Deep Maroon (#430411) Scrim Preserving Natural Subject Photography */}
          <motion.div
            aria-hidden="true"
            className="absolute -inset-y-6 inset-x-0"
            style={{ y: overlayParallaxY }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 78% 60% at 50% 46%, rgba(28, 5, 11, 0.42) 0%, rgba(42, 4, 13, 0.28) 58%, rgba(67, 4, 17, 0.18) 100%)',
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(24, 5, 9, 0.22) 0%, rgba(24, 5, 9, 0.1) 28%, rgba(67, 4, 17, 0.62) 54%, rgba(67, 4, 17, 0.88) 78%, rgba(67, 4, 17, 0.96) 100%)',
              }}
            />
          </motion.div>
        </div>

        {/* Tablet/desktop top balance spacer */}
        <div aria-hidden="true" className="hidden sm:block h-1 shrink-0" />

        {/* Layer 3: Compact Mobile Composition / Intermediate Tablet / Cinematic Desktop Lockup */}
        <div className="relative z-10 w-full max-w-[1160px] mx-auto flex flex-col items-center justify-center text-center sm:my-auto">
          <AnimatePresence mode="wait" initial={true}>
            <motion.div
              key={activeSlide.id}
              data-testid="living-lockup-stage"
              data-active-word={activeWord}
              className="w-full flex flex-col items-center justify-center"
              initial={shouldReduceMotion ? { opacity: 0 } : undefined}
              animate={shouldReduceMotion ? { opacity: 1 } : undefined}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transition: { duration: 0.24, ease: 'easeIn' } }
              }
            >
              {/* Top Tracked Identity Label */}
              <motion.p
                data-testid="hero-top-label"
                className="max-w-[94vw] text-[#FDFBF9]/95 font-semibold uppercase text-[10px] sm:text-xs lg:text-[13px] leading-tight mb-[8px] sm:mb-2.5 px-1 whitespace-nowrap drop-shadow-[0_2px_8px_rgba(67,4,17,0.8)]"
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : {
                        opacity: 0,
                        y: 4,
                        letterSpacing: isMobileViewport ? '0.12em' : '0.19em',
                      }
                }
                animate={
                  shouldReduceMotion
                    ? {
                        opacity: 1,
                        letterSpacing: isMobileViewport
                          ? '0.15em'
                          : isTabletViewport
                            ? '0.21em'
                            : '0.25em',
                      }
                    : {
                        opacity: 1,
                        y: 0,
                        letterSpacing: isMobileViewport
                          ? '0.16em'
                          : isTabletViewport
                            ? '0.22em'
                            : '0.26em',
                      }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.15 }
                    : {
                        duration: 0.5,
                        delay: 0.55,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
              >
                {activeSlide.topLabel}
              </motion.p>

              {/* Lockup Core: Tightly Grouped Outline Echoes + Solid Word + Integrated Rounded Gold Badge */}
              <div
                data-testid="hero-lockup-core"
                onMouseEnter={() => {
                  if (!shouldReduceMotion && !isMobileViewport) setIsLockupHovered(true);
                }}
                onMouseLeave={() => setIsLockupHovered(false)}
                style={
                  svgMetrics.lockupWidthCss
                    ? { maxWidth: `min(90vw, ${svgMetrics.lockupWidthCss})` }
                    : undefined
                }
                className="relative w-full sm:max-w-[660px] md:max-w-[700px] lg:max-w-[960px] xl:max-w-[1080px] py-[15px] sm:py-[3.5%] lg:py-[4.2%] flex items-center justify-center cursor-default"
              >
                {/* Upper Transparent Outline Echo */}
                <motion.div
                  aria-hidden="true"
                  data-testid="hero-outline-upper"
                  className="absolute inset-x-0 flex items-center justify-center pointer-events-none z-10"
                  initial={
                    shouldReduceMotion
                      ? { opacity: 1, y: `-${svgMetrics.echoOffsetPct}%` }
                      : { opacity: 0, y: '0%' }
                  }
                  animate={
                    shouldReduceMotion
                      ? { opacity: 1, y: `-${svgMetrics.echoOffsetPct}%` }
                      : {
                          opacity: 1,
                          y: `calc(-${svgMetrics.echoOffsetPct}% + ${upperHoverOffset}px)`,
                        }
                  }
                  transition={
                    isLockupHovered
                      ? { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                      : shouldReduceMotion
                        ? { duration: 0.15 }
                        : {
                            duration: 0.68,
                            delay: 0.18,
                            ease: [0.22, 1, 0.36, 1],
                          }
                  }
                >
                  <svg
                    viewBox={`0 0 ${svgMetrics.viewBoxWidth} ${svgMetrics.viewBoxHeight}`}
                    className="w-full h-auto overflow-visible block"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <defs>
                      <clipPath id={upperClipId}>
                        <rect
                          x="0"
                          y="0"
                          width={svgMetrics.viewBoxWidth}
                          height={svgMetrics.sliceClipHeight}
                        />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${upperClipId})`}>
                      <LockupWordText
                        word={activeWord}
                        isOutline={true}
                        viewBoxWidth={svgMetrics.viewBoxWidth}
                        viewBoxHeight={svgMetrics.viewBoxHeight}
                        fontSize={svgMetrics.fontSize}
                        letterSpacing={svgMetrics.letterSpacing}
                        strokeWidth={svgMetrics.strokeWidth}
                      />
                    </g>
                  </svg>
                </motion.div>

                {/* Lower Transparent Outline Echo */}
                <motion.div
                  aria-hidden="true"
                  data-testid="hero-outline-lower"
                  className="absolute inset-x-0 flex items-center justify-center pointer-events-none z-10"
                  initial={
                    shouldReduceMotion
                      ? { opacity: 1, y: `${svgMetrics.echoOffsetPct}%` }
                      : { opacity: 0, y: '0%' }
                  }
                  animate={
                    shouldReduceMotion
                      ? { opacity: 1, y: `${svgMetrics.echoOffsetPct}%` }
                      : {
                          opacity: 1,
                          y: `calc(${svgMetrics.echoOffsetPct}% + ${lowerHoverOffset}px)`,
                        }
                  }
                  transition={
                    isLockupHovered
                      ? { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                      : shouldReduceMotion
                        ? { duration: 0.15 }
                        : {
                            duration: 0.68,
                            delay: 0.2,
                            ease: [0.22, 1, 0.36, 1],
                          }
                  }
                >
                  <svg
                    viewBox={`0 0 ${svgMetrics.viewBoxWidth} ${svgMetrics.viewBoxHeight}`}
                    className="w-full h-auto overflow-visible block"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <defs>
                      <clipPath id={lowerClipId}>
                        <rect
                          x="0"
                          y={svgMetrics.viewBoxHeight - svgMetrics.sliceClipHeight}
                          width={svgMetrics.viewBoxWidth}
                          height={svgMetrics.sliceClipHeight}
                        />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#${lowerClipId})`}>
                      <LockupWordText
                        word={activeWord}
                        isOutline={true}
                        viewBoxWidth={svgMetrics.viewBoxWidth}
                        viewBoxHeight={svgMetrics.viewBoxHeight}
                        fontSize={svgMetrics.fontSize}
                        letterSpacing={svgMetrics.letterSpacing}
                        strokeWidth={svgMetrics.strokeWidth}
                      />
                    </g>
                  </svg>
                </motion.div>

                {/* Central Solid Heavy-Condensed Word */}
                <motion.div
                  data-testid="hero-solid-word"
                  role="img"
                  aria-label={activeWord}
                  className="relative z-20 w-full flex items-center justify-center"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.15 }
                      : {
                          duration: 0.65,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  <svg
                    viewBox={`0 0 ${svgMetrics.viewBoxWidth} ${svgMetrics.viewBoxHeight}`}
                    className="w-full h-auto overflow-visible block drop-shadow-[0_10px_32px_rgba(67,4,17,0.55)]"
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <LockupWordText
                      word={activeWord}
                      isOutline={false}
                      viewBoxWidth={svgMetrics.viewBoxWidth}
                      viewBoxHeight={svgMetrics.viewBoxHeight}
                      fontSize={svgMetrics.fontSize}
                      letterSpacing={svgMetrics.letterSpacing}
                      strokeWidth={0}
                    />
                  </svg>
                </motion.div>

                {/* Approved Warm Gold (#D4AF37) Moderately Rounded Rectangular Centre Badge */}
                <motion.div
                  data-testid="hero-centre-badge"
                  className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.15 }
                      : {
                          duration: 0.5,
                          delay: 0.42,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  <span
                    data-testid="hero-badge-pill"
                    style={{ fontFamily: HERO_BADGE_FONT_FAMILY }}
                    className="inline-flex items-center justify-center rounded-[5px] sm:rounded-[8px] bg-[#D4AF37] text-[#430411] font-bold uppercase tracking-[0.1em] sm:tracking-[0.18em] lg:tracking-[0.2em] text-[7.5px] sm:text-xs lg:text-[14px] min-h-[15px] sm:min-h-[34px] lg:min-h-[40px] px-2 py-[2px] sm:px-4 sm:py-1.5 lg:px-5 lg:py-2 shadow-[0_6px_16px_rgba(67,4,17,0.52)] sm:shadow-[0_8px_24px_rgba(67,4,17,0.58)] whitespace-nowrap leading-none"
                  >
                    {activeSlide.badgeText}
                  </span>
                </motion.div>
              </div>

              {/* Bottom Tracked Supporting Pillars Label */}
              <motion.p
                data-testid="hero-bottom-label"
                className="max-w-[94vw] text-[#FDFBF9]/95 font-medium uppercase text-[10px] sm:text-xs lg:text-[13px] leading-tight mt-[8px] sm:mt-2.5 px-1 whitespace-nowrap drop-shadow-[0_2px_8px_rgba(67,4,17,0.8)]"
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : {
                        opacity: 0,
                        y: -3,
                        letterSpacing: isMobileViewport ? '0.11em' : '0.18em',
                      }
                }
                animate={
                  shouldReduceMotion
                    ? {
                        opacity: 1,
                        letterSpacing: isMobileViewport
                          ? '0.14em'
                          : isTabletViewport
                            ? '0.2em'
                            : '0.24em',
                      }
                    : {
                        opacity: 1,
                        y: 0,
                        letterSpacing: isMobileViewport
                          ? '0.15em'
                          : isTabletViewport
                            ? '0.21em'
                            : '0.25em',
                      }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.15 }
                    : {
                        duration: 0.5,
                        delay: 0.58,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
              >
                {activeSlide.bottomLabel}
              </motion.p>
            </motion.div>
          </AnimatePresence>

          {/* Mobile-First Concise Supporting Copy & Connected Action Group */}
          {isMobileViewport && (
            <div className="sm:hidden w-full max-w-[320px] mx-auto mt-[16px] flex flex-col items-center">
              {mobileSupportingText && (
                <p
                  data-testid="hero-mobile-supporting-copy"
                  className="font-body-md text-[13px] leading-[1.45] text-[#FDFBF9]/90 text-center"
                  style={{ textWrap: 'balance' }}
                >
                  {mobileSupportingText}
                </p>
              )}

              {(hasPrimaryCta || hasSecondaryCta) && (
                <div className="w-full mt-[12px] flex flex-col items-center gap-[8px]">
                  {hasPrimaryCta && (
                    <Link
                      to="/portal"
                      data-testid="hero-mobile-primary-cta"
                      className="w-full max-w-[252px] min-h-[44px] h-[44px] px-5 rounded-[8px] inline-flex items-center justify-center gap-2 bg-[#D4AF37] text-[#430411] font-body-md font-bold text-sm hover:bg-[#E1BE4C] transition-colors shadow-[0_6px_20px_rgba(67,4,17,0.5)] whitespace-nowrap"
                    >
                      <span>{HERO_MOBILE_PRIMARY_CTA_LABEL}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  )}
                  {hasSecondaryCta && (
                    <a
                      href="#schedule"
                      onClick={handleScheduleAnchorClick}
                      data-testid="hero-mobile-secondary-link"
                      className="min-h-[38px] px-4 inline-flex items-center justify-center gap-1.5 text-[#FDFBF9]/95 hover:text-white font-body-md font-semibold text-xs tracking-wide underline underline-offset-4 decoration-[#B99A68]/85 transition-colors whitespace-nowrap"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                      <span>{HERO_MOBILE_SECONDARY_CTA_LABEL}</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Coordinated Bottom Control & Progress Dock */}
        {isMobileViewport ? (
          <div
            data-testid="hero-mobile-control-dock"
            className="relative z-20 w-full max-w-[320px] mx-auto mt-[14px] flex flex-col items-center gap-1"
          >
            {/* Row 1: Subtle 2px Gold Progress Line */}
            {enableSlideDemo && (
              <div
                aria-label="Hero slideshow progress"
                data-testid="hero-slide-progress-track"
                className="w-[132px] mx-auto h-[2px] rounded-full bg-white/15 overflow-hidden"
              >
                {!shouldReduceMotion ? (
                  <div
                    key={slideEpoch}
                    data-testid="hero-slide-progress-fill"
                    className="w-full h-full bg-[#D4AF37] origin-left"
                    style={
                      slidePhase === 'viewing'
                        ? {
                            animationName: 'asfHeroProgressFill',
                            animationDuration: `${HERO_VIEWING_DURATION_MS}ms`,
                            animationTimingFunction: 'linear',
                            animationFillMode: 'forwards',
                            animationPlayState: progressAnimationPlayState,
                          }
                        : { transform: 'scaleX(0)' }
                    }
                  />
                ) : (
                  <div
                    data-testid="hero-slide-progress-fill"
                    className="h-full bg-[#D4AF37]"
                    style={{
                      width: `${((activeSlideIndex + 1) / HERO_PROTOTYPE_SLIDES.length) * 100}%`,
                    }}
                  />
                )}
              </div>
            )}

            {/* Row 2: Compact Navigation Cluster (Prev · Indicators · Next) */}
            {enableSlideDemo && (
              <div
                aria-label="Hero slide navigation"
                className="flex items-center justify-center gap-2 mt-0.5"
              >
                <button
                  type="button"
                  onClick={() => handleSelectSlide(activeSlideIndex - 1)}
                  aria-label="Previous slide"
                  className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-full inline-flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-1" role="tablist" aria-label="Hero slides">
                  {HERO_PROTOTYPE_SLIDES.map((slide, idx) => {
                    const isActive = idx === activeSlideIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Slide ${idx + 1}: ${slide.activeWord}`}
                        onClick={() => handleSelectSlide(idx)}
                        className="min-w-[32px] min-h-[36px] px-1 inline-flex items-center justify-center rounded-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                      >
                        <span
                          className={`h-[3px] rounded-full transition-all duration-300 ${
                            isActive ? 'w-5 bg-[#D4AF37]' : 'w-1.5 bg-white/35 hover:bg-white/60'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectSlide(activeSlideIndex + 1)}
                  aria-label="Next slide"
                  className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-full inline-flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Row 3: Discreet Icon-Only Pause/Play + Secondary Counter */}
            {enableSlideDemo && (
              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleUserPause}
                  aria-pressed={isUserPaused}
                  aria-label={isUserPaused ? 'Play slideshow' : 'Pause slideshow'}
                  data-testid="hero-pause-toggle"
                  className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-full inline-flex items-center justify-center border border-[#F3E8EA]/20 bg-[#5B0617]/70 hover:bg-[#5B0617] active:bg-[#5B0617] text-[#FDFBF9]/90 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  {isUserPaused ? (
                    <Play
                      className="w-3.5 h-3.5 text-[#D4AF37] translate-x-[0.5px]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Pause className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                  )}
                </button>

                <span
                  data-testid="hero-slide-counter"
                  className="font-mono tabular-nums text-[10px] leading-none tracking-[0.14em] text-[#F3E8EA]/80 whitespace-nowrap select-none"
                >
                  {`${formatSlideNumber(activeSlideIndex)} / ${formatSlideNumber(HERO_PROTOTYPE_SLIDES.length - 1)}`}
                </span>
              </div>
            )}

            {/* Discreet Unboxed Classic CMS Hero Recovery Control */}
            {onSwitchToClassic && (
              <button
                type="button"
                onClick={onSwitchToClassic}
                data-testid="hero-classic-switch"
                className="-mt-1 min-h-[36px] px-2.5 inline-flex items-center justify-center gap-1.5 text-[10px] leading-none font-medium tracking-[0.08em] text-[#F3E8EA]/75 hover:text-white hover:underline decoration-[#B99A68]/50 underline-offset-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] whitespace-nowrap"
              >
                <Layers className="w-3 h-3 text-[#B99A68]" aria-hidden="true" />
                <span>Classic CMS Hero</span>
              </button>
            )}
          </div>
        ) : (
          <div className="relative z-20 w-full max-w-6xl mx-auto mt-0 pt-4 flex flex-col gap-3">
            {enableSlideDemo && (
              <div
                aria-label="Hero slideshow progress"
                data-testid="hero-slide-progress-track"
                className="w-full max-w-[280px] lg:max-w-[300px] mx-auto h-[2px] bg-white/20 overflow-hidden"
              >
                {!shouldReduceMotion ? (
                  <div
                    key={slideEpoch}
                    data-testid="hero-slide-progress-fill"
                    className="w-full h-full bg-[#D4AF37] origin-left"
                    style={
                      slidePhase === 'viewing'
                        ? {
                            animationName: 'asfHeroProgressFill',
                            animationDuration: `${HERO_VIEWING_DURATION_MS}ms`,
                            animationTimingFunction: 'linear',
                            animationFillMode: 'forwards',
                            animationPlayState: progressAnimationPlayState,
                          }
                        : { transform: 'scaleX(0)' }
                    }
                  />
                ) : (
                  <div
                    data-testid="hero-slide-progress-fill"
                    className="h-full bg-[#D4AF37]"
                    style={{
                      width: `${((activeSlideIndex + 1) / HERO_PROTOTYPE_SLIDES.length) * 100}%`,
                    }}
                  />
                )}
              </div>
            )}

            {/* Tablet/Desktop Unified Control Bar (Preserved) */}
            <div className="flex flex-row items-center justify-between gap-4">
              {/* Left Cluster: Pause/Play + Slide Counter */}
              <div className="flex items-center justify-start gap-3 min-w-[160px]">
                {enableSlideDemo ? (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleToggleUserPause}
                      aria-pressed={isUserPaused}
                      aria-label={isUserPaused ? 'Resume slideshow' : 'Pause slideshow'}
                      data-testid="hero-pause-toggle"
                      className="min-h-[44px] px-3 inline-flex items-center gap-2 border border-[#F3E8EA]/25 bg-[#5B0617]/75 hover:bg-[#5B0617] text-[#FDFBF9] hover:text-white text-[11px] font-medium uppercase tracking-[0.16em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                    >
                      {isUserPaused ? (
                        <Play className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                      ) : (
                        <Pause className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                      )}
                      <span>{isUserPaused ? 'Play' : 'Pause'}</span>
                    </button>

                    <span
                      data-testid="hero-slide-counter"
                      className="font-mono tabular-nums text-xs tracking-[0.18em] text-[#F3E8EA]/90 whitespace-nowrap"
                    >
                      {`${formatSlideNumber(activeSlideIndex)} / ${formatSlideNumber(HERO_PROTOTYPE_SLIDES.length - 1)}`}
                    </span>
                  </div>
                ) : (
                  <div aria-hidden="true" />
                )}
              </div>

              {/* Centre Cluster: Prev + 3 Numbered Slide Tabs + Next */}
              {enableSlideDemo && (
                <div
                  aria-label="Hero direction slide switcher"
                  className="flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => handleSelectSlide(activeSlideIndex - 1)}
                    aria-label="Previous slide"
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
                    {HERO_PROTOTYPE_SLIDES.map((slide, idx) => {
                      const isActive = idx === activeSlideIndex;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          aria-label={`Slide ${idx + 1}: ${slide.activeWord}`}
                          onClick={() => handleSelectSlide(idx)}
                          className={`min-w-[40px] min-h-[44px] px-2 inline-flex flex-col items-center justify-center text-[11px] font-mono tracking-widest transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] ${
                            isActive ? 'text-[#D4AF37] font-semibold' : 'text-[#F3E8EA]/80 hover:text-white'
                          }`}
                        >
                          <span>{formatSlideNumber(idx)}</span>
                          <span
                            className={`mt-1 h-[2px] transition-all duration-300 ${
                              isActive ? 'w-5 bg-[#D4AF37]' : 'w-2 bg-white/30'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectSlide(activeSlideIndex + 1)}
                    aria-label="Next slide"
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F3E8EA]/85 hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Right Cluster: Classic CMS Hero Recovery Switch */}
              {onSwitchToClassic ? (
                <div className="flex items-center justify-end min-w-[160px]">
                  <button
                    type="button"
                    onClick={onSwitchToClassic}
                    data-testid="hero-classic-switch"
                    className="min-h-[44px] px-3 inline-flex items-center gap-2 border border-[#F3E8EA]/25 bg-[#5B0617]/75 hover:bg-[#5B0617] text-[#FDFBF9] hover:text-white text-[11px] font-medium uppercase tracking-widest transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37] whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#B99A68]" aria-hidden="true" />
                    <span>Classic CMS Hero</span>
                  </button>
                </div>
              ) : (
                <div aria-hidden="true" className="min-w-[160px]" />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Preserved CMS Headline & Desktop/Tablet Primary Actions Bar below viewport lockup */}
      <div className="border-t border-[#B99A68]/25 bg-gradient-to-b from-[#5B0617] to-[#430411] px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-5">
          <div className="max-w-2xl">
            <h1 className="font-display-reading text-xl sm:text-3xl text-[#FDFBF9] tracking-tight">
              {hasCmsHeadline ? hero.headline : ''}
            </h1>
            {!isMobileViewport && hasSupportingText && (
              <p className="hidden sm:block mt-1.5 font-body-md text-sm sm:text-base text-[#F3E8EA]/90 leading-relaxed">
                {hero.supportingText}
              </p>
            )}
          </div>

          {!isMobileViewport && (hasPrimaryCta || hasSecondaryCta) && (
            <div className="hidden sm:flex flex-row items-center gap-3 shrink-0">
              {hasPrimaryCta && (
                <Link
                  to="/portal"
                  className="inline-flex items-center justify-center gap-2 bg-[#D4AF37] text-[#430411] font-body-md font-bold h-[46px] px-6 hover:bg-[#E1BE4C] transition-colors whitespace-nowrap"
                >
                  <span>{hero.primaryCtaText}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              )}
              {hasSecondaryCta && (
                <a
                  href="#schedule"
                  onClick={handleScheduleAnchorClick}
                  className="inline-flex items-center justify-center gap-2 border border-[#F3E8EA]/30 text-[#FDFBF9] font-body-md font-semibold h-[46px] px-6 hover:bg-[#5B0617] transition-colors whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-[#B99A68]" aria-hidden="true" />
                  <span>{hero.secondaryCtaText}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
