/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminMembers } from '../AdminMembers';
import { AdminMember } from '../../../types/adminTypes';
import { presidentService, PresidentRosterMember } from '../../../services/president/president.service';
import { departmentService } from '../../../services/departments/department.service';

const mockMembers: AdminMember[] = [
  {
    id: 'mem-1',
    name: 'Brother Timothy Ade',
    email: 'timothy.ade@futa.edu.ng',
    role: 'Member',
    level: '300 Level',
    department: 'Computer Science',
    subgroup: 'Bible Study',
    status: 'Active',
    joinDate: '2024-09-15',
    lastActive: '2026-01-10',
  },
  {
    id: 'mem-2',
    name: 'Sister Sarah Ojo',
    email: 'sarah.ojo@futa.edu.ng',
    role: 'Bible Study Coordinator',
    level: '400 Level',
    department: 'Electrical Engineering',
    subgroup: 'Choir',
    status: 'Active',
    joinDate: '2023-09-10',
    lastActive: '2026-01-10',
  },
  {
    id: 'mem-3',
    name: 'Brother Joshua Olu',
    email: 'joshua.olu@futa.edu.ng',
    role: 'Member',
    level: '100 Level',
    department: 'Mechanical Engineering',
    subgroup: 'Ushering',
    status: 'Suspended',
    joinDate: '2026-01-20',
    lastActive: '2026-01-10',
  },
];

const mockPresidentRoster: PresidentRosterMember[] = [
  {
    id: 'usr-1',
    name: 'Sister Mary Philip',
    membershipStatus: 'Active',
    academicLevel: '400 Level',
    department: 'Civil Engineering',
    subgroup: 'Prayer Unit',
    executiveOffices: ['Vice President'],
  },
  {
    id: 'usr-2',
    name: 'Brother Daniel King',
    membershipStatus: 'Active',
    academicLevel: '500 Level',
    department: 'Architecture',
    subgroup: 'Media & Technical',
    executiveOffices: [],
  },
];

let mockOutletContext = {
  members: mockMembers,
  updateMemberRole: vi.fn(),
  updateMemberLevel: vi.fn(),
  updateMemberSubgroup: vi.fn(),
  toggleMemberStatus: vi.fn(),
  activeRole: 'General Secretary',
  activeMember: { id: 'admin-1', name: 'Admin User', role: 'General Secretary' },
  userRoles: ['General Secretary'],
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => mockOutletContext,
    useNavigate: () => vi.fn(),
    useSearchParams: () => [new URLSearchParams(), vi.fn()],
  };
});

describe('AdminMembers Shared Table Migration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOutletContext = {
      members: [...mockMembers],
      updateMemberRole: vi.fn(),
      updateMemberLevel: vi.fn(),
      updateMemberSubgroup: vi.fn(),
      toggleMemberStatus: vi.fn(),
      activeRole: 'General Secretary',
      activeMember: { id: 'admin-1', name: 'Admin User', role: 'General Secretary' },
      userRoles: ['General Secretary'],
    };
  });

  it('renders the shared DataTable with accessible table headers and member entries', () => {
    render(
      <MemoryRouter>
        <AdminMembers />
      </MemoryRouter>
    );

    const table = screen.getByRole('table', { name: 'Fellowship Members Directory' });
    expect(table).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader');
    expect(headers.length).toBeGreaterThanOrEqual(6);
    expect(headers[0]).toHaveAttribute('scope', 'col');
    expect(headers[0]).toHaveTextContent('Member Name & Email');

    expect(screen.getAllByText('Brother Timothy Ade')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Sister Sarah Ojo')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Brother Joshua Olu')[0]).toBeInTheDocument();
  });

  it('filters member entries dynamically when search query is entered', () => {
    render(
      <MemoryRouter>
        <AdminMembers />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/search by member name/i);
    fireEvent.change(searchInput, { target: { value: 'timothy' } });

    expect(screen.getAllByText('Brother Timothy Ade')[0]).toBeInTheDocument();
    expect(screen.queryByText('Sister Sarah Ojo')).not.toBeInTheDocument();
    expect(screen.queryByText('Brother Joshua Olu')).not.toBeInTheDocument();
  });

  it('opens member inspection modal when Manage button is clicked', () => {
    render(
      <MemoryRouter>
        <AdminMembers />
      </MemoryRouter>
    );

    const manageButtons = screen.getAllByText('Manage');
    fireEvent.click(manageButtons[0]);

    expect(screen.getByText('MEMBER RECORD')).toBeInTheDocument();
  });

  it('renders empty state when no members match criteria', () => {
    render(
      <MemoryRouter>
        <AdminMembers />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/search by member name/i);
    fireEvent.change(searchInput, { target: { value: 'Nonexistent Member XYZ' } });

    expect(
      screen.getByText('No fellowship members match the active search and filter criteria.')
    ).toBeInTheDocument();
  });

  it('renders President authoritative roster DataTable when activeRole is President / Executive', async () => {
    mockOutletContext.activeRole = 'President / Executive';
    vi.spyOn(departmentService, 'getDepartments').mockResolvedValue([]);
    vi.spyOn(presidentService, 'getRoster').mockResolvedValue({
      data: mockPresidentRoster,
      total: 2,
      page: 1,
      limit: 15,
    });

    render(
      <MemoryRouter>
        <AdminMembers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('table', { name: 'Fellowship Executive Roster' })).toBeInTheDocument();
      expect(screen.getAllByText('Sister Mary Philip')[0]).toBeInTheDocument();
      expect(screen.getAllByText('Brother Daniel King')[0]).toBeInTheDocument();
    });

    const headers = screen.getAllByRole('columnheader');
    expect(headers[0]).toHaveTextContent('Member Name');
    expect(screen.getAllByText('Vice President')[0]).toBeInTheDocument();
  });
});
