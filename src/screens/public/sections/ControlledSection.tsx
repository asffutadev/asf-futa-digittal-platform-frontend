/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DynamicWebsiteSection } from '../../../types/websiteCopy';
import { ImageWithFallback } from '../../../components/common/ImageWithFallback';
import { getSafeAnchorProps } from '../../../utils/security';
import {
  ArrowRight,
  CheckCircle2,
  Quote as QuoteIcon,
  BookOpen,
  Calendar,
  Megaphone,
  HeartHandshake,
  Star,
} from 'lucide-react';

interface ControlledSectionProps {
  section: DynamicWebsiteSection;
}

export const ControlledSection: React.FC<ControlledSectionProps> = ({ section }) => {
  const { title, subtitle, description, imageUrl, items, configuration } = section;
  const {
    alignment = 'left',
    layout = 'text_image',
    background = 'default',
    showCta = false,
    ctaText = 'Learn More',
    ctaLink = '#visit',
    badge,
  } = configuration || {};

  // Background styling mapping following ASF Concept A editorial tokens
  const bgClasses: Record<string, string> = {
    default: 'bg-[#FDFBF9] text-[#242326]',
    subtle: 'bg-[#F4EFEA] text-[#242326] border-y border-[#E8E2DC]',
    brand: 'bg-[#430411] text-white selection:bg-[#B99A68] selection:text-[#430411]',
    accent: 'bg-[#F3E8EA]/55 text-[#242326] border-y border-[#D5CEC7]',
  };

  const isBrand = background === 'brand';
  const alignClass =
    alignment === 'center'
      ? 'text-center mx-auto'
      : alignment === 'right'
        ? 'text-right ml-auto'
        : 'text-left';

  const renderEditorialRegister = (label: string, centered = false) => (
    <div
      className={`inline-flex items-center gap-3 mb-4 ${
        centered ? 'justify-center' : ''
      }`}
    >
      <span className="h-px w-5 bg-[#B99A68]" aria-hidden="true" />
      <span
        className={`font-mono text-[11px] uppercase tracking-[0.18em] font-medium ${
          isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'
        }`}
      >
        {label}
      </span>
    </div>
  );

  // Render Section Based on Controlled Section Type
  switch (section.type) {
    case 'quote':
      return (
        <section
          className={`py-16 sm:py-24 px-5 sm:px-8 lg:px-10 ${bgClasses[background] || bgClasses.default}`}
          data-section-id={section.id}
        >
          <div className="max-w-4xl mx-auto text-center">
            <QuoteIcon
              className={`w-8 h-8 mx-auto mb-6 ${
                isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]/50'
              }`}
              aria-hidden="true"
            />
            <blockquote className="font-body-reading italic text-2xl sm:text-3xl lg:text-4xl font-medium leading-snug tracking-tight mb-6">
              &ldquo;{description || title}&rdquo;
            </blockquote>
            {subtitle && (
              <p
                className={`font-mono uppercase tracking-[0.18em] text-[11.5px] font-semibold ${
                  isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
        </section>
      );

    case 'callout':
      return (
        <section
          className={`py-14 sm:py-20 px-5 sm:px-8 lg:px-10 ${bgClasses[background] || bgClasses.default}`}
          data-section-id={section.id}
        >
          <div className="max-w-4xl mx-auto">
            <div
              className={`p-8 sm:p-12 rounded-[4px] border border-t-2 ${
                isBrand
                  ? 'bg-[#5B0617]/40 border-[#B99A68]/30 border-t-[#B99A68]'
                  : 'bg-[#FFFFFF] border-[#D5CEC7] border-t-[#5B0617] shadow-xs'
              }`}
            >
              {badge && renderEditorialRegister(badge)}
              <h2
                className={`text-2xl sm:text-3xl font-sans font-bold tracking-[-0.02em] mb-3 ${
                  isBrand ? 'text-white' : 'text-[#242326]'
                }`}
              >
                {title}
              </h2>
              {subtitle && (
                <p
                  className={`font-body-reading italic text-base sm:text-lg mb-3 ${
                    isBrand ? 'text-[#F3E8EA]' : 'text-[#5B0617]'
                  }`}
                >
                  {subtitle}
                </p>
              )}
              {description && (
                <p
                  className={`text-base leading-relaxed mb-6 ${
                    isBrand ? 'text-[#F3E8EA]/85' : 'text-[#242326]/80'
                  }`}
                >
                  {description}
                </p>
              )}
              {showCta && ctaLink && (
                <a
                  {...getSafeAnchorProps(ctaLink)}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-[4px] font-sans font-semibold text-sm transition-colors duration-150 ${
                    isBrand
                      ? 'bg-[#FFFFFF] text-[#430411] hover:bg-[#F3E8EA]'
                      : 'bg-[#5B0617] text-white hover:bg-[#430411]'
                  }`}
                >
                  {ctaText}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </section>
      );

    case 'scripture_highlight':
      return (
        <section
          className={`py-14 sm:py-20 px-5 sm:px-8 lg:px-10 ${bgClasses[background] || bgClasses.default}`}
          data-section-id={section.id}
        >
          <div className="max-w-4xl mx-auto">
            <div className="bg-[#FFFFFF] border border-[#D5CEC7] border-t-2 border-t-[#B99A68] rounded-[4px] p-8 sm:p-12 text-center relative">
              <div className="inline-flex items-center justify-center gap-2.5 mb-5">
                <BookOpen className="w-4 h-4 text-[#5B0617]" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5B0617] font-medium">
                  {badge || 'Scripture Highlight'}
                </span>
              </div>
              <h3 className="font-body-reading italic text-2xl sm:text-3xl text-[#242326] font-medium leading-relaxed mb-4">
                &ldquo;{description || title}&rdquo;
              </h3>
              <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#5B0617] font-semibold">
                {subtitle || title}
              </p>
              {showCta && (
                <div className="mt-6">
                  <a
                    {...getSafeAnchorProps(ctaLink || '/portal')}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#5B0617] hover:underline underline-offset-4 decoration-[#B99A68]"
                  >
                    {ctaText || 'Read in Bible'}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      );

    case 'feature_grid':
    case 'card_grid':
      return (
        <section
          className={`py-16 sm:py-24 px-5 sm:px-8 lg:px-10 ${bgClasses[background] || bgClasses.default}`}
          data-section-id={section.id}
        >
          <div className="max-w-[1200px] mx-auto">
            <div className={`max-w-3xl mb-12 sm:mb-14 ${alignClass}`}>
              {badge && renderEditorialRegister(badge, alignment === 'center')}
              <h2
                className={`text-2xl sm:text-4xl font-sans font-bold tracking-[-0.025em] mb-4 ${
                  isBrand ? 'text-white' : 'text-[#242326]'
                }`}
              >
                {title}
              </h2>
              {subtitle && (
                <p
                  className={`font-body-reading italic text-base sm:text-xl mb-2 ${
                    isBrand ? 'text-[#F3E8EA]' : 'text-[#5B0617]'
                  }`}
                >
                  {subtitle}
                </p>
              )}
              {description && (
                <p
                  className={`text-sm sm:text-base leading-relaxed ${
                    isBrand ? 'text-[#F3E8EA]/80' : 'text-[#5E5854]'
                  }`}
                >
                  {description}
                </p>
              )}
            </div>

            {items && items.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className={`p-6 sm:p-8 rounded-[4px] border transition-colors duration-200 ${
                      isBrand
                        ? 'bg-[#5B0617]/35 border-[#B99A68]/25 hover:border-[#B99A68]/50'
                        : 'bg-[#FFFFFF] border-[#D5CEC7] hover:border-[#B99A68]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#E8E2DC]/60">
                      <span
                        className={`font-mono tabular-nums text-[11px] font-semibold tracking-[0.16em] ${
                          isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      {idx % 4 === 0 ? (
                        <Star className={`w-4 h-4 ${isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'}`} aria-hidden="true" />
                      ) : idx % 4 === 1 ? (
                        <BookOpen className={`w-4 h-4 ${isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'}`} aria-hidden="true" />
                      ) : idx % 4 === 2 ? (
                        <HeartHandshake className={`w-4 h-4 ${isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'}`} aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className={`w-4 h-4 ${isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'}`} aria-hidden="true" />
                      )}
                    </div>
                    <h3
                      className={`text-lg sm:text-xl font-sans font-bold tracking-[-0.01em] mb-2 ${
                        isBrand ? 'text-white' : 'text-[#242326]'
                      }`}
                    >
                      {item.title}
                    </h3>
                    {item.description && (
                      <p
                        className={`text-sm leading-relaxed ${
                          isBrand ? 'text-[#F3E8EA]/80' : 'text-[#5E5854]'
                        }`}
                      >
                        {item.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      );

    case 'event_highlight':
    case 'announcement_highlight':
      return (
        <section
          className={`py-14 sm:py-20 px-5 sm:px-8 lg:px-10 ${bgClasses[background] || bgClasses.default}`}
          data-section-id={section.id}
        >
          <div className="max-w-5xl mx-auto">
            <div
              className={`p-8 sm:p-10 rounded-[4px] border border-t-2 flex flex-col md:flex-row items-start md:items-center gap-6 sm:gap-8 ${
                isBrand
                  ? 'bg-[#5B0617]/40 border-[#B99A68]/30 border-t-[#B99A68]'
                  : 'bg-[#FFFFFF] border-[#D5CEC7] border-t-[#5B0617] shadow-xs'
              }`}
            >
              <div className="w-12 h-12 rounded-[4px] flex items-center justify-center shrink-0 bg-[#5B0617] text-white border border-[#B99A68]/40">
                {section.type === 'event_highlight' ? (
                  <Calendar className="w-5 h-5 text-[#B99A68]" aria-hidden="true" />
                ) : (
                  <Megaphone className="w-5 h-5 text-[#B99A68]" aria-hidden="true" />
                )}
              </div>
              <div className="flex-1 text-left">
                {badge && (
                  <span
                    className={`inline-block font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] mb-1.5 ${
                      isBrand ? 'text-[#B99A68]' : 'text-[#5B0617]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
                <h3
                  className={`text-2xl font-sans font-bold tracking-[-0.015em] mb-2 ${
                    isBrand ? 'text-white' : 'text-[#242326]'
                  }`}
                >
                  {title}
                </h3>
                {subtitle && (
                  <p
                    className={`text-sm font-semibold mb-2 ${
                      isBrand ? 'text-[#F3E8EA]' : 'text-[#5B0617]'
                    }`}
                  >
                    {subtitle}
                  </p>
                )}
                {description && (
                  <p
                    className={`text-sm sm:text-base leading-relaxed ${
                      isBrand ? 'text-[#F3E8EA]/85' : 'text-[#5E5854]'
                    }`}
                  >
                    {description}
                  </p>
                )}
              </div>
              {showCta && (
                <div className="shrink-0">
                  <a
                    {...getSafeAnchorProps(ctaLink)}
                    className={`inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-[4px] text-sm font-semibold transition-colors ${
                      isBrand
                        ? 'bg-[#FFFFFF] text-[#430411] hover:bg-[#F3E8EA]'
                        : 'bg-[#5B0617] text-white hover:bg-[#430411]'
                    }`}
                  >
                    {ctaText}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      );

    case 'text_image':
    default: {
      const isReversed = layout === 'image_text';
      return (
        <section
          className={`py-16 sm:py-24 px-5 sm:px-8 lg:px-10 ${bgClasses[background] || bgClasses.default}`}
          data-section-id={section.id}
        >
          <div className="max-w-[1200px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className={`lg:col-span-7 ${isReversed ? 'lg:order-2' : 'lg:order-1'} ${alignClass}`}>
                {badge && renderEditorialRegister(badge, alignment === 'center')}
                <h2
                  className={`text-2xl sm:text-4xl font-sans font-bold tracking-[-0.025em] mb-4 ${
                    isBrand ? 'text-white' : 'text-[#242326]'
                  }`}
                >
                  {title}
                </h2>
                {subtitle && (
                  <p
                    className={`font-body-reading italic text-base sm:text-xl mb-3 ${
                      isBrand ? 'text-[#F3E8EA]' : 'text-[#5B0617]'
                    }`}
                  >
                    {subtitle}
                  </p>
                )}
                {description && (
                  <p
                    className={`text-sm sm:text-base leading-relaxed mb-8 ${
                      isBrand ? 'text-[#F3E8EA]/85' : 'text-[#242326]/80'
                    }`}
                  >
                    {description}
                  </p>
                )}
                {showCta && ctaLink && (
                  <a
                    {...getSafeAnchorProps(ctaLink)}
                    className={`inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-[4px] font-sans font-semibold text-sm transition-colors duration-150 ${
                      isBrand
                        ? 'bg-[#FFFFFF] text-[#430411] hover:bg-[#F3E8EA]'
                        : 'bg-[#5B0617] text-white hover:bg-[#430411]'
                    }`}
                  >
                    {ctaText}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>

              {imageUrl && (
                <div className={`lg:col-span-5 ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}>
                  <div className="relative rounded-[4px] overflow-hidden border border-[#D5CEC7] bg-white aspect-4/3">
                    <ImageWithFallback
                      src={imageUrl}
                      alt={title}
                      fallbackType="worship"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }
  }
};
