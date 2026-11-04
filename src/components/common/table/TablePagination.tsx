/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TablePaginationProps } from './types';

export const TablePagination: React.FC<TablePaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  className = '',
}) => {
  const isFirstPage = currentPage <= 1;
  const isLastPage = currentPage >= totalPages;

  return (
    <nav
      aria-label="Table pagination navigation"
      className={`flex items-center justify-between bg-white p-4 rounded-2xl border border-[#E4E4E7] shadow-xs text-xs ${className}`}
    >
      <button
        type="button"
        onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
        disabled={isFirstPage}
        aria-label="Go to previous page"
        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF8F5] border border-[#E4E4E7] rounded-xl font-semibold text-[#18181B] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#5B0617]/5 transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Previous</span>
      </button>

      <span className="font-semibold text-[#52525B] tabular-nums">
        {typeof totalItems === 'number' && typeof itemsPerPage === 'number' ? (
          <>
            Showing <strong className="text-[#18181B]">{(currentPage - 1) * itemsPerPage + 1}</strong> to{' '}
            <strong className="text-[#18181B]">{Math.min(currentPage * itemsPerPage, totalItems)}</strong> of{' '}
            <strong className="text-[#18181B]">{totalItems}</strong>
          </>
        ) : (
          <>
            Page <strong className="text-[#18181B]">{currentPage}</strong> of{' '}
            <strong className="text-[#18181B]">{totalPages}</strong>
          </>
        )}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
        disabled={isLastPage}
        aria-label="Go to next page"
        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF8F5] border border-[#E4E4E7] rounded-xl font-semibold text-[#18181B] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#5B0617]/5 transition-colors cursor-pointer"
      >
        <span>Next</span>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </nav>
  );
};
