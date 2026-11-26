/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useWebsiteCopy } from '../../../hooks/useWebsiteCopy';
import { CtaSectionCopy } from '../../../types/websiteCopy';

interface CTASectionProps {
  ctaContent?: CtaSectionCopy;
}

const CONCEPT_A_EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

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

export default function CTASection({ ctaContent }: CTASectionProps = {}) {
  const { cta: fallbackCta } = useWebsiteCopy();
  const cta = ctaContent ?? fallbackCta;
  const shouldReduceMotion = useReducedMotion();

  const canAnimateInView =
    !shouldReduceMotion &&
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function';

  const headingLines = (cta?.heading ?? '').split('\n');
  const textParagraphs = (cta?.text ?? '').split('\n\n').filter((p) => p.trim().length > 0);

  const handleVisitClick = useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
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
      id="cta"
      data-section-id="cta"
      aria-labelledby="cta-heading"
      className="scroll-mt-20 bg-[#430411] text-[#FFFFFF] py-20 sm:py-24 lg:py-32 relative overflow-x-clip border-t border-[#5B0617]"
    >
      {/* Subtle ambient lighting */}
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-[#5B0617]/30 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10">
        <motion.div
          initial={canAnimateInView ? { opacity: 0.9, y: 14 } : false}
          whileInView={canAnimateInView ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.48, ease: CONCEPT_A_EASE }}
          className="max-w-3xl mx-auto text-center flex flex-col items-center gap-8"
        >
          {/* Editorial Register Badge */}
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#5B0617] border border-[#B99A68]/30">
            <AnglicanCrossMark className="w-3.5 h-3.5 text-[#B99A68]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#F3E8EA] font-medium">
              ASF FUTA · Anglican Communion
            </span>
          </div>

          <div className="space-y-4">
            <h2
              id="cta-heading"
              className="font-sans font-bold text-[36px] sm:text-[46px] md:text-[52px] lg:text-[58px] text-[#FFFFFF] leading-[1.08] tracking-[-0.03em]"
              style={{ textWrap: 'balance' }}
            >
              {headingLines.map((line, idx) => (
                <React.Fragment key={idx}>
                  {line}
                  {idx < headingLines.length - 1 && <br />}
                </React.Fragment>
              ))}
            </h2>

            <div className="flex items-center justify-center gap-2 pt-1" aria-hidden="true">
              <span className="h-[2px] w-12 bg-[#5B0617]" />
              <span className="h-[2px] w-4 bg-[#B99A68]" />
              <span className="h-[2px] w-12 bg-[#5B0617]" />
            </div>
          </div>

          <div className="font-body-reading text-[17px] sm:text-[19px] lg:text-[20px] text-[#F3E8EA]/90 leading-[1.7] max-w-[56ch] space-y-3">
            {textParagraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {/* Action Button Pair: Primary Portal CTA + Verified Anchor Secondary CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-2 w-full max-w-md">
            <Link
              to="/portal"
              data-testid="cta-portal-button"
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 min-h-[48px] px-8 py-3.5 rounded-[4px] bg-[#FFFFFF] hover:bg-[#F3E8EA] text-[#430411] font-sans text-[15px] font-bold tracking-[-0.01em] transition-colors duration-150 shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
            >
              <span>{cta?.ctaButtonText ?? ''}</span>
              <ArrowRight
                className={
                  shouldReduceMotion
                    ? 'w-4 h-4 text-[#5B0617]'
                    : 'w-4 h-4 text-[#5B0617] transition-transform duration-150 group-hover:translate-x-0.5'
                }
                aria-hidden="true"
              />
            </Link>

            <a
              href="#visit"
              onClick={handleVisitClick}
              data-testid="cta-visit-button"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3.5 rounded-[4px] bg-transparent hover:bg-white/10 text-[#FFFFFF] border border-[#FFFFFF]/25 font-sans text-[14.5px] font-semibold tracking-[-0.01em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B99A68]"
            >
              <span>Review Visit Information</span>
            </a>
          </div>

          <div className="pt-6 border-t border-[#FFFFFF]/15 flex flex-col items-center gap-1.5 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#B99A68]">
              Christ at the Centre · Campus Fellowship
            </p>
            <p className="font-sans text-[13px] text-[#F3E8EA]/70">
              Federal University of Technology, Akure, Ondo State, Nigeria
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
