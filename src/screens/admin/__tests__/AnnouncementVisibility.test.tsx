/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AdminContentEditor } from '../AdminContentEditor';
import { announcementsService } from '../../../services/announcements/announcements.service';
import { AdminContentItem } from '../../../types/adminTypes';

const mockNavigate = vi.fn();
let mockOutletContext: any = {};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useOutletContext: () => mockOutletContext,
  };
});

function renderEditor(initialEntry = '/admin/content/new') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/admin/content/new" element={<AdminContentEditor />} />
        <Route path="/admin/content/edit/:id" element={<AdminContentEditor />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('AdminContentEditor Announcement Public Visibility & Member-Target Safeguard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    mockOutletContext = {
      activeRole: 'Publicity Coordinator',
      contentItems: [] as AdminContentItem[],
      addContent: vi.fn(() => 'local-ann-1'),
      updateContent: vi.fn(),
    };
  });

  it('1. allows enabling "Show on public website" for a general announcement and persists isPublic: true', async () => {
    const createSpy = vi.spyOn(announcementsService, 'createAnnouncement').mockResolvedValue({
      id: 'ann-101',
      title: 'Easter Cantata Service',
      message: 'All are invited to join us.',
      excerpt: 'All are invited to join us.',
      content: 'All are invited to join us.',
      category: 'General',
      publishedAt: '2026-11-25T10:00:00Z',
      author: 'Publicity Coordinator',
      status: 'Draft',
      isPublic: true,
      isMemberTargeted: false,
    });

    renderEditor();

    const titleInput = screen.getByLabelText(/Announcement Title/i);
    const bodyInput = screen.getByLabelText(/Body Content/i);
    const publicToggle = screen.getByRole('switch', { name: /Show on public website/i }) as HTMLInputElement;

    expect(publicToggle.disabled).toBe(false);
    expect(publicToggle.checked).toBe(false);

    fireEvent.change(titleInput, { target: { value: 'Easter Cantata Service' } });
    fireEvent.change(bodyInput, { target: { value: 'All are invited to join us.' } });
    fireEvent.click(publicToggle);

    expect(publicToggle.checked).toBe(true);

    fireEvent.click(document.getElementById('save-draft-header-btn')!);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Easter Cantata Service',
          isPublic: true,
        })
      );
    });

    expect(mockOutletContext.addContent).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Announcement',
        status: 'Draft',
        isPublic: true,
      })
    );
  });

  it('2. persists isPublic: false when saving with the public toggle off', async () => {
    const createSpy = vi.spyOn(announcementsService, 'createAnnouncement').mockResolvedValue({
      id: 'ann-102',
      title: 'Weekly Prayer Notice',
      message: 'Wednesday at 5pm',
      excerpt: 'Wednesday at 5pm',
      content: 'Wednesday at 5pm',
      category: 'General',
      publishedAt: '2026-11-25T10:00:00Z',
      author: 'Publicity Coordinator',
      status: 'Draft',
      isPublic: false,
      isMemberTargeted: false,
    });

    renderEditor();

    fireEvent.change(screen.getByLabelText(/Announcement Title/i), {
      target: { value: 'Weekly Prayer Notice' },
    });
    fireEvent.change(screen.getByLabelText(/Body Content/i), {
      target: { value: 'Wednesday at 5pm' },
    });

    const publicToggle = screen.getByRole('switch', { name: /Show on public website/i }) as HTMLInputElement;
    expect(publicToggle.checked).toBe(false);

    fireEvent.click(document.getElementById('save-draft-header-btn')!);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Weekly Prayer Notice',
          isPublic: false,
        })
      );
    });
  });

  it('3. initializes toggle as checked when editing a saved general announcement with isPublic: true', async () => {
    mockOutletContext.contentItems = [
      {
        id: 'ann-saved-public',
        type: 'Announcement',
        title: 'Freshers Thanksgiving Sunday',
        status: 'Published',
        author: 'Publicity Coordinator',
        category: 'Events',
        introduction: 'Join our thanksgiving service this Sunday.',
        isPublic: true,
        targetAudience: 'all',
        isMemberTargeted: false,
        createdAt: '2026-11-20T00:00:00Z',
        updatedAt: '2026-11-20T00:00:00Z',
      },
    ];

    renderEditor('/admin/content/edit/ann-saved-public');

    const publicToggle = screen.getByRole('switch', { name: /Show on public website/i }) as HTMLInputElement;
    expect(publicToggle.checked).toBe(true);
    expect(publicToggle.disabled).toBe(false);
    expect(screen.getByDisplayValue('Freshers Thanksgiving Sunday')).toBeInTheDocument();
  });

  it('4 & 8. disables public website toggle and displays clear explanation for member-targeted announcements', async () => {
    mockOutletContext.contentItems = [
      {
        id: 'ann-members-1',
        type: 'Announcement',
        title: 'Members General Meeting',
        status: 'Draft',
        author: 'Publicity Coordinator',
        introduction: 'Internal fellowship update.',
        targetAudience: 'members',
        isMemberTargeted: true,
        isPublic: false,
        createdAt: '2026-11-20T00:00:00Z',
        updatedAt: '2026-11-20T00:00:00Z',
      },
    ];

    renderEditor('/admin/content/edit/ann-members-1');

    const publicToggle = screen.getByRole('switch', { name: /Show on public website/i }) as HTMLInputElement;
    expect(publicToggle.checked).toBe(false);
    expect(publicToggle.disabled).toBe(true);

    const warning = document.getElementById('announcement-member-target-warning');
    expect(warning).toBeInTheDocument();
    expect(warning).toHaveTextContent(
      /Member-targeted announcements are restricted to signed-in fellowship members and cannot be shown on the public website/i
    );
  });

  it('5. automatically clears isPublic to false and disables toggle when switching from general to member-targeted', () => {
    renderEditor();

    const audienceSelect = screen.getByLabelText(/Target Audience/i) as HTMLSelectElement;
    const publicToggle = screen.getByRole('switch', { name: /Show on public website/i }) as HTMLInputElement;

    fireEvent.click(publicToggle);
    expect(publicToggle.checked).toBe(true);

    fireEvent.change(audienceSelect, { target: { value: 'subgroup' } });

    expect(publicToggle.checked).toBe(false);
    expect(publicToggle.disabled).toBe(true);
    expect(document.getElementById('announcement-member-target-warning')).toBeInTheDocument();
  });

  it('6. prevents submitting a member-targeted announcement with isPublic: true', async () => {
    const createSpy = vi.spyOn(announcementsService, 'createAnnouncement').mockResolvedValue({
      id: 'ann-safe',
      title: 'Executives Retreat',
      message: 'Closed session',
      excerpt: 'Closed session',
      content: 'Closed session',
      category: 'General',
      publishedAt: '2026-11-25T10:00:00Z',
      author: 'Publicity Coordinator',
      status: 'Draft',
      isPublic: false,
      targetAudience: 'executives',
      isMemberTargeted: true,
    });

    renderEditor();

    fireEvent.change(screen.getByLabelText(/Announcement Title/i), {
      target: { value: 'Executives Retreat' },
    });
    fireEvent.change(screen.getByLabelText(/Target Audience/i), {
      target: { value: 'executives' },
    });

    const publicToggle = screen.getByRole('switch', { name: /Show on public website/i }) as HTMLInputElement;
    // Attempt click while disabled
    fireEvent.click(publicToggle);
    expect(publicToggle.checked).toBe(false);

    fireEvent.click(document.getElementById('save-draft-header-btn')!);

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          targetAudience: 'executives',
          isPublic: false,
        })
      );
    });
  });

  it('7. keeps editorial status unchanged and does not silently mutate audience when toggling isPublic', async () => {
    const editSpy = vi.spyOn(announcementsService, 'editRevision').mockResolvedValue({
      id: 'ann-review-1',
      title: 'Pending Revival Alert',
      message: 'Ready for review',
      excerpt: 'Ready for review',
      content: 'Ready for review',
      category: 'General',
      publishedAt: '2026-11-25T10:00:00Z',
      author: 'Publicity Coordinator',
      status: 'Pending Review',
      isPublic: true,
      isMemberTargeted: false,
    });

    mockOutletContext.contentItems = [
      {
        id: 'ann-review-1',
        type: 'Announcement',
        title: 'Pending Revival Alert',
        status: 'Pending Review',
        author: 'Publicity Coordinator',
        introduction: 'Ready for review',
        isPublic: false,
        createdAt: '2026-11-20T00:00:00Z',
        updatedAt: '2026-11-20T00:00:00Z',
      },
    ];

    renderEditor('/admin/content/edit/ann-review-1');

    const publicToggle = screen.getByRole('switch', { name: /Show on public website/i });
    fireEvent.click(publicToggle);

    // Click Preview (calls handleSave with current status 'Pending Review', NOT changing status)
    fireEvent.click(document.getElementById('continue-to-preview-btn')!);

    await waitFor(() => {
      expect(editSpy).toHaveBeenCalledWith(
        'ann-review-1',
        expect.objectContaining({
          isPublic: true,
        })
      );
    });

    // targetAudience should NOT be injected if it was not present and user didn't change audience
    const editArg = editSpy.mock.calls[0][1];
    expect(editArg.targetAudience).toBeUndefined();

    expect(mockOutletContext.updateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'ann-review-1',
        status: 'Pending Review',
        isPublic: true,
        isPublished: false,
      })
    );
  });
});
