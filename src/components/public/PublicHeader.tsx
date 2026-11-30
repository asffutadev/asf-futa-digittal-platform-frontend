import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../Logo';

export default function PublicHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  // Manage Escape dismissal for mobile menu and return focus to trigger
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY < 200) {
        setActiveSection('');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    if (typeof IntersectionObserver === 'undefined') {
      return () => {
        window.removeEventListener('scroll', handleScroll);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-section-id');
            if (sectionId) {
              setActiveSection(sectionId);
            }
          }
        });
      },
      {
        root: null,
        rootMargin: '-15% 0px -50% 0px',
        threshold: 0.1,
      }
    );

    const sectionIds = ['about', 'schedule', 'life', 'visit'];
    const observeTargets = () => {
      sectionIds.forEach((id) => {
        const el = document.querySelector(`[data-section-id="${id}"]`);
        if (el) observer.observe(el);
      });
    };

    observeTargets();
    const timer = setTimeout(observeTargets, 500);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
      observer.disconnect();
    };
  }, []);

  const scrollToSection = (e: React.MouseEvent, sectionId: string) => {
    e.preventDefault();
    setIsMenuOpen(false);
    setActiveSection(sectionId);
    const element = document.querySelector(`[data-section-id="${sectionId}"]`);
    if (element) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      element.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  const navItems = [
    { id: 'about', label: 'About ASF' },
    { id: 'schedule', label: 'Schedule' },
    { id: 'life', label: 'Life at ASF' },
    { id: 'visit', label: 'Visit Us' },
  ];

  return (
    <>
      <header className="w-full top-0 sticky bg-white/90 backdrop-blur-md border-b border-stone-200 flex items-center justify-between px-4 sm:px-6 lg:px-8 h-20 z-50 shadow-sm">
        <Link 
          to="/" 
          className="flex items-center group transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B0617] rounded-lg min-h-[44px] py-1" 
          aria-label="ASF FUTA Home"
          id="public-header-brand-logo"
        >
          <Logo size="sm" theme="maroon" variant="futa" />
        </Link>
        
        {/* Mobile Menu Trigger */}
        <button 
          ref={menuTriggerRef}
          type="button"
          id="public-mobile-menu-trigger"
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
          aria-controls="public-mobile-nav"
          className="md:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-700 hover:bg-stone-100 rounded-xl active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617]" 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
        >
          {isMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
        
        {/* Desktop Nav */}
        <nav 
          aria-label="Public Navigation" 
          id="public-desktop-nav" 
          className="hidden md:flex items-center gap-2 lg:gap-6"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button 
                key={item.id}
                id={`public-nav-${item.id}`}
                type="button" 
                aria-current={isActive ? 'true' : undefined}
                className={`min-h-[44px] px-2.5 lg:px-3 py-2 inline-flex items-center justify-center font-body-md transition-all cursor-pointer relative rounded-lg focus-visible:outline-2 focus-visible:outline-[#5B0617] ${
                  isActive 
                    ? 'text-[#5B0617] font-bold border-b-2 border-[#5B0617] rounded-b-none' 
                    : 'font-medium text-stone-600 hover:text-[#5B0617]'
                }`} 
                onClick={(e) => scrollToSection(e, item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
        
        {/* CTA */}
        <div className="hidden md:flex items-center">
          <Link 
            to="/portal" 
            id="public-desktop-portal-link"
            className="inline-flex items-center justify-center bg-[#18181B] text-white font-body-md font-semibold h-[44px] min-h-[44px] px-6 rounded-[4px] hover:bg-[#27272A] transition-colors shadow-xs focus-visible:outline-2 focus-visible:outline-[#5B0617]"
          >
            Member App
          </Link>
        </div>
      </header>
      
      {/* Mobile Menu Region */}
      <nav 
        id="public-mobile-nav"
        aria-label="Mobile Navigation"
        aria-hidden={!isMenuOpen}
        className={`fixed inset-0 z-40 bg-white md:hidden pt-24 px-6 flex flex-col gap-8 transition-[opacity,visibility] duration-300 ${isMenuOpen ? 'opacity-100 pointer-events-auto visible' : 'opacity-0 pointer-events-none invisible'}`}
      >
        <div className="flex flex-col gap-4">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button 
                key={item.id}
                id={`public-mobile-nav-${item.id}`}
                type="button" 
                aria-current={isActive ? 'true' : undefined}
                className={`min-h-[44px] py-2 font-display-reading text-2xl sm:text-3xl border-b border-stone-100 text-left cursor-pointer transition-colors flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[#5B0617] rounded-[2px] ${
                  isActive 
                    ? 'text-[#5B0617] font-bold' 
                    : 'text-[#18181B] hover:text-[#5B0617]'
                }`} 
                onClick={(e) => scrollToSection(e, item.id)}
              >
                {isActive && <span className="h-px w-5 bg-[#B99A68] shrink-0" aria-hidden="true" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <Link 
            to="/portal" 
            id="public-mobile-portal-link"
            onClick={() => setIsMenuOpen(false)}
            className="w-full inline-flex items-center justify-center bg-[#5B0617] text-white font-body-md font-semibold h-[52px] min-h-[48px] px-6 rounded-[4px] hover:bg-[#430411] transition-colors shadow-xs focus-visible:outline-2 focus-visible:outline-[#5B0617]"
          >
            Open Member App
          </Link>
        </div>
      </nav>
    </>
  );
}
