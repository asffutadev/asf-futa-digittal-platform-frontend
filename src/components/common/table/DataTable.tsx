/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RefreshCw, FileText } from 'lucide-react';
import { DataTableProps, TableColumn } from './types';
import { TablePagination } from './TablePagination';

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  isLoading = false,
  loadingMessage = 'Loading data...',
  emptyState,
  emptyTitle = 'No entries found',
  emptyDescription = 'There are no items matching the current criteria.',
  emptyIcon,
  tableClassName = 'w-full text-left border-collapse',
  containerClassName = '',
  rowClassName = '',
  headerRowClassName = '',
  tbodyClassName = 'divide-y divide-[#E4E4E7] text-xs tabular-nums',
  onRowClick,
  renderMobileCard,
  responsiveMode = renderMobileCard ? 'cards' : 'scroll',
  pagination,
  ariaLabel,
  ariaDescribedBy,
}: DataTableProps<T>): React.ReactElement {
  const isDualResponsive = responsiveMode === 'cards' || responsiveMode === 'both';
  const hasMobileCards = isDualResponsive && typeof renderMobileCard === 'function';

  const getAlignmentClass = (align?: 'left' | 'center' | 'right') => {
    switch (align) {
      case 'right':
        return 'text-right';
      case 'center':
        return 'text-center';
      case 'left':
      default:
        return 'text-left';
    }
  };

  const renderCellContent = (col: TableColumn<T>, row: T, index: number) => {
    if (col.cell) {
      return col.cell(row, index);
    }
    if (typeof col.accessor === 'function') {
      return col.accessor(row);
    }
    if (col.accessor) {
      return (row as any)[col.accessor];
    }
    return null;
  };

  // Empty State Fallback
  const defaultEmptyState = (
    <div className="bg-white p-12 rounded-2xl border border-[#E4E4E7] text-center space-y-3">
      {emptyIcon ? (
        <div className="flex justify-center">{emptyIcon}</div>
      ) : (
        <FileText className="w-10 h-10 text-[#9A9A9E] mx-auto opacity-50" aria-hidden="true" />
      )}
      <p className="text-sm font-bold text-[#18181B]">{emptyTitle}</p>
      <p className="text-xs text-[#52525B] max-w-sm mx-auto">{emptyDescription}</p>
    </div>
  );

  const safeData = Array.isArray(data) ? data : [];

  if (!isLoading && safeData.length === 0) {
    return (
      <div className={containerClassName}>
        {emptyState || defaultEmptyState}
      </div>
    );
  }

  const desktopTable = (
    <div
      className={`bg-white rounded-2xl border border-[#E4E4E7] shadow-xs overflow-hidden ${
        hasMobileCards ? 'hidden lg:block' : ''
      } ${containerClassName}`}
    >
      <div className="overflow-x-auto">
        <table
          role="table"
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          className={tableClassName}
        >
          <thead>
            <tr
              className={`bg-[#FAF8F5] border-b border-[#E4E4E7] text-[11px] font-bold uppercase tracking-wider text-[#52525B] ${headerRowClassName}`}
            >
              {columns.map((col) => (
                <th
                  key={col.id}
                  scope="col"
                  className={`py-3 px-4 ${getAlignmentClass(col.align)} ${col.headerClassName || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={tbodyClassName}>
            {isLoading ? (
              <tr role="row" aria-busy="true">
                <td
                  colSpan={columns.length}
                  className="py-12 px-4 text-center text-xs text-[#52525B]"
                >
                  <RefreshCw
                    className="w-5 h-5 animate-spin mx-auto text-[#5B0617] mb-2"
                    aria-hidden="true"
                  />
                  <span>{loadingMessage}</span>
                </td>
              </tr>
            ) : (
              safeData.map((item, index) => {
                const rowKey = keyExtractor(item, index);
                const customRowClass =
                  typeof rowClassName === 'function'
                    ? rowClassName(item, index)
                    : rowClassName;

                return (
                  <tr
                    key={rowKey}
                    onClick={onRowClick ? () => onRowClick(item) : undefined}
                    className={`transition-colors ${
                      onRowClick ? 'cursor-pointer' : ''
                    } ${customRowClass}`}
                  >
                    {columns.map((col) => (
                      <td
                        key={`${rowKey}-${col.id}`}
                        className={`py-3.5 px-4 ${getAlignmentClass(col.align)} ${
                          col.className || ''
                        }`}
                      >
                        {renderCellContent(col, item, index)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const mobileCards = hasMobileCards && (
    <div className="lg:hidden space-y-3" role="feed" aria-label={ariaLabel || 'Data entries'}>
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-8 text-center text-xs text-[#52525B]">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#5B0617] mb-2" aria-hidden="true" />
          <span>{loadingMessage}</span>
        </div>
      ) : (
        safeData.map((item, index) => (
          <React.Fragment key={keyExtractor(item, index)}>
            {renderMobileCard!(item, index)}
          </React.Fragment>
        ))
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {desktopTable}
      {mobileCards}
      {pagination && <TablePagination {...pagination} />}
    </div>
  );
}
