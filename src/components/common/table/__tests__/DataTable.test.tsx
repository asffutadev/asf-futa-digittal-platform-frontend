/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DataTable } from '../DataTable';
import { TablePagination } from '../TablePagination';
import { TableColumn } from '../types';

interface TestItem {
  id: string;
  name: string;
  role: string;
  count: number;
}

const sampleData: TestItem[] = [
  { id: '1', name: 'Sister Grace', role: 'Teacher', count: 12 },
  { id: '2', name: 'Brother David', role: 'Coordinator', count: 5 },
];

const sampleColumns: TableColumn<TestItem>[] = [
  {
    id: 'name',
    header: 'Member Name',
    accessor: 'name',
    align: 'left',
  },
  {
    id: 'role',
    header: 'Fellowship Role',
    cell: (item) => <span data-testid={`role-badge-${item.id}`}>{item.role.toUpperCase()}</span>,
    align: 'center',
  },
  {
    id: 'count',
    header: 'Count',
    accessor: (item) => `${item.count} items`,
    align: 'right',
  },
];

describe('DataTable Shared Component', () => {
  it('renders table headers with semantic scope="col" and cell alignments', () => {
    render(
      <DataTable
        data={sampleData}
        columns={sampleColumns}
        keyExtractor={(item) => item.id}
        ariaLabel="Sample Roster"
      />
    );

    const table = screen.getByRole('table', { name: 'Sample Roster' });
    expect(table).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(3);
    expect(headers[0]).toHaveTextContent('Member Name');
    expect(headers[0]).toHaveAttribute('scope', 'col');
    expect(headers[0]).toHaveClass('text-left');

    expect(headers[1]).toHaveTextContent('Fellowship Role');
    expect(headers[1]).toHaveClass('text-center');

    expect(headers[2]).toHaveTextContent('Count');
    expect(headers[2]).toHaveClass('text-right');
  });

  it('renders cell contents via accessor and custom cell renderers', () => {
    render(
      <DataTable
        data={sampleData}
        columns={sampleColumns}
        keyExtractor={(item) => item.id}
      />
    );

    expect(screen.getByText('Sister Grace')).toBeInTheDocument();
    expect(screen.getByText('Brother David')).toBeInTheDocument();

    expect(screen.getByTestId('role-badge-1')).toHaveTextContent('TEACHER');
    expect(screen.getByTestId('role-badge-2')).toHaveTextContent('COORDINATOR');

    expect(screen.getByText('12 items')).toBeInTheDocument();
    expect(screen.getByText('5 items')).toBeInTheDocument();
  });

  it('displays loading state with accessible aria-busy attribute', () => {
    render(
      <DataTable
        data={sampleData}
        columns={sampleColumns}
        keyExtractor={(item) => item.id}
        isLoading={true}
        loadingMessage="Retrieving live roster..."
      />
    );

    expect(screen.getByText('Retrieving live roster...')).toBeInTheDocument();
    const busyRow = screen.getByRole('row', { busy: true });
    expect(busyRow).toBeInTheDocument();
  });

  it('displays default empty state when data array is empty and not loading', () => {
    render(
      <DataTable
        data={[]}
        columns={sampleColumns}
        keyExtractor={(item) => item.id}
        emptyTitle="No fellowship members"
        emptyDescription="Please adjust your filter parameters."
      />
    );

    expect(screen.getByText('No fellowship members')).toBeInTheDocument();
    expect(screen.getByText('Please adjust your filter parameters.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('supports custom empty state node', () => {
    render(
      <DataTable
        data={[]}
        columns={sampleColumns}
        keyExtractor={(item) => item.id}
        emptyState={<div data-testid="custom-empty">Custom Empty State</div>}
      />
    );

    expect(screen.getByTestId('custom-empty')).toHaveTextContent('Custom Empty State');
  });

  it('handles row click events when onRowClick is provided', () => {
    const onRowClick = vi.fn();
    render(
      <DataTable
        data={sampleData}
        columns={sampleColumns}
        keyExtractor={(item) => item.id}
        onRowClick={onRowClick}
      />
    );

    fireEvent.click(screen.getByText('Sister Grace'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick).toHaveBeenCalledWith(sampleData[0]);
  });

  it('renders mobile cards when renderMobileCard is configured', () => {
    render(
      <DataTable
        data={sampleData}
        columns={sampleColumns}
        keyExtractor={(item) => item.id}
        responsiveMode="cards"
        renderMobileCard={(item) => (
          <div data-testid={`mobile-card-${item.id}`}>Mobile Card for {item.name}</div>
        )}
      />
    );

    expect(screen.getByTestId('mobile-card-1')).toHaveTextContent('Mobile Card for Sister Grace');
    expect(screen.getByTestId('mobile-card-2')).toHaveTextContent('Mobile Card for Brother David');
  });
});

describe('TablePagination Shared Component', () => {
  it('renders page info and navigation buttons', () => {
    const onPageChange = vi.fn();
    render(
      <TablePagination
        currentPage={2}
        totalPages={5}
        onPageChange={onPageChange}
      />
    );

    expect(screen.getByText(/Page/)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();

    const prevButton = screen.getByRole('button', { name: /previous/i });
    const nextButton = screen.getByRole('button', { name: /next/i });

    expect(prevButton).not.toBeDisabled();
    expect(nextButton).not.toBeDisabled();

    fireEvent.click(nextButton);
    expect(onPageChange).toHaveBeenCalledWith(3);

    fireEvent.click(prevButton);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('disables previous button on first page and next button on last page', () => {
    const { rerender } = render(
      <TablePagination
        currentPage={1}
        totalPages={3}
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).not.toBeDisabled();

    rerender(
      <TablePagination
        currentPage={3}
        totalPages={3}
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /previous/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('formats item counts when totalItems and itemsPerPage are supplied', () => {
    render(
      <TablePagination
        currentPage={2}
        totalPages={4}
        totalItems={32}
        itemsPerPage={10}
        onPageChange={vi.fn()}
      />
    );

    expect(screen.getByText(/Showing/)).toBeInTheDocument();
    expect(screen.getByText('11')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('32')).toBeInTheDocument();
  });
});
