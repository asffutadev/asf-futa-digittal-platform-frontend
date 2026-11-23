/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AdminHandover } from '../AdminHandover';
import { apiClient } from '../../../services/api/client';
import {
  HANDOVER_CSV_HEADER_LINE,
  HANDOVER_CSV_TEMPLATE,
} from '../../../services/handover/handover.service';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useOutletContext: () => ({
      activeRole: 'President / Executive',
    }),
  };
});

describe('AdminHandover UI & Final Resolution Contract Verification', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('generates the CSV template with name,academicLevel,subgroup,office and human-readable office names (never memberId,officeId)', async () => {
    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-handover-template');
    const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    render(
      <MemoryRouter>
        <AdminHandover />
      </MemoryRouter>
    );

    const downloadBtn = screen.getByRole('button', { name: /Download CSV Template/i });
    fireEvent.click(downloadBtn);

    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLSpy).toHaveBeenCalledTimes(1);

    expect(screen.queryByText(/memberId,officeId/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/name,academicLevel,subgroup,office/i).length).toBeGreaterThan(0);

    const refToggleBtn = screen.getByRole('button', { name: /View Offices & Subgroups/i });
    fireEvent.click(refToggleBtn);

    expect(screen.getByText('Evangelism/Follow-up')).toBeInTheDocument();
    expect(screen.getByText('Bible Study Coordinator')).toBeInTheDocument();
    expect(screen.queryByText('bible-study-coordinator')).not.toBeInTheDocument();
  });

  it('enforces the 30-row limit with pre-submission indicator, disables upload at 31 rows, and validates 0/1/30/31 boundaries', async () => {
    const postSpy = vi.spyOn(apiClient, 'post');

    render(
      <MemoryRouter>
        <AdminHandover />
      </MemoryRouter>
    );

    const textarea = document.getElementById('handover-csv-textarea') as HTMLTextAreaElement;
    const uploadBtn = document.getElementById('upload-handover-btn') as HTMLButtonElement;

    // Empty CSV -> upload disabled; 0 data rows (headers only) -> 0 / 30 indicator
    expect(uploadBtn).toBeDisabled();
    fireEvent.change(textarea, { target: { value: HANDOVER_CSV_HEADER_LINE } });
    expect(screen.getByTestId('handover-row-count-indicator')).toHaveTextContent('0 / 30 data rows');

    // 1 data row -> upload enabled
    fireEvent.change(textarea, {
      target: {
        value: `${HANDOVER_CSV_HEADER_LINE}\nSam Luke,300 Level,Bible Study,Bible Study Coordinator`,
      },
    });
    expect(screen.getByTestId('handover-row-count-indicator')).toHaveTextContent('1 / 30 data rows');
    expect(uploadBtn).not.toBeDisabled();

    // 30 data rows -> exact limit, upload still enabled, no warning
    const thirtyRowsCsv = [
      HANDOVER_CSV_HEADER_LINE,
      ...Array.from(
        { length: 30 },
        (_, i) => `Member ${i + 1},300 Level,Bible Study,Bible Study Coordinator`
      ),
    ].join('\n');
    fireEvent.change(textarea, { target: { value: thirtyRowsCsv } });
    expect(screen.getByTestId('handover-row-count-indicator')).toHaveTextContent('30 / 30 data rows');
    expect(screen.queryByTestId('handover-row-limit-warning')).not.toBeInTheDocument();
    expect(uploadBtn).not.toBeDisabled();

    // 31 data rows -> over limit, warning shown, upload button disabled
    const thirtyOneRowsCsv = [
      HANDOVER_CSV_HEADER_LINE,
      ...Array.from(
        { length: 31 },
        (_, i) => `Member ${i + 1},300 Level,Bible Study,Bible Study Coordinator`
      ),
    ].join('\n');

    fireEvent.change(textarea, { target: { value: thirtyOneRowsCsv } });

    expect(screen.getByTestId('handover-row-count-indicator')).toHaveTextContent(
      '31 / 30 data rows'
    );
    expect(screen.getByTestId('handover-row-limit-warning')).toHaveTextContent(
      'Maximum 30 data rows allowed. Your CSV currently contains 31 data rows.'
    );
    expect(uploadBtn).toBeDisabled();

    // Direct form submit guard also blocks network POST when > 30 rows
    const form = uploadBtn.closest('form') as HTMLFormElement;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(screen.getByText('Maximum Row Limit Exceeded')).toBeInTheDocument();
    });
    expect(
      screen.getByText(/CSV exceeds the maximum limit of 30 data rows \(31 rows provided\)/i)
    ).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    // Verify no raw /api/ endpoint path strings are leaked in AdminHandover UI copy
    expect(document.body.textContent || '').not.toMatch(/\/api\/president\/handovers/i);
  });

  it('renders VALID, AMBIGUOUS, NOT_FOUND, and INACTIVE rows on HTTP 422 Draft, displays validationErrors verbatim without parsing, and NEVER renders member IDs or emails', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
      statusCode: 422,
      code: 'HANDOVER_VALIDATION_FAILED',
      message: 'CSV contains unresolved or invalid rows.',
      details: {
        id: 'ho-422-draft',
        status: 'Draft',
        rows: [
          {
            name: 'Sam Luke',
            academicLevel: '300 Level',
            subgroup: 'Bible Study',
            office: 'Bible Study Coordinator',
            result: 'VALID',
            memberId: '11111111-2222-3333-4444-555555555555',
            email: 'sam.secret@example.com',
          },
          {
            name: 'Jane Smith',
            academicLevel: '400 Level',
            subgroup: 'Publicity',
            office: 'Publicity Coordinator',
            result: 'AMBIGUOUS',
            candidates: [
              {
                id: 'aaaa1111-bbbb-cccc-dddd-eeeeffff0001',
                memberId: 'aaaa1111-bbbb-cccc-dddd-eeeeffff0001',
                email: 'janesmith1@example.com',
                name: 'Jane Smith',
                academicLevel: '400 Level',
                subgroup: 'Publicity',
                department: 'Computer Science',
              },
              {
                id: 'aaaa1111-bbbb-cccc-dddd-eeeeffff0002',
                memberId: 'aaaa1111-bbbb-cccc-dddd-eeeeffff0002',
                email: 'janesmith2@example.com',
                name: 'Jane Smith',
                academicLevel: '400 Level',
                subgroup: 'Publicity',
                department: 'Electrical Engineering',
              },
            ],
          },
          {
            name: 'John Doe',
            academicLevel: '200 Level',
            subgroup: 'Prayer',
            office: 'Prayer Coordinator',
            result: 'NOT_FOUND',
          },
          {
            name: 'Grace Ojo',
            academicLevel: '500 Level',
            subgroup: 'Choir',
            office: 'Choir Coordinator',
            result: 'INACTIVE',
            memberId: '99999999-8888-7777-6666-555555555555',
            email: 'grace.inactive@example.com',
          },
        ],
        validationErrors: [
          'Row 3: no member found for "John Doe"',
          'Row 4: unknown office "Custom Coordinator"',
          'Row 5: Duplicate assignment, repeats row 2',
        ],
      },
    });

    render(
      <MemoryRouter>
        <AdminHandover />
      </MemoryRouter>
    );

    const textarea = document.getElementById('handover-csv-textarea') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: HANDOVER_CSV_TEMPLATE } });

    const uploadBtn = document.getElementById('upload-handover-btn') as HTMLButtonElement;
    fireEvent.click(uploadBtn);

    await waitFor(() => {
      expect(screen.getByTestId('handover-resolution-rows')).toBeInTheDocument();
    });

    // Status is Draft
    expect(screen.getByTestId('handover-status-badge')).toHaveTextContent('Draft');

    // 1. VALID row
    const validRow = screen.getByTestId('handover-row-valid-0');
    expect(within(validRow).getByText('VALID')).toBeInTheDocument();
    expect(within(validRow).getByText('✓ Sam Luke')).toBeInTheDocument();
    expect(within(validRow).getByText('300 Level · Bible Study')).toBeInTheDocument();
    expect(within(validRow).getByText('Bible Study Coordinator')).toBeInTheDocument();

    // 2. AMBIGUOUS row with candidate name, academicLevel, subgroup, department
    const ambiguousRow = screen.getByTestId('handover-row-ambiguous-1');
    expect(within(ambiguousRow).getByText('AMBIGUOUS')).toBeInTheDocument();
    expect(within(ambiguousRow).getByText('More than one member matches:')).toBeInTheDocument();
    expect(within(ambiguousRow).getByText('Jane Smith · 400 Level · Publicity')).toBeInTheDocument();

    const candidate0 = screen.getByTestId('handover-row-1-candidate-0');
    expect(within(candidate0).getByText('Jane Smith')).toBeInTheDocument();
    expect(within(candidate0).getByText('400 Level · Publicity')).toBeInTheDocument();
    expect(within(candidate0).getByText('Computer Science')).toBeInTheDocument();

    const candidate1 = screen.getByTestId('handover-row-1-candidate-1');
    expect(within(candidate1).getByText('Jane Smith')).toBeInTheDocument();
    expect(within(candidate1).getByText('400 Level · Publicity')).toBeInTheDocument();
    expect(within(candidate1).getByText('Electrical Engineering')).toBeInTheDocument();

    // 3. NOT_FOUND row
    const notFoundRow = screen.getByTestId('handover-row-not-found-2');
    expect(within(notFoundRow).getByText('NOT_FOUND')).toBeInTheDocument();
    expect(within(notFoundRow).getByText('No existing member matches:')).toBeInTheDocument();
    expect(within(notFoundRow).getByText('John Doe · 200 Level · Prayer')).toBeInTheDocument();

    // 4. INACTIVE row (distinct from NOT_FOUND and VALID)
    const inactiveRow = screen.getByTestId('handover-row-inactive-3');
    expect(within(inactiveRow).getByText('INACTIVE')).toBeInTheDocument();
    expect(
      within(inactiveRow).getByText('Matched member is inactive or suspended:')
    ).toBeInTheDocument();
    expect(within(inactiveRow).getByText('Grace Ojo · 500 Level · Choir')).toBeInTheDocument();
    expect(
      within(inactiveRow).getByText(
        /that member is suspended or is not an active student/i
      )
    ).toBeInTheDocument();

    // 5. Validation errors rendered verbatim without parsing
    const validationErrorsPanel = screen.getByTestId('handover-validation-errors');
    expect(
      within(validationErrorsPanel).getByText('Row 3: no member found for "John Doe"')
    ).toBeInTheDocument();
    expect(
      within(validationErrorsPanel).getByText('Row 4: unknown office "Custom Coordinator"')
    ).toBeInTheDocument();
    expect(
      within(validationErrorsPanel).getByText('Row 5: Duplicate assignment, repeats row 2')
    ).toBeInTheDocument();

    // 6. Member IDs, UUIDs, and emails are NEVER rendered
    expect(screen.queryByText(/11111111-2222-3333-4444-555555555555/)).not.toBeInTheDocument();
    expect(screen.queryByText(/aaaa1111-bbbb-cccc-dddd-eeeeffff0001/)).not.toBeInTheDocument();
    expect(screen.queryByText(/aaaa1111-bbbb-cccc-dddd-eeeeffff0002/)).not.toBeInTheDocument();
    expect(screen.queryByText(/99999999-8888-7777-6666-555555555555/)).not.toBeInTheDocument();
    expect(screen.queryByText(/sam\.secret@example\.com/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/janesmith1@example\.com/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/janesmith2@example\.com/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/grace\.inactive@example\.com/i)).not.toBeInTheDocument();

    // 7. Draft / unresolved handover cannot be approved or published
    const approveBtn = document.getElementById('approve-handover-btn') as HTMLButtonElement;
    const publishBtn = document.getElementById('publish-handover-btn') as HTMLButtonElement;
    expect(approveBtn).toBeDisabled();
    expect(publishBtn).toBeDisabled();
  });

  it('displays backend HTTP 400 error message directly without manufacturing a different validation result', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValueOnce({
      statusCode: 400,
      code: 'INVALID_SUBGROUP',
      message: 'Row 2: subgroup "Unknown Subgroup" is not a canonical fellowship subgroup.',
      details: ['Row 2: subgroup "Unknown Subgroup" is not a canonical fellowship subgroup.'],
    });

    render(
      <MemoryRouter>
        <AdminHandover />
      </MemoryRouter>
    );

    const textarea = document.getElementById('handover-csv-textarea') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: HANDOVER_CSV_TEMPLATE } });

    const uploadBtn = document.getElementById('upload-handover-btn') as HTMLButtonElement;
    fireEvent.click(uploadBtn);

    await waitFor(() => {
      expect(
        screen.getAllByText(
          'Row 2: subgroup "Unknown Subgroup" is not a canonical fellowship subgroup.'
        ).length
      ).toBeGreaterThan(0);
    });
    expect(screen.queryByTestId('handover-detail-panel')).not.toBeInTheDocument();
  });

  it('handles HTTP 201 Validated -> Approval -> HTTP 409 Publication Conflict (shows failure, does not claim success, reloads state without inventing rows[]) -> Subsequent Publication', async () => {
    const postSpy = vi
      .spyOn(apiClient, 'post')
      // 1. Upload (201 Validated)
      .mockResolvedValueOnce({
        status: 'success',
        data: {
          id: 'ho-valid-2026',
          status: 'Validated',
          rows: [
            {
              name: 'Sam Luke',
              academicLevel: '300 Level',
              subgroup: 'Bible Study',
              office: 'Bible Study Coordinator',
              result: 'VALID',
            },
            {
              name: 'Jane Smith',
              academicLevel: '400 Level',
              subgroup: 'Publicity',
              office: 'Publicity Coordinator',
              result: 'VALID',
            },
          ],
          validationErrors: [],
        },
      } as any)
      // 2. Approve (200 Approved)
      .mockResolvedValueOnce({
        status: 'success',
        data: {
          id: 'ho-valid-2026',
          status: 'Approved',
          approvedAt: '2026-10-03T10:00:00Z',
          rows: [
            {
              name: 'Sam Luke',
              academicLevel: '300 Level',
              subgroup: 'Bible Study',
              office: 'Bible Study Coordinator',
              result: 'VALID',
            },
            {
              name: 'Jane Smith',
              academicLevel: '400 Level',
              subgroup: 'Publicity',
              office: 'Publicity Coordinator',
              result: 'VALID',
            },
          ],
          validationErrors: [],
        },
      } as any)
      // 3. First Publish attempt fails with 409 Conflict (member became inactive)
      .mockRejectedValueOnce({
        statusCode: 409,
        code: 'HANDOVER_PUBLISH_CONFLICT',
        message: 'Cannot publish handover: Jane Smith is no longer an active member.',
      })
      // 4. Second Publish attempt succeeds after member status is resolved
      .mockResolvedValueOnce({
        status: 'success',
        data: {
          id: 'ho-valid-2026',
          status: 'Published',
          publishedAt: '2026-10-03T10:05:00Z',
          validationErrors: [],
        },
      } as any);

    // Reload triggered after 409 returns GET response (which omits rows[] per backend contract)
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      status: 'success',
      data: {
        id: 'ho-valid-2026',
        status: 'Approved',
        approvedAt: '2026-10-03T10:00:00Z',
        validationErrors: [],
      },
    } as any);

    render(
      <MemoryRouter>
        <AdminHandover />
      </MemoryRouter>
    );

    const textarea = document.getElementById('handover-csv-textarea') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: HANDOVER_CSV_TEMPLATE } });

    const uploadBtn = document.getElementById('upload-handover-btn') as HTMLButtonElement;
    fireEvent.click(uploadBtn);

    await waitFor(() => {
      expect(
        screen.getByText('Validated • Ready for Presidential Approval')
      ).toBeInTheDocument();
    });

    const approveBtn = document.getElementById('approve-handover-btn') as HTMLButtonElement;
    const publishBtn = document.getElementById('publish-handover-btn') as HTMLButtonElement;

    expect(approveBtn).not.toBeDisabled();
    expect(publishBtn).toBeDisabled();

    // Approve handover
    fireEvent.click(approveBtn);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/president/handovers/ho-valid-2026/approve', {});
      expect(screen.getByText('Approved • Ready to Publish')).toBeInTheDocument();
    });

    expect(publishBtn).not.toBeDisabled();

    // Attempt Publish -> receives 409 Conflict
    fireEvent.click(publishBtn);

    await waitFor(() => {
      expect(
        screen.getByText('Handover Publication Failed (HTTP 409 Conflict)')
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText('Cannot publish handover: Jane Smith is no longer an active member.')
    ).toBeInTheDocument();
    // Must NOT claim publication succeeded
    expect(screen.queryByText(/Published! The backend has executed/i)).not.toBeInTheDocument();
    // Must have reloaded the handover record via GET
    expect(getSpy).toHaveBeenCalledWith('/president/handovers/ho-valid-2026');
    // And gracefully handles the absence of rows[] on reload without inventing rows
    expect(screen.getByTestId('handover-no-rows-notice')).toBeInTheDocument();

    // Retry Publish -> succeeds
    fireEvent.click(publishBtn);

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/president/handovers/ho-valid-2026/publish', {});
      expect(screen.getByText('Published & Active')).toBeInTheDocument();
    });
  });
});
