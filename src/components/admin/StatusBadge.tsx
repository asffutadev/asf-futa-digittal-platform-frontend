/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ContentStatus } from '../../types/adminTypes';
import { CheckCircle2, Clock, FileEdit, AlertCircle, Archive, ShieldCheck } from 'lucide-react';

interface StatusBadgeProps {
  status: ContentStatus | 'Active' | 'Pending Approval' | 'Suspended' | 'Alumni' | 'Cancelled' | 'Upcoming' | 'Happening Today' | 'Past' | 'Starting Soon' | 'Tomorrow' | string;
  size?: 'sm' | 'md';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', className = '' }) => {
  const getSizeClasses = () => {
    return size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs font-semibold';
  };

  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';
  const baseClasses = `inline-flex items-center gap-1.5 rounded-md whitespace-nowrap shrink-0 border font-medium ${getSizeClasses()} ${className}`;

  switch (status) {
    case 'Published':
    case 'Active':
      return (
        <span className={`${baseClasses} bg-emerald-50 text-emerald-800 border-emerald-200/90`}>
          <CheckCircle2 className={`${iconSize} text-emerald-700 shrink-0`} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Approved':
      return (
        <span className={`${baseClasses} bg-blue-50 text-blue-800 border-blue-200/90`}>
          <ShieldCheck className={`${iconSize} text-blue-700 shrink-0`} aria-hidden="true" />
          <span>Approved</span>
        </span>
      );
    case 'Pending Review':
    case 'Pending Approval':
      const displayStatus = status === 'Pending Approval' ? 'Pending' : 'Reviewing';
      return (
        <span className={`${baseClasses} bg-amber-50 text-amber-900 border-amber-200/90`}>
          <Clock className={`${iconSize} text-amber-700 shrink-0`} aria-hidden="true" />
          <span>{displayStatus}</span>
        </span>
      );
    case 'Draft':
      return (
        <span className={`${baseClasses} bg-stone-100 text-stone-700 border-stone-200`}>
          <FileEdit className={`${iconSize} text-stone-600 shrink-0`} aria-hidden="true" />
          <span>Draft</span>
        </span>
      );
    case 'Revision Requested':
    case 'Suspended':
    case 'Cancelled':
      const dangerStatus = status === 'Revision Requested' ? 'Needs Revision' : status;
      return (
        <span className={`${baseClasses} bg-rose-50 text-rose-800 border-rose-200/90`}>
          <AlertCircle className={`${iconSize} text-rose-700 shrink-0`} aria-hidden="true" />
          <span>{dangerStatus}</span>
        </span>
      );
    case 'Archived':
    case 'Alumni':
    case 'Past':
      return (
        <span className={`${baseClasses} bg-stone-100 text-stone-600 border-stone-200`}>
          <Archive className={`${iconSize} text-stone-500 shrink-0`} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    case 'Upcoming':
    case 'Happening Today':
    case 'Starting Soon':
    case 'Tomorrow':
      return (
        <span className={`${baseClasses} bg-[#5B0617]/10 text-[#5B0617] border-[#5B0617]/20`}>
          <CheckCircle2 className={`${iconSize} text-[#5B0617] shrink-0`} aria-hidden="true" />
          <span>{status}</span>
        </span>
      );
    default:
      return (
        <span className={`${baseClasses} bg-stone-100 text-stone-800 border-stone-200`}>
          <span>{status}</span>
        </span>
      );
  }
};
