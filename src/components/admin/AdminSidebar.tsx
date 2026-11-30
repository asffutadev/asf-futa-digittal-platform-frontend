/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AdminRole, PermissionKey } from '../../types/adminTypes';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Calendar, 
  Settings, 
  BookOpen, 
  LogOut, 
  ShieldAlert,
  Sparkles,
  ChevronRight,
  ExternalLink,
  Megaphone,
  Image as ImageIcon,
  UserCheck,
  Repeat,
  Scale,
  Activity,
  Terminal,
  Sliders,
  ShieldCheck,
  UserPlus,
  Layers,
  BookMarked,
  Clock,
  Globe,
  X
} from 'lucide-react';

interface AdminSidebarProps {
  activeRole: AdminRole;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  hasPermission?: (key: PermissionKey) => boolean;
}

interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: React.ElementType;
  requiredPermission: PermissionKey | 'always';
  category?: 'core' | 'fs' | 'system';
}

export const PRESIDENT_NAV_ITEMS: NavItem[] = [
  {
    id: 'president-dashboard',
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: LayoutDashboard,
    requiredPermission: 'always',
    category: 'core'
  },
  {
    id: 'president-roster',
    label: 'Fellowship Roster',
    path: '/admin/members',
    icon: Users,
    requiredPermission: 'members.view',
    category: 'core'
  },
  {
    id: 'president-programs',
    label: 'Programs',
    path: '/admin/programs',
    icon: Calendar,
    requiredPermission: 'events.view',
    category: 'core'
  },
  {
    id: 'president-governance',
    label: 'Governance & Approvals',
    path: '/admin/governance',
    icon: Scale,
    requiredPermission: 'governance.view',
    category: 'core'
  },
  {
    id: 'president-handover',
    label: 'Executive Handover',
    path: '/admin/handover',
    icon: Repeat,
    requiredPermission: 'handover.view',
    category: 'core'
  },
  {
    id: 'president-analytics',
    label: 'Analytics / Overview',
    path: '/admin/analytics',
    icon: Activity,
    requiredPermission: 'analytics.view',
    category: 'core'
  }
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: LayoutDashboard,
    requiredPermission: 'dashboard.view',
    category: 'core'
  },
  // Foundational School (FS) Domain Navigation Items
  {
    id: 'fs-students',
    label: 'FS Students',
    path: '/admin/fs/students',
    icon: Users,
    requiredPermission: 'fs.students.view',
    category: 'fs'
  },
  {
    id: 'fs-admissions',
    label: 'FS Admissions',
    path: '/admin/fs/admissions',
    icon: UserPlus,
    requiredPermission: 'fs.admissions.review',
    category: 'fs'
  },
  {
    id: 'fs-classes',
    label: 'FS Classes',
    path: '/admin/fs/classes',
    icon: Layers,
    requiredPermission: 'fs.classes.manage',
    category: 'fs'
  },
  {
    id: 'fs-teachers',
    label: 'FS Teachers',
    path: '/admin/fs/teachers',
    icon: UserCheck,
    requiredPermission: 'fs.teachers.assign',
    category: 'fs'
  },
  {
    id: 'fs-materials',
    label: 'FS Study Materials',
    path: '/admin/fs/materials',
    icon: BookMarked,
    requiredPermission: 'fs.materials.manage',
    category: 'fs'
  },
  // Executive Governance & Continuity
  {
    id: 'leadership',
    label: 'Leadership & Roles',
    path: '/admin/leadership',
    icon: UserCheck,
    requiredPermission: 'leadership.view',
    category: 'core'
  },
  {
    id: 'handover',
    label: 'Handover & Continuity',
    path: '/admin/handover',
    icon: Repeat,
    requiredPermission: 'handover.view',
    category: 'core'
  },
  {
    id: 'governance',
    label: 'Governance & Approvals',
    path: '/admin/governance',
    icon: Scale,
    requiredPermission: 'governance.view',
    category: 'core'
  },
  // Ministry Operations
  {
    id: 'announcements',
    label: 'Announcements',
    path: '/admin/content',
    icon: Megaphone,
    requiredPermission: 'announcements.view',
    category: 'core'
  },
  {
    id: 'bible-study',
    label: 'Bible Study',
    path: '/admin/bible-study',
    icon: BookOpen,
    requiredPermission: 'bibleStudy.view',
    category: 'core'
  },
  {
    id: 'events',
    label: 'Events',
    path: '/admin/events',
    icon: Calendar,
    requiredPermission: 'events.view',
    category: 'core'
  },
  {
    id: 'media',
    label: 'Media Library',
    path: '/admin/media',
    icon: ImageIcon,
    requiredPermission: 'media.view',
    category: 'core'
  },
  {
    id: 'website-content',
    label: 'Website Copy',
    path: '/admin/website-content',
    icon: Globe,
    requiredPermission: 'website.editCopy',
    category: 'core'
  },
  {
    id: 'members',
    label: 'Members Directory',
    path: '/admin/members',
    icon: Users,
    requiredPermission: 'members.view',
    category: 'core'
  },
  // Technical & System Administration
  {
    id: 'system-health',
    label: 'System Health',
    path: '/admin/system-health',
    icon: Activity,
    requiredPermission: 'system.health.view',
    category: 'system'
  },
  {
    id: 'system-logs',
    label: 'Technical Logs',
    path: '/admin/logs',
    icon: Terminal,
    requiredPermission: 'system.logs.view',
    category: 'system'
  },
  {
    id: 'system-config',
    label: 'System Configuration',
    path: '/admin/system-configuration',
    icon: Sliders,
    requiredPermission: 'system.configuration.view',
    category: 'system'
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/admin/settings',
    icon: Settings,
    requiredPermission: 'always',
    category: 'core'
  }
];

