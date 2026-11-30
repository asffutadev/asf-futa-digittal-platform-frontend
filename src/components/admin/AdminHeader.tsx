/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AdminRole } from '../../types/adminTypes';
import { APP_CONFIG } from '../../config/app.config';
import Logo from '../Logo';
import { 
  ArrowLeft, 
  Menu, 
  X, 
  Shield, 
  ChevronDown, 
  Check, 
  UserCheck, 
  Bell, 
  Search,
  ExternalLink
} from 'lucide-react';

interface AdminHeaderProps {
  activeRole: AdminRole;
  onRoleChange: (role: AdminRole) => void;
  availableRoles?: AdminRole[];
  onToggleMobileNav: () => void;
  isMobileNavOpen: boolean;
  unreadCount?: number;
}

const ALL_ADMIN_ROLES: AdminRole[] = [
  'President / Executive',
  'VP / FS Coordinator',
  'Publicity Coordinator',
  'Technical Administrator',
  'Bible Study Coordinator',
  'General Secretary',
  'Organizing Coordinator',
  'Drama Coordinator',
  'Prayer Coordinator',
  'Financial Secretary',
  'Treasurer',
  'Librarian'
];

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  activeRole,
  onRoleChange,
  availableRoles,
  onToggleMobileNav,
  isMobileNavOpen,
  unreadCount = 0
}) => {
  const navigate = useNavigate();
  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);

  // Close role menu on Escape
  useEffect(() => {
    if (!isRoleMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsRoleMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isRoleMenuOpen]);

  const selectableRoles = APP_CONFIG.features.enableDevSimulations
    ? ALL_ADMIN_ROLES
    : (availableRoles && availableRoles.length > 0 ? availableRoles : [activeRole]);
  const canSwitchRole = APP_CONFIG.features.enableDevSimulations || selectableRoles.length > 1;

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FFFFFF] border-b border-[#E4E4E7] shadow-[0_1px_3px_rgba(0,0,0,0.02)]" id="asf-admin-header">
      <div className="max-w-[1600px] mx-auto px-2.5 sm:px-5 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-4">
        
        {/* Left Brand Identity & Mobile Menu Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-4 min-w-0 flex-1">
          <button
            onClick={onToggleMobileNav}
            className="lg:hidden min-w-[44px] min-h-[44px] shrink-0 p-2 sm:p-2.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FDFBF9] border border-transparent hover:border-[#E4E4E7] transition-all flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617]"
            aria-label={isMobileNavOpen ? 'Close Navigation Drawer' : 'Open Navigation Drawer'}
            aria-expanded={isMobileNavOpen}
            id="admin-mobile-nav-trigger"
          >
            {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div 
            onClick={() => navigate('/admin/dashboard')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('/admin/dashboard');
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="ASF Admin Portal Dashboard"
            className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group min-h-[44px] min-w-0 py-1 px-0.5 sm:px-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[#5B0617]"
            id="admin-header-brand-trigger"
          >
            <div className="shrink-0">
              <Logo size="sm" theme="maroon" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-serif font-bold text-sm sm:text-lg text-[#5B0617] tracking-tight group-hover:text-[#7A1F2B] transition-colors truncate">
                  ASF Admin
                </span>
                <span className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-[#5B0617]/10 text-[#5B0617] rounded shrink-0">
                  PORTAL
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#52525B] hidden sm:block truncate">
                Anglican Students' Fellowship Platform Management
              </span>
            </div>
          </div>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          
          {/* Role Indicator / Scoped Selector */}
          <div className="relative">
            <button
              onClick={() => canSwitchRole && setIsRoleMenuOpen(!isRoleMenuOpen)}
              className={`min-h-[44px] min-w-[44px] flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-lg bg-[#FAF8F5] border border-[#E4E4E7] text-xs font-medium text-[#18181B] transition-all focus-visible:outline-2 focus-visible:outline-[#5B0617] ${
                canSwitchRole ? 'hover:bg-[#F3EFEA] cursor-pointer' : 'cursor-default'
              }`}
              title={canSwitchRole ? 'Switch active administrative role' : 'Active administrative role'}
              aria-haspopup={canSwitchRole ? 'menu' : undefined}
              aria-expanded={canSwitchRole ? isRoleMenuOpen : undefined}
              aria-label={`Active role: ${activeRole}${canSwitchRole ? '. Press to switch role' : ''}`}
              id="admin-role-selector-trigger"
            >
              <Shield className="w-3.5 h-3.5 text-[#5B0617] shrink-0" />
              <div className="text-left hidden md:block">
                <span className="text-[10px] uppercase tracking-wider text-[#52525B] block font-semibold leading-none mb-0.5">
                  Active Role
                </span>
                <span className="text-xs font-semibold text-[#18181B] leading-none">
                  {activeRole}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#18181B] md:hidden truncate max-w-[74px] sm:max-w-[100px]">
                {activeRole.split(' ')[0]}
              </span>
              {canSwitchRole && <ChevronDown className="w-3.5 h-3.5 text-[#52525B] shrink-0" />}
            </button>

            {/* Role Dropdown Popup */}
            {canSwitchRole && isRoleMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsRoleMenuOpen(false)} 
                />
                <div 
                  role="menu"
                  aria-label="Administrative roles"
                  className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-[#E4E4E7] p-1.5 z-50 text-xs"
                >
                  <div className="px-3 py-2 border-b border-[#E4E4E7] mb-1">
                    <p className="font-semibold text-[#18181B]">Switch Admin Role</p>
                    <p className="text-[11px] text-[#52525B]">
                      {APP_CONFIG.features.enableDevSimulations ? 'Tests role-scoped navigation & controls' : 'Select from your assigned offices'}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    {selectableRoles.map((role) => {
                      const isPres = role === 'President / Executive';
                      const isFS = role === 'VP / FS Coordinator';
                      const roleOptionId = `admin-role-option-${role.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`;
                      return (
                        <button
                          key={role}
                          role="menuitem"
                          id={roleOptionId}
                          onClick={() => {
                            onRoleChange(role);
                            setIsRoleMenuOpen(false);
                          }}
                          className={`w-full min-h-[44px] text-left px-3 py-2.5 rounded-lg flex items-center justify-between transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617] ${
                            activeRole === role 
                              ? 'bg-[#7A1F2B]/10 text-[#7A1F2B] font-semibold' 
                              : 'text-[#18181B] hover:bg-[#FAF8F5]'
                          }`}
                        >
                          <div className="flex flex-col">
                            <span className="flex items-center gap-1.5">
                              <span>{role}</span>
                              {isPres && (
                                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-purple-100 text-purple-900">
                                  Global Authority
                                </span>
                              )}
                              {isFS && (
                                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                                  FS Authority
                                </span>
                              )}
                            </span>
                            {isPres && (
                              <span className="text-[10px] text-purple-700">
                                Highest Overall Authority
                              </span>
                            )}
                            {isFS && (
                              <span className="text-[10px] text-amber-800">
                                Head of Foundational School
                              </span>
                            )}
                          </div>
                          {activeRole === role && <Check className="w-4 h-4 text-[#7A1F2B]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Return to Member App Action */}
          <button
            onClick={() => navigate('/home')}
            className="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center gap-2 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-lg bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs sm:text-sm font-medium transition-colors shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B0617]"
            id="back-to-member-app-btn"
            aria-label="Return to Member App"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Member App</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80 hidden md:inline" />
          </button>
        </div>

      </div>
    </header>
  );
};
