/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminContentLibrary } from '../AdminContentLibrary';
import { AdminContentItem } from '../../../types/adminTypes';

const mockNavigate = vi.fn();

const mockContentItems: AdminContentItem[] = [
  {
    id: 'bs-1',
    title: 'The Beatitudes and the Kingdom',
    type: 'Bible Study',
    status: 'Published',
    author: 'Bro. Emmanuel Ade',
    authorRole: 'Bible Study Coordinator',
    date: 'Jan 15, 2026',
    lessonNumber: 1,
    keyScripture: 'Matthew 5:1-12',
    introduction: 'Understanding the divine character expected of kingdom citizens.',
    discussionQuestions: ['How does meekness contrast with worldly ambition?'],
    createdAt: '2026-01-15T00:00:00Z',
    updatedAt: '2026-01-15T00:00:00Z',
  },
  {
    id: 'bs-2',
    title: 'Parable of the Sower',
    type: 'Bible Study',
    status: 'Draft',
    author: 'Sis. Grace Olu',
    authorRole: 'Assistant Coordinator',
    date: 'Feb 10, 2026',
    lessonNumber: 2,
    keyScripture: 'Matthew 13:1-23',
    introduction: 'Examining the four soils and the state of our spiritual hearts.',
    discussionQuestions: ['What are the thorns in modern life?'],
    createdAt: '2026-02-10T00:00:00Z',
    updatedAt: '2026-02-10T00:00:00Z',
  },
  {
    id: 'ann-1',
    title: 'Joint Campus Revival Conference',
    type: 'Announcement',
    category: 'Fellowship Event',
    status: 'Pending Review',
    author: 'Publicity Lead',
    authorRole: 'Publicity Coordinator',
    date: 'Mar 01, 2026',
    summary: 'Annual campus-wide revival scheduled for ETF Hall.',
    introduction: 'Special announcement for all fellowship members.',
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
  },
];

let mockOutletContext = {
  activeRole: 'Bible Study Coordinator',
  contentItems: mockContentItems,
  deleteContent: vi.fn(),
  updateContentStatus: vi.fn(),
  addContent: vi.fn(),
};

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => mockOutletContext,
    useNavigate: () => mockNavigate,
  };
});

