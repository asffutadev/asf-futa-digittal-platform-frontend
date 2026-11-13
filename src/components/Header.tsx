/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Bell, 
  Home, 
  Book, 
  BookOpen, 
  Music, 
  Calendar, 
  Megaphone 
} from 'lucide-react';
import Logo from './Logo';

export interface HeaderNavItem {
  id: string;
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  showOnMedium: boolean;
}

export const NAV_ITEMS: HeaderNavItem[] = [
  { id: 'home', label: 'Home', path: '/home', icon: Home, showOnMedium: true },
  { id: 'bible', label: 'Holy Bible', path: '/bible', icon: Book, showOnMedium: true },
  { id: 'bible-study', label: 'Bible Study', path: '/bible-study', icon: BookOpen, showOnMedium: false },
  { id: 'hymns', label: 'Hymns', path: '/hymns', icon: Music, showOnMedium: false },
  { id: 'events', label: 'Events', path: '/events', icon: Calendar, showOnMedium: true },
  { id: 'announcements', label: 'Announcements', path: '/announcements', icon: Megaphone, showOnMedium: true },
];

export function isRouteActive(currentPath: string, navPath: string): boolean {
  if (navPath === '/home') {
    return currentPath === '/home';
  }
  if (navPath === '/bible') {
    // Disambiguate /bible from /bible-study
    if (currentPath === '/bible-study' || currentPath.startsWith('/bible-study/')) {
      return false;
    }
    return currentPath === '/bible' || currentPath.startsWith('/bible/');
  }
  if (navPath === '/bible-study') {
    return currentPath === '/bible-study' || currentPath.startsWith('/bible-study/');
  }
  return currentPath === navPath || currentPath.startsWith(`${navPath}/`);
}

interface HeaderProps {
  onMenuClick: () => void;
  unreadCount: number;
}

export default function Header({ 
  onMenuClick, 
  unreadCount 
}: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <header 
      className="sticky top-0 z-50 h-16 bg-[var(--color-surface)] border-b border-[var(--color-border)] px-4 lg:px-6 flex items-center justify-between md:justify-start md:gap-3 lg:gap-5 shadow-xs select-none"
      id="app-header-bar"
    >
      {/* Left Menu trigger */}
      <button
        onClick={onMenuClick}
        className="w-11 h-11 min-w-[44px] min-h-[44px] -ml-1 rounded-xl bg-[var(--color-surface)] hover:bg-[var(--color-background)] border border-[var(--color-border)] active:scale-95 transition-all text-[var(--color-text-primary)] flex items-center justify-center shadow-2xs group cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
        aria-label="Open navigation drawer"
        id="hamburger-menu-trigger"
      >
        <div className="w-5 h-4 flex flex-col justify-between items-start">
          <span className="w-5 h-0.5 bg-[var(--color-text-primary)] group-hover:bg-[var(--color-primary)] transition-all rounded-full" />
          <span className="w-3.5 h-0.5 bg-[var(--color-text-primary)] group-hover:w-5 group-hover:bg-[var(--color-primary)] transition-all rounded-full" />
          <span className="w-5 h-0.5 bg-[var(--color-text-primary)] group-hover:bg-[var(--color-primary)] transition-all rounded-full" />
        </div>
      </button>

      {/* Brand header trigger */}
      <div 
        onClick={() => navigate('/home')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate('/home');
          }
        }}
        role="button"
        tabIndex={0}
        className="flex items-center cursor-pointer hover:opacity-90 active:scale-[0.98] transition-all py-1 px-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] md:mr-2"
        id="brand-header-trigger"
        aria-label="ASF FUTA Home"
      >
        <Logo size="sm" theme="maroon" variant="futa" />
      </div>

      {/* Responsive Horizontal Member Navigation (tablet and desktop) */}
      <nav 
        className="hidden md:flex items-center gap-1 lg:gap-2"
        id="member-desktop-nav"
        aria-label="Member primary navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(location.pathname, item.path);

          return (
            <button
              key={item.id}
              id={`header-nav-${item.id}`}
              onClick={() => navigate(item.path)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] px-2.5 lg:px-3 py-2 rounded-xl text-xs lg:text-sm font-semibold transition-all cursor-pointer items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[var(--color-primary)] active:scale-95 ${
                item.showOnMedium ? 'flex' : 'hidden lg:flex'
              } ${
                active
                  ? 'bg-[var(--color-primary-tint)] text-[var(--color-primary)] font-bold shadow-2xs'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-background)]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[var(--color-primary)]' : ''}`} />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right Notifications bell */}
      <button
        onClick={() => navigate('/notifications')}
        className="min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-[var(--color-background)] active:scale-95 transition-all text-[var(--color-text-primary)] relative flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--color-primary)] md:ml-auto"
        aria-label="View notifications"
        id="notifications-bell-trigger"
      >
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span 
            className="absolute top-1.5 right-1.5 bg-[var(--color-error)] text-white text-[10px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-[var(--color-surface)]"
            id="notifications-badge-count"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
    </header>
  );
}

