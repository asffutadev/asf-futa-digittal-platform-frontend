/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminFSTeachers } from '../AdminFSTeachers';
import { fsService } from '../../../services/fs/fs.service';
import { FSTeacherAssignment, FSClass } from '../../../types';

const mockAssignments: FSTeacherAssignment[] = [
  {
    id: 'assign-1',
    classId: 'cls-batch-a',
    className: 'Foundational Truths Cohort A',
    userId: 'usr-teacher-1',
    teacherName: 'Pastor David Olatunji',
    teacherEmail: 'david.olatunji@futa.edu.ng',
    academicSession: '2025/2026',
    assignedBy: 'admin-1',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'assign-2',
    classId: 'cls-batch-b',
    className: 'Christian Discipleship Cohort B',
    userId: 'usr-teacher-2',
    teacherName: 'Sister Grace Adebayo',
    teacherEmail: 'grace.adebayo@futa.edu.ng',
    academicSession: '2025/2026',
    assignedBy: 'admin-1',
    createdAt: '2026-01-15T00:00:00.000Z',
  },
];

const mockClasses: FSClass[] = [
  {
    id: 'cls-batch-a',
    name: 'Foundational Truths Cohort A',
    academicSession: '2025/2026',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cls-batch-b',
    name: 'Christian Discipleship Cohort B',
    academicSession: '2025/2026',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

describe('AdminFSTeachers Shared Table Migration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the shared DataTable with accessible headers, column scopes, and teacher assignments', async () => {
    vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue(mockAssignments);
    vi.spyOn(fsService, 'getClasses').mockResolvedValue(mockClasses);
    vi.spyOn(fsService, 'getEligibleTeachers').mockResolvedValue({
      teachers: [],
      meta: { total: 0, page: 1, limit: 20 },
    });

    render(
      <MemoryRouter>
        <AdminFSTeachers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Pastor David Olatunji')[0]).toBeInTheDocument();
    });

    const table = screen.getByRole('table', { name: 'Fellowship School Teachers Directory' });
    expect(table).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(4);
    expect(headers[0]).toHaveAttribute('scope', 'col');
    expect(headers[0]).toHaveTextContent('Teacher');
    expect(headers[1]).toHaveTextContent('Assigned Class');
    expect(headers[2]).toHaveTextContent('User ID');
    expect(headers[3]).toHaveTextContent('Actions');

    expect(screen.getAllByText('Sister Grace Adebayo')[0]).toBeInTheDocument();
    expect(screen.getAllByText('usr-teacher-1')[0]).toBeInTheDocument();
    expect(screen.getAllByText('usr-teacher-2')[0]).toBeInTheDocument();
  });

  it('filters teacher assignments dynamically when search query is entered', async () => {
    vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue(mockAssignments);
    vi.spyOn(fsService, 'getClasses').mockResolvedValue(mockClasses);
    vi.spyOn(fsService, 'getEligibleTeachers').mockResolvedValue({
      teachers: [],
      meta: { total: 0, page: 1, limit: 20 },
    });

    render(
      <MemoryRouter>
        <AdminFSTeachers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Pastor David Olatunji')[0]).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/search teacher assignments/i);
    fireEvent.change(searchInput, { target: { value: 'Olatunji' } });

    expect(screen.getAllByText('Pastor David Olatunji')[0]).toBeInTheDocument();
    expect(screen.queryByText('Sister Grace Adebayo')).not.toBeInTheDocument();
  });

  it('filters teacher assignments by class filter dropdown', async () => {
    vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue(mockAssignments);
    vi.spyOn(fsService, 'getClasses').mockResolvedValue(mockClasses);
    vi.spyOn(fsService, 'getEligibleTeachers').mockResolvedValue({
      teachers: [],
      meta: { total: 0, page: 1, limit: 20 },
    });

    render(
      <MemoryRouter>
        <AdminFSTeachers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Pastor David Olatunji')[0]).toBeInTheDocument();
    });

    const classSelect = screen.getByLabelText('Filter teacher assignments by class');
    fireEvent.change(classSelect, { target: { value: 'cls-batch-b' } });

    await waitFor(() => {
      expect(fsService.getTeacherAssignments).toHaveBeenCalledWith('cls-batch-b');
    });
  });

  it('renders empty state when search matches no teacher assignments', async () => {
    vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue(mockAssignments);
    vi.spyOn(fsService, 'getClasses').mockResolvedValue(mockClasses);
    vi.spyOn(fsService, 'getEligibleTeachers').mockResolvedValue({
      teachers: [],
      meta: { total: 0, page: 1, limit: 20 },
    });

    render(
      <MemoryRouter>
        <AdminFSTeachers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Pastor David Olatunji')[0]).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/search teacher assignments/i);
    fireEvent.change(searchInput, { target: { value: 'Nonexistent Teacher 999' } });

    expect(screen.getByText('No FS Teacher Assignments Found')).toBeInTheDocument();
  });

  it('removes teacher assignment when Remove button is clicked', async () => {
    vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue(mockAssignments);
    vi.spyOn(fsService, 'getClasses').mockResolvedValue(mockClasses);
    vi.spyOn(fsService, 'getEligibleTeachers').mockResolvedValue({
      teachers: [],
      meta: { total: 0, page: 1, limit: 20 },
    });
    const removeSpy = vi.spyOn(fsService, 'removeTeacherAssignment').mockResolvedValue({
      removed: true,
      message: 'Teacher assignment removed successfully',
    });

    render(
      <MemoryRouter>
        <AdminFSTeachers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Pastor David Olatunji')[0]).toBeInTheDocument();
    });

    const removeBtn = screen.getByTestId('remove-teacher-assignment-assign-1');
    fireEvent.click(removeBtn);

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith('cls-batch-a', 'usr-teacher-1');
    });

    expect(screen.queryByText('Pastor David Olatunji')).not.toBeInTheDocument();
    expect(screen.getAllByText('Sister Grace Adebayo')[0]).toBeInTheDocument();
  });

  it('renders mobile cards with teacher details, class assignment, and mobile remove button', async () => {
    vi.spyOn(fsService, 'getTeacherAssignments').mockResolvedValue(mockAssignments);
    vi.spyOn(fsService, 'getClasses').mockResolvedValue(mockClasses);
    vi.spyOn(fsService, 'getEligibleTeachers').mockResolvedValue({
      teachers: [],
      meta: { total: 0, page: 1, limit: 20 },
    });
    const removeSpy = vi.spyOn(fsService, 'removeTeacherAssignment').mockResolvedValue({
      removed: true,
      message: 'Teacher assignment removed successfully',
    });

    render(
      <MemoryRouter>
        <AdminFSTeachers />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('fs-teacher-card-assign-1')).toBeInTheDocument();
    });

    expect(screen.getByTestId('fs-teacher-card-assign-2')).toBeInTheDocument();

    const card1 = screen.getByTestId('fs-teacher-card-assign-1');
    expect(within(card1).getByText('Pastor David Olatunji')).toBeInTheDocument();
    expect(within(card1).getByText('david.olatunji@futa.edu.ng')).toBeInTheDocument();
    expect(within(card1).getByText('Foundational Truths Cohort A')).toBeInTheDocument();
    expect(within(card1).getByText('2025/2026')).toBeInTheDocument();
    expect(within(card1).getByText('usr-teacher-1')).toBeInTheDocument();

    const mobileRemoveBtn = screen.getByTestId('remove-teacher-btn-assign-1');
    expect(mobileRemoveBtn).toBeInTheDocument();
    fireEvent.click(mobileRemoveBtn);

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith('cls-batch-a', 'usr-teacher-1');
    });
  });
});
