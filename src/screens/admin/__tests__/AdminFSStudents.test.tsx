/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminFSStudents } from '../AdminFSStudents';
import { fsService } from '../../../services/fs/fs.service';
import { FSStudentRosterItem } from '../../../types';

const mockRoster: FSStudentRosterItem[] = [
  {
    id: 'stud-1',
    userId: 'usr-1',
    studentName: 'Chukwuma Eze',
    studentEmail: 'chukwuma.eze@futa.edu.ng',
    classId: 'cls-batch-a',
    status: 'Active',
    createdAt: '2026-01-10T00:00:00.000Z',
  },
  {
    id: 'stud-2',
    userId: 'usr-2',
    studentName: 'Funmilayo Oni',
    studentEmail: 'funmilayo.oni@futa.edu.ng',
    classId: 'cls-batch-a',
    status: 'Not Completed',
    createdAt: '2026-01-12T00:00:00.000Z',
  },
  {
    id: 'stud-3',
    userId: 'usr-3',
    studentName: 'Deborah Ade',
    studentEmail: 'deborah.ade@futa.edu.ng',
    classId: 'cls-batch-b',
    status: 'Graduated',
    createdAt: '2025-09-01T00:00:00.000Z',
  },
];

describe('AdminFSStudents Shared Table Migration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the shared DataTable with accessible headers, column scopes, and student records', async () => {
    vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue(mockRoster);

    render(
      <MemoryRouter>
        <AdminFSStudents />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
    });

    const table = screen.getByRole('table', { name: 'Fellowship School Student Roster' });
    expect(table).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(4);
    expect(headers[0]).toHaveAttribute('scope', 'col');
    expect(headers[0]).toHaveTextContent('Student');
    expect(headers[1]).toHaveTextContent('Class ID');
    expect(headers[2]).toHaveTextContent('Status');
    expect(headers[3]).toHaveTextContent('Lifecycle Actions');

    expect(screen.getAllByText('Funmilayo Oni')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Deborah Ade')[0]).toBeInTheDocument();
  });

  it('filters students dynamically when search query is entered', async () => {
    vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue(mockRoster);

    render(
      <MemoryRouter>
        <AdminFSStudents />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/search student by name, email, or id/i);
    fireEvent.change(searchInput, { target: { value: 'Chukwuma' } });

    expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
    expect(screen.queryByText('Funmilayo Oni')).not.toBeInTheDocument();
    expect(screen.queryByText('Deborah Ade')).not.toBeInTheDocument();
  });

  it('filters students by status filter dropdown', async () => {
    vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue(mockRoster);

    render(
      <MemoryRouter>
        <AdminFSStudents />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
    });

    const statusSelect = screen.getByLabelText('Filter by student status');
    fireEvent.change(statusSelect, { target: { value: 'Not Completed' } });

    expect(screen.getAllByText('Funmilayo Oni')[0]).toBeInTheDocument();
    expect(screen.queryByText('Chukwuma Eze')).not.toBeInTheDocument();
    expect(screen.queryByText('Deborah Ade')).not.toBeInTheDocument();
  });

  it('renders empty state when search criteria match no students', async () => {
    vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue(mockRoster);

    render(
      <MemoryRouter>
        <AdminFSStudents />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText(/search student by name, email, or id/i);
    fireEvent.change(searchInput, { target: { value: 'Nonexistent Student 999' } });

    expect(screen.getByText('No Matching Students Found')).toBeInTheDocument();
  });

  it('opens and closes student details modal upon Details button click', async () => {
    vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue(mockRoster);
    const getStudentByIdSpy = vi.spyOn(fsService, 'getStudentById').mockResolvedValue({
      ...mockRoster[0],
      createdAt: '2026-01-10T00:00:00.000Z',
    });

    render(
      <MemoryRouter>
        <AdminFSStudents />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
    });

    const detailsBtns = screen.getAllByTestId('roster-details-btn-stud-1');
    fireEvent.click(detailsBtns[0]);

    await waitFor(() => {
      expect(getStudentByIdSpy).toHaveBeenCalledWith('stud-1');
    });

    expect(screen.getByText('Fellowship School Student Details')).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: /close student details dialog/i });
    fireEvent.click(closeBtn);

    expect(screen.queryByText('Fellowship School Student Details')).not.toBeInTheDocument();
  });

  it('handles withdraw confirmation dialog flow for active students', async () => {
    vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue(mockRoster);
    const withdrawSpy = vi.spyOn(fsService, 'withdrawStudent').mockResolvedValue({
      id: 'stud-1',
      status: 'Withdrawn',
      withdrawnAt: '2026-03-01T00:00:00.000Z',
    });

    render(
      <MemoryRouter>
        <AdminFSStudents />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Chukwuma Eze')[0]).toBeInTheDocument();
    });

    const withdrawBtns = screen.getAllByTestId('roster-withdraw-btn-stud-1');
    fireEvent.click(withdrawBtns[0]);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Confirm Student Withdrawal')).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', { name: /confirm withdraw/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(withdrawSpy).toHaveBeenCalledWith('stud-1');
    });
  });

  it('renders mobile cards with student identity, status badge, academic metadata, and responsive action handlers', async () => {
    vi.spyOn(fsService, 'getStudentRoster').mockResolvedValue(mockRoster);
    const getStudentByIdSpy = vi.spyOn(fsService, 'getStudentById').mockResolvedValue({
      ...mockRoster[0],
      createdAt: '2026-01-10T00:00:00.000Z',
    });

    render(
      <MemoryRouter>
        <AdminFSStudents />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('fs-student-card-stud-1')).toBeInTheDocument();
    });

    // Verify all 3 mobile cards exist
    expect(screen.getByTestId('fs-student-card-stud-1')).toBeInTheDocument();
    expect(screen.getByTestId('fs-student-card-stud-2')).toBeInTheDocument();
    expect(screen.getByTestId('fs-student-card-stud-3')).toBeInTheDocument();

    // Verify mobile card contents for stud-1
    const card1 = screen.getByTestId('fs-student-card-stud-1');
    expect(within(card1).getByText('Chukwuma Eze')).toBeInTheDocument();
    expect(within(card1).getByText('chukwuma.eze@futa.edu.ng')).toBeInTheDocument();
    expect(within(card1).getByText('Active')).toBeInTheDocument();
    expect(within(card1).getByText(/cls-batch-a/)).toBeInTheDocument();

    // Trigger details modal from mobile card button
    const mobileDetailsBtn = within(card1).getByTestId('roster-details-btn-stud-1');
    fireEvent.click(mobileDetailsBtn);

    await waitFor(() => {
      expect(getStudentByIdSpy).toHaveBeenCalledWith('stud-1');
    });
    expect(screen.getByText('Fellowship School Student Details')).toBeInTheDocument();

    // Close modal
    const closeBtn = screen.getByRole('button', { name: /close student details dialog/i });
    fireEvent.click(closeBtn);
    expect(screen.queryByText('Fellowship School Student Details')).not.toBeInTheDocument();

    // Non-active students should have disabled withdraw button
    const card2 = screen.getByTestId('fs-student-card-stud-2');
    const mobileWithdrawBtnNotActive = within(card2).getByTestId('roster-withdraw-btn-stud-2');
    expect(mobileWithdrawBtnNotActive).toBeDisabled();
  });
});