/**
 * Helper to determine if an admin route is active, including subroutes and special aliases.
 */
export function isAdminRouteActive(currentPath: string, itemPath: string, itemId?: string): boolean {
  if (itemId === 'president-programs' && (currentPath === '/admin/events' || currentPath.startsWith('/admin/events/'))) {
    return true;
  }
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeRole,
  isMobileOpen,
  onCloseMobile,
  hasPermission = (_key: PermissionKey) => true
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  const handleNavigate = (path: string) => {
    navigate(path);
    onCloseMobile();
  };

  // Manage keyboard focus trap, escape dismissal, and restore focus on close for mobile drawer
  useEffect(() => {
    if (!isMobileOpen) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;

    const focusableSelector = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseMobile();
        return;
      }

      if (e.key === 'Tab' && mobilePanelRef.current) {
        const focusable = Array.from(
          mobilePanelRef.current.querySelectorAll<HTMLElement>(focusableSelector)
        ).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true');

        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !mobilePanelRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !mobilePanelRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    const timer = setTimeout(() => {
      if (mobilePanelRef.current) {
        const firstFocusable = mobilePanelRef.current.querySelector<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        );
        if (firstFocusable) {
          firstFocusable.focus();
        } else {
          mobilePanelRef.current.focus();
        }
      }
    }, 0);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousActiveElementRef.current && typeof previousActiveElementRef.current.focus === 'function') {
        previousActiveElementRef.current.focus();
      }
    };
  }, [isMobileOpen, onCloseMobile]);

  const isPresident = activeRole === 'President / Executive';
  const navItemsPool = isPresident ? PRESIDENT_NAV_ITEMS : ADMIN_NAV_ITEMS;

  // Filter navigation items: strictly omit if user lacks permission
  const visibleNavItems = navItemsPool.filter(item => {
    if (item.requiredPermission === 'always') return true;
    return hasPermission(item.requiredPermission);
  });

  const navContent = (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#E4E4E7]">
      
      {/* Role Context Header inside Sidebar */}
      <div className="p-4 border-b border-[#E4E4E7] bg-[#FAF8F5]">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#5B0617]">
              {isPresident ? 'PRESIDENTIAL WORKSPACE' : 'EXECUTIVE CONTEXT'}
            </span>
          </div>
          {/* Close button for mobile drawer */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden min-w-[44px] min-h-[44px] -mr-2 -mt-2 p-2.5 flex items-center justify-center rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#E4E4E7]/60 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617]"
            aria-label="Close admin navigation drawer"
            id="admin-sidebar-close-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs font-bold text-[#18181B] truncate">
          {activeRole}
        </p>
        <p className="text-[11px] text-[#52525B] mt-0.5 leading-tight">
          {visibleNavItems.length} accessible module{visibleNavItems.length === 1 ? '' : 's'}
        </p>
      </div>

      {/* Main Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Admin Navigation Links">
        <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#52525B]">
          {isPresident ? 'PRESIDENTIAL DESKS' : 'PERMITTED MODULES'}
        </div>

        {visibleNavItems.length === 0 ? (
          <div className="p-3 text-xs text-[#52525B] italic">
            No administrative modules assigned to this persona.
          </div>
        ) : (
          visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = isAdminRouteActive(location.pathname, item.path, item.id);

            return (
              <button
                key={item.id}
                id={`admin-nav-${item.id}`}
                onClick={() => handleNavigate(item.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617] ${
                  isActive
                    ? 'bg-[#5B0617] text-white shadow-sm font-semibold'
                    : 'text-[#18181B] hover:bg-[#FAF8F5] hover:text-[#5B0617]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#52525B]'}`} />
                  <span>{item.label}</span>
                </div>
              </button>
            );
          })
        )}
      </nav>

      {/* Quick Shortcuts & Exit Panel */}
      <div className="p-3 border-t border-[#E4E4E7] bg-[#FAF8F5] space-y-2">
        <button
          onClick={() => handleNavigate('/home')}
          className="w-full min-h-[44px] flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#5B0617] hover:bg-[#5B0617]/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617]"
          id="admin-sidebar-member-app-btn"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Member App View</span>
          </span>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        </button>
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-[calc(100vh-4rem)] sticky top-16" aria-label="Administrative navigation">
        {navContent}
      </aside>

      {/* Mobile Backdrop & Slide-over Drawer */}
      {isMobileOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-50 flex"
          id="admin-mobile-drawer-overlay"
        >
          <div 
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity" 
            onClick={onCloseMobile}
            id="admin-mobile-backdrop"
            aria-hidden="true"
          />
          <div 
            ref={mobilePanelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Administrative navigation drawer"
            tabIndex={-1}
            id="admin-mobile-drawer-panel"
            className="relative w-72 max-w-[80vw] bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200 outline-none"
          >
            {navContent}
          </div>
        </div>
      )}
    </>
  );
};
