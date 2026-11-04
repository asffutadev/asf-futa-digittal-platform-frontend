/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface TableColumn<T> {
  id: string;
  header: React.ReactNode;
  accessor?: keyof T | ((row: T) => any);
  cell?: (row: T, index: number) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
  headerClassName?: string;
  sortable?: boolean;
}

export interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems?: number;
  itemsPerPage?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  keyExtractor: (item: T, index: number) => string | number;
  isLoading?: boolean;
  loadingMessage?: string;
  emptyState?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ReactNode;
  tableClassName?: string;
  containerClassName?: string;
  rowClassName?: string | ((item: T, index: number) => string);
  headerRowClassName?: string;
  tbodyClassName?: string;
  onRowClick?: (item: T) => void;
  renderMobileCard?: (item: T, index: number) => React.ReactNode;
  responsiveMode?: 'scroll' | 'cards' | 'both';
  pagination?: TablePaginationProps;
  ariaLabel?: string;
  ariaDescribedBy?: string;
}
