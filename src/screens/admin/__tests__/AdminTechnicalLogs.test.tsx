/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminTechnicalLogs } from '../AdminTechnicalLogs';
import { SystemLogItem } from '../../../types/adminTypes';

const mockSystemLogs: SystemLogItem[] = [
  {
    id: 'log-1',
    timestamp: '2026-10-13 10:00:00',
    severity: 'Info',
    component: 'API Gateway',
    event: 'SESSION_VERIFIED',
    status: '200 OK',
    message: 'User session verified successfully.',
    details: 'User: vp@asffuta.org',
  },
  {
    id: 'log-2',
    timestamp: '2026-10-13 10:05:00',
    severity: 'Error',
    component: 'Database',
    event: 'CONNECTION_RETRY',
    status: '500 Server Error',
    message: 'Database query timeout exceeded.',
    details: 'Retry attempt 1 of 3 failed.',
  },
  {
    id: 'log-3',
    timestamp: '2026-10-13 10:10:00',
    severity: 'Warning',
    component: 'Auth Service',
    event: 'INVALID_TOKEN',
    status: '401 Unauthorized',
    message: 'Expired bearer token rejected.',
  },
];

let mockOutletContext = {
  activeRole: 'Technical Administrator',
  systemLogs: mockSystemLogs,
  addSystemLog: vi.fn(),
  clearSystemLogs: vi.fn(),
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => mockOutletContext,
    useNavigate: () => vi.fn(),
  };
});

describe('AdminTechnicalLogs Shared Table Migration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOutletContext = {
      activeRole: 'Technical Administrator',
      systemLogs: mockSystemLogs,
      addSystemLog: vi.fn(),
      clearSystemLogs: vi.fn(),
    };
  });

  it('renders the shared DataTable with accessible headers, column scopes, and log entries', () => {
    render(
      <MemoryRouter>
        <AdminTechnicalLogs />
      </MemoryRouter>
    );

    const table = screen.getByRole('table', { name: 'System Operational Logs' });
    expect(table).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(6);
    expect(headers[0]).toHaveTextContent('TIMESTAMP');
    expect(headers[0]).toHaveAttribute('scope', 'col');

    expect(screen.getAllByText('SESSION_VERIFIED')[0]).toBeInTheDocument();
    expect(screen.getAllByText('CONNECTION_RETRY')[0]).toBeInTheDocument();
    expect(screen.getAllByText('INVALID_TOKEN')[0]).toBeInTheDocument();
    expect(screen.getAllByText('User session verified successfully.')[0]).toBeInTheDocument();
  });

  it('filters log items dynamically when search term or severity is modified', () => {
    render(
      <MemoryRouter>
        <AdminTechnicalLogs />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/search logs by event/i);
    fireEvent.change(searchInput, { target: { value: 'Database' } });

    expect(screen.getAllByText('CONNECTION_RETRY')[0]).toBeInTheDocument();
    expect(screen.queryByText('SESSION_VERIFIED')).not.toBeInTheDocument();
  });

  it('renders empty state when filtered logs return zero records', () => {
    render(
      <MemoryRouter>
        <AdminTechnicalLogs />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/search logs by event/i);
    fireEvent.change(searchInput, { target: { value: 'nonexistent-query-string' } });

    expect(screen.getByText('No log entries found')).toBeInTheDocument();
    expect(screen.getByText('Try relaxing your search query or severity filter.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('enforces RBAC and renders Access Restricted banner when activeRole lacks canAccessSettings', () => {
    for (const restrictedRole of ['VP / FS Coordinator', 'President / Executive', 'Publicity Coordinator']) {
      mockOutletContext.activeRole = restrictedRole;

      const { unmount } = render(
        <MemoryRouter>
          <AdminTechnicalLogs />
        </MemoryRouter>
      );

      expect(screen.getByText('Access Restricted')).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      unmount();
    }
  });

  it('renders pagination and navigates between pages when logs exceed itemsPerPage', () => {
    const manyLogs: SystemLogItem[] = Array.from({ length: 15 }, (_, i) => ({
      id: `log-${i + 1}`,
      timestamp: `2026-10-13 10:${i < 10 ? '0' : ''}${i}:00`,
      severity: 'Info',
      component: 'API Gateway',
      event: `EVENT_${i + 1}`,
      status: '200 OK',
      message: `Message number ${i + 1}`,
    }));

    mockOutletContext.systemLogs = manyLogs;

    render(
      <MemoryRouter>
        <AdminTechnicalLogs />
      </MemoryRouter>
    );

    expect(screen.getAllByText('EVENT_1')[0]).toBeInTheDocument();
    expect(screen.getAllByText('EVENT_8')[0]).toBeInTheDocument();
    expect(screen.queryByText('EVENT_9')).not.toBeInTheDocument();

    const nextButton = screen.getByRole('button', { name: /go to next page/i });
    fireEvent.click(nextButton);

    expect(screen.getAllByText('EVENT_9')[0]).toBeInTheDocument();
    expect(screen.queryByText('EVENT_1')).not.toBeInTheDocument();
  });
});
