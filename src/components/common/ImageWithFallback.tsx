/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useId } from 'react';
import { MEDIA_CONFIG, MediaPreset } from '../../config/media.config';
import { imageCacheService } from '../../services/image/imageCache.service';
import { ImageOff } from 'lucide-react';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string;
  fallbackType?: 'eventHero' | 'bibleStudy' | 'worship' | 'userAvatar' | 'announcementBanner' | 'logoSeal';
  preset?: MediaPreset;
  aspectRatio?: string;
  objectFit?: 'cover' | 'contain' | 'fill' | 'none';
  alt: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  src,
  fallbackType = 'eventHero',
  preset = 'standard',
  aspectRatio = 'aspect-auto',
  objectFit = 'cover',
  alt,
  className = '',
  ...props
}) => {
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [displaySrc, setDisplaySrc] = useState<string>('');
  const [hasTriedFallback, setHasTriedFallback] = useState(false);
  const containerId = useId();

  useEffect(() => {
    let isMounted = true;
    setError(false);
    setLoading(true);
    setHasTriedFallback(false);

    const targetSrc = src && src.trim() !== ''
      ? MEDIA_CONFIG.getMediaUrl(
          src, 
          fallbackType as 'eventHero' | 'bibleStudy' | 'worship' | 'userAvatar' | 'announcementBanner',
          preset
        )
      : MEDIA_CONFIG.placeholders[fallbackType] || MEDIA_CONFIG.placeholders.eventHero;

    async function loadOfflineFirst() {
      // 1. Try to find local cached image
      const cached = await imageCacheService.getCachedImage(targetSrc);
      
      if (!isMounted) return;

      if (cached) {
        setDisplaySrc(cached);
        setLoading(false);

        // If online, check for updated remote content and refresh local cached version
        if (imageCacheService.isOnline()) {
          try {
            const fresh = await imageCacheService.cacheImage(targetSrc);
            if (fresh && fresh !== cached && isMounted) {
              setDisplaySrc(fresh);
            }
          } catch (e) {
            console.warn('[ImageWithFallback] Background update failed:', e);
          }
        }
      } else {
        // 2. Try to fetch remote image and cache if online
        if (imageCacheService.isOnline()) {
          try {
            const fresh = await imageCacheService.cacheImage(targetSrc);
            if (!isMounted) return;
            if (fresh) {
              setDisplaySrc(fresh);
              setLoading(false);
            } else {
              // Fetch failed, try raw remote source directly
              setDisplaySrc(targetSrc);
            }
          } catch (e) {
            if (isMounted) {
              setDisplaySrc(targetSrc);
            }
          }
        } else {
          // Offline and uncached - render fallback placeholder or target source
          if (isMounted) {
            setDisplaySrc(targetSrc);
            setLoading(false);
          }
        }
      }
    }

    loadOfflineFirst();

    // Monitor online network changes to trigger sync
    const unsubscribe = imageCacheService.onConnectivityChange((online) => {
      if (online && !displaySrc && targetSrc) {
        loadOfflineFirst();
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [src, fallbackType, preset]);

  const handleLoadComplete = () => {
    setLoading(false);
  };

  const handleError = () => {
    if (!hasTriedFallback) {
      setHasTriedFallback(true);
      const fallbackUrl = MEDIA_CONFIG.placeholders[fallbackType] || MEDIA_CONFIG.placeholders.eventHero;
      if (displaySrc !== fallbackUrl) {
        setDisplaySrc(fallbackUrl);
        setLoading(true);
        return;
      }
    }
    // If fallback also fails, mark error
    setError(true);
    setLoading(false);
  };

  const objectFitClass = {
    cover: 'object-cover',
    contain: 'object-contain',
    fill: 'object-fill',
    none: 'object-none'
  }[objectFit];

  return (
    <div className={`relative overflow-hidden ${aspectRatio} ${className}`} id={`img-container-${containerId}`}>
      {/* Shimmer skeleton loader */}
      {loading && (
        <div className="absolute inset-0 bg-[#E4E4E7] animate-pulse flex items-center justify-center text-[var(--color-text-light)]">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_1.5s_infinite]" />
        </div>
      )}

      {/* Error state layout preservation */}
      {error ? (
        <div className="absolute inset-0 bg-[#FAF8F5] border border-[var(--color-border)] flex flex-col items-center justify-center p-3 text-center">
          <ImageOff className="w-5 h-5 mb-1.5 text-[var(--color-text-light)] opacity-75" />
          <span className="text-[10px] font-medium text-[var(--color-text-secondary)] line-clamp-1 px-2" title={alt}>
            {alt || 'Asset unavailable'}
          </span>
        </div>
      ) : (
        displaySrc && (
          <img
            src={displaySrc}
            alt={alt}
            onLoad={handleLoadComplete}
            onError={handleError}
            referrerPolicy="no-referrer"
            className={`w-full h-full transition-all duration-300 ${objectFitClass} ${
              loading ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
            }`}
            {...props}
          />
        )
      )}
    </div>
  );
};

