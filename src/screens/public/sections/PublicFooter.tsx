import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../../../components/Logo';

interface SocialLinkConfig {
  platform: string;
  url: string;
  ariaLabel: string;
  icon: React.ReactNode;
}

const socialLinks: SocialLinkConfig[] = [
  {
    platform: 'YouTube',
    url: 'https://www.youtube.com/@ASFFUTA',
    ariaLabel: 'Follow ASF FUTA on YouTube',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"></path>
        <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="currentColor"></polygon>
      </svg>
    ),
  },
  {
    platform: 'Facebook',
    url: 'https://www.facebook.com/Asffutang',
    ariaLabel: 'Follow ASF FUTA on Facebook',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
      </svg>
    ),
  },
  {
    platform: 'Instagram',
    url: 'https://www.instagram.com/asffutang',
    ariaLabel: 'Follow ASF FUTA on Instagram',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
      </svg>
    ),
  },
  {
    platform: 'TikTok',
    url: 'https://www.tiktok.com/@asffuta',
    ariaLabel: 'Follow ASF FUTA on TikTok',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"></path>
      </svg>
    ),
  },
  {
    platform: 'Spotify',
    url: 'https://open.spotify.com/show/5CUi8IJ5XD600oKA6hSe4k',
    ariaLabel: 'Listen to ASF FUTA on Spotify',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10"></circle>
        <path d="M8 14.5c2.5-1 5.5-1 8 0"></path>
        <path d="M6.5 11.5c3-1.5 8-1.5 11 0"></path>
        <path d="M9.5 8.5c2-1 5-1 7 0"></path>
      </svg>
    ),
  },
  {
    platform: 'Telegram',
    url: 'https://t.me/ASFFUTA',
    ariaLabel: 'Join ASF FUTA on Telegram',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="22" y1="2" x2="11" y2="13"></line>
        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
      </svg>
    ),
  },
  {
    platform: 'WhatsApp',
    url: 'https://wa.me/2348033646293',
    ariaLabel: 'Join ASF FUTA on WhatsApp',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
      </svg>
    ),
  },
];

export default function PublicFooter() {
  const currentYear = new Date().getFullYear();

  const handleSectionLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: string
  ) => {
    const el =
      document.querySelector(`[data-section-id="${sectionId}"]`) ||
      document.getElementById(sectionId);
    if (el) {
      e.preventDefault();
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <footer id="public-footer" className="w-full bg-[#18181B] text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 font-body-md scroll-mt-20">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 lg:gap-8">
        
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center gap-2.5 mb-1">
            <Logo size="sm" theme="white" variant="futa" />
          </div>
          <p className="text-white/70 leading-relaxed max-w-sm">
            Anglican Students&apos; Fellowship<br/>
            Federal University of Technology, Akure
          </p>
        </div>
        
        <div className="flex flex-col gap-3.5">
          <span className="font-bold text-white mb-1">Explore</span>
          <a
            href="#about"
            onClick={(e) => handleSectionLinkClick(e, 'about')}
            className="text-white/70 hover:text-white transition-colors py-0.5"
          >
            About ASF
          </a>
          <a
            href="#schedule"
            onClick={(e) => handleSectionLinkClick(e, 'schedule')}
            className="text-white/70 hover:text-white transition-colors py-0.5"
          >
            Events
          </a>
          <a
            href="#life"
            onClick={(e) => handleSectionLinkClick(e, 'life')}
            className="text-white/70 hover:text-white transition-colors py-0.5"
          >
            Life at ASF
          </a>
          <a
            href="#visit"
            onClick={(e) => handleSectionLinkClick(e, 'visit')}
            className="text-white/70 hover:text-white transition-colors py-0.5"
          >
            Visit Us
          </a>
        </div>
        
        <div className="flex flex-col gap-3.5">
          <span className="font-bold text-white mb-1">Connect</span>
          <span className="text-white/70 py-0.5">Sundays · 8:00 AM</span>
          <span className="text-white/70 py-0.5">FUTA Campus, Akure</span>
          <a
            href="#visit"
            onClick={(e) => handleSectionLinkClick(e, 'visit')}
            className="text-white/70 hover:text-white transition-colors py-0.5"
          >
            First-Time Guests
          </a>
        </div>
        
        <div className="flex flex-col gap-3.5">
          <span className="font-bold text-white mb-1">More</span>
          <a 
            href="#visit" 
            onClick={(e) => handleSectionLinkClick(e, 'visit')}
            className="text-white/70 hover:text-white transition-colors py-0.5"
          >
            Support ASF
          </a>
          <Link to="/portal" className="text-white/70 hover:text-white transition-colors flex items-center gap-1 group py-0.5">
            Member App
          </Link>
        </div>

      </div>

      {/* Connect With Us Section */}
      <div className="max-w-7xl mx-auto mt-12 pt-10 border-t border-white/10 space-y-4">
        <div>
          <h3 className="font-bold text-white text-base sm:text-lg">Connect With Us</h3>
          <p className="text-white/70 text-xs sm:text-sm mt-1 max-w-xl">
            Stay connected with ASF FUTA. Follow our activities, worship with us online, and be part of our growing community.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {socialLinks.map((link) => (
            <a
              key={link.platform}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.ariaLabel}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-[4px] bg-white/5 hover:bg-[#5B0617] text-white/80 hover:text-white border border-white/10 hover:border-[#B99A68]/50 flex items-center justify-center transition-all focus:outline-none focus:ring-2 focus:ring-white/50"
            >
              {link.icon}
            </a>
          ))}
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-white/60 text-xs">
        <span>&copy; {currentYear} ASF FUTA. All rights reserved.</span>
        <span>Powered by ASF FUTA</span>
      </div>
    </footer>
  );
}