describe('AdminContentLibrary Shared Table Migration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOutletContext = {
      activeRole: 'Bible Study Coordinator',
      contentItems: [...mockContentItems],
      deleteContent: vi.fn(),
      updateContentStatus: vi.fn(),
      addContent: vi.fn(),
    };
  });

  it('renders the shared DataTable with accessible table headers, columns, and content entries', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    const table = screen.getByRole('table', { name: 'Bible Study Content Library' });
    expect(table).toBeInTheDocument();

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(6);
    expect(headers[0]).toHaveTextContent('Lesson & Title');
    expect(headers[1]).toHaveTextContent('Key Scripture');
    expect(headers[2]).toHaveTextContent('Prepared By');
    expect(headers[3]).toHaveTextContent('Status');
    expect(headers[4]).toHaveTextContent('Date');
    expect(headers[5]).toHaveTextContent('Actions');

    // Confirm rendered entries
    expect(screen.getAllByText('The Beatitudes and the Kingdom')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Parable of the Sower')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Joint Campus Revival Conference')[0]).toBeInTheDocument();
  });

  it('filters content records when active status tab is clicked', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    // Click "Draft" tab
    const draftTab = screen.getByRole('button', { name: /Draft/i });
    fireEvent.click(draftTab);

    // Parable of the Sower is Draft
    expect(screen.getAllByText('Parable of the Sower')[0]).toBeInTheDocument();
    // The Beatitudes and the Kingdom is Published
    expect(screen.queryByText('The Beatitudes and the Kingdom')).not.toBeInTheDocument();
  });

  it('filters content records dynamically through search query', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/search by title, scripture reference, or author/i);
    fireEvent.change(searchInput, { target: { value: 'Revival Conference' } });

    expect(screen.getAllByText('Joint Campus Revival Conference')[0]).toBeInTheDocument();
    expect(screen.queryByText('The Beatitudes and the Kingdom')).not.toBeInTheDocument();
    expect(screen.queryByText('Parable of the Sower')).not.toBeInTheDocument();
  });

  it('filters by category type dropdown', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    const select = screen.getByDisplayValue('All Categories');
    fireEvent.change(select, { target: { value: 'Announcement' } });

    expect(screen.getAllByText('Joint Campus Revival Conference')[0]).toBeInTheDocument();
    expect(screen.queryByText('The Beatitudes and the Kingdom')).not.toBeInTheDocument();
  });

  it('renders custom empty state when filter returns no matching items', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    const searchInput = screen.getByPlaceholderText(/search by title, scripture reference, or author/i);
    fireEvent.change(searchInput, { target: { value: 'Nonexistent Outline Title 12345' } });

    expect(screen.getByText('No Outlines Found')).toBeInTheDocument();
    expect(screen.getByText(/There are no items matching your criteria/i)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('triggers navigation on preview and edit buttons', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    const previewButtons = screen.getAllByTitle('Preview Member Experience');
    expect(previewButtons.length).toBeGreaterThan(0);
    fireEvent.click(previewButtons[0]);
    expect(mockNavigate).toHaveBeenCalledWith('/admin/content/preview/bs-1');

    const editButtons = screen.getAllByTitle('Edit Content');
    expect(editButtons.length).toBeGreaterThan(0);
    fireEvent.click(editButtons[0]);
    expect(mockNavigate).toHaveBeenCalledWith('/admin/content/edit/bs-1');
  });

  it('opens publish/schedule modal for non-published items', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    // 'bs-2' (Draft) has "Publish / Schedule" button
    const publishButton = screen.getAllByRole('button', { name: /Publish \/ Schedule/i })[0];
    fireEvent.click(publishButton);

    // Modal should appear
    expect(screen.getByText(/Publish or Schedule Outline/i)).toBeInTheDocument();
  });

  it('opens archive/delete modal when delete button is clicked', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    const deleteButtons = screen.getAllByTitle('Archive / Delete');
    expect(deleteButtons.length).toBeGreaterThan(0);
    fireEvent.click(deleteButtons[0]);

    // Modal should appear
    expect(screen.getByText(/Archive or Delete Study Outline/i)).toBeInTheDocument();
  });

  it('renders Announcement tag and category correctly in table row', () => {
    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    expect(screen.getAllByText('ANNOUNCEMENT')[0]).toBeInTheDocument();
    expect(screen.getAllByText('Fellowship Event')[0]).toBeInTheDocument();
    expect(screen.getAllByText('LESSON 1')[0]).toBeInTheDocument();
  });
});

describe('AdminContentLibrary Publicity Coordinator Announcements Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOutletContext = {
      activeRole: 'Publicity Coordinator',
      contentItems: [...mockContentItems],
      deleteContent: vi.fn(),
      updateContentStatus: vi.fn(),
      addContent: vi.fn(),
    };
  });

  it('loads announcements from announcementsService and excludes Bible Study outline terminology', async () => {
    const { announcementsService } = await import('../../../services/announcements/announcements.service');
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([
      {
        id: 'ann-db-1',
        title: 'Sunday Thanksgiving Service',
        message: 'Join us this Sunday at 8am.',
        content: 'Join us this Sunday at 8am.',
        excerpt: 'Join us this Sunday at 8am.',
        category: 'Service',
        publishedAt: '2026-11-20T08:00:00.000Z',
        author: 'Publicity Coordinator',
        status: 'Published',
        isPublic: true,
        isMemberTargeted: false,
      },
    ]);

    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    const table = await screen.findByRole('table', { name: 'Announcements Library' });
    expect(table).toBeInTheDocument();
    expect(screen.getAllByText('Sunday Thanksgiving Service')[0]).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New Announcement/i })).toBeInTheDocument();

    // Must NOT show Bible Study outline headings or buttons
    expect(screen.queryByText('Key Scripture')).not.toBeInTheDocument();
    expect(screen.queryByText('Upload Study (PDF)')).not.toBeInTheDocument();
    expect(screen.queryByText('New Study Outline')).not.toBeInTheDocument();
    expect(screen.queryByText(/LESSON 1/i)).not.toBeInTheDocument();
  });

  it('renders No Announcements Found empty state when no announcements exist', async () => {
    const { announcementsService } = await import('../../../services/announcements/announcements.service');
    vi.spyOn(announcementsService, 'getAnnouncements').mockResolvedValue([]);

    render(
      <MemoryRouter>
        <AdminContentLibrary />
      </MemoryRouter>
    );

    expect(await screen.findByText('No Announcements Found')).toBeInTheDocument();
    expect(screen.queryByText('No Outlines Found')).not.toBeInTheDocument();
  });
});
