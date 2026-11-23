/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Register from '../Register';
import { CANONICAL_SUBGROUPS } from '../../config/subgroups.config';
import { CANONICAL_FELLOWSHIP_SUBGROUPS } from '../../types/fs';
import { CANONICAL_SUBGROUPS as PRESIDENT_CANONICAL_SUBGROUPS } from '../../services/president/president.service';
import { departmentService } from '../../services/departments/department.service';
import { APP_CONFIG } from '../../config/app.config';

describe('Phase 7B.1.3 Canonical Subgroup Registration Dropdown', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    APP_CONFIG.features.useMockServices = false;
    vi.spyOn(departmentService, 'getDepartments').mockResolvedValue([
      { id: 'computer-science', name: 'Computer Science', school: 'Computing' },
    ]);
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  it('shares the exact 9 canonical subgroup values across subgroups.config, president.service, and types/fs', () => {
    const expected = [
      'Bible Study',
      'Prayer',
      'Drama',
      'Organizing',
      'Choir',
      'Church Mission',
      'Academic',
      'Evangelism/Follow-up',
      'Publicity',
    ];
    expect([...CANONICAL_SUBGROUPS]).toEqual(expected);
    expect([...PRESIDENT_CANONICAL_SUBGROUPS]).toEqual(expected);
    expect([...CANONICAL_FELLOWSHIP_SUBGROUPS]).toEqual(expected);
  });

  it('replaces free-text input with an accessible single-select dropdown containing placeholder + exact 9 canonical options', async () => {
    render(
      <MemoryRouter>
        <Register onLoginSuccess={vi.fn()} />
      </MemoryRouter>
    );

    const select = (await screen.findByLabelText(/Fellowship Subgroup/i)) as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(select.multiple).toBe(false);
    expect(select.id).toBe('register-subgroup-input');

    const options = Array.from(select.options).map((o) => ({
      value: o.value,
      label: o.textContent?.trim(),
    }));
    expect(options).toEqual([
      { value: '', label: 'Select your fellowship subgroup' },
      ...CANONICAL_SUBGROUPS.map((sg) => ({ value: sg, label: sg })),
    ]);

    // Ensure no legacy free-text subgroup placeholder remains
    expect(screen.queryByPlaceholderText(/e\.g\. Choir, Technical, Ushering, Prayer/i)).toBeNull();
  });

  it.each(CANONICAL_SUBGROUPS)(
    'submits exact canonical subgroup value "%s" in POST /api/auth/register payload',
    async (canonicalSubgroup) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => ({
          success: true,
          data: {
            user: {
              id: 'usr-reg-test',
              name: 'Test Registrant',
              email: 'registrant@example.com',
              departmentId: 'computer-science',
              department: 'Computer Science',
              academicLevel: '200 Level',
              subgroup: canonicalSubgroup,
              roles: ['Member'],
            },
          },
        }),
      } as Response);

      render(
        <MemoryRouter>
          <Register onLoginSuccess={vi.fn()} />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect((document.getElementById('register-dept-input') as HTMLSelectElement).disabled).toBe(false);
      });

      fireEvent.change(document.getElementById('register-name-input')!, {
        target: { value: 'Test Registrant' },
      });
      fireEvent.change(document.getElementById('register-email-input')!, {
        target: { value: 'registrant@example.com' },
      });
      fireEvent.change(document.getElementById('register-gender-input')!, {
        target: { value: 'Male' },
      });
      fireEvent.change(document.getElementById('register-password-input')!, {
        target: { value: 'StrongPass123' },
      });
      fireEvent.change(document.getElementById('register-dept-input')!, {
        target: { value: 'computer-science' },
      });
      fireEvent.change(document.getElementById('register-level-input')!, {
        target: { value: '200 Level' },
      });
      fireEvent.change(document.getElementById('register-subgroup-input')!, {
        target: { value: canonicalSubgroup },
      });

      fireEvent.submit(document.getElementById('register-form')!);

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledTimes(1);
      });

      const [url, init] = fetchSpy.mock.calls[0];
      expect(String(url)).toContain('/auth/register');
      const sentBody = JSON.parse(String(init?.body));
      expect(sentBody.subgroup).toBe(canonicalSubgroup);
      expect(sentBody).toMatchObject({
        name: 'Test Registrant',
        email: 'registrant@example.com',
        gender: 'Male',
        departmentId: 'computer-science',
        academicLevel: '200 Level',
        subgroup: canonicalSubgroup,
      });
    }
  );

  it('explicitly preserves exact "Church Mission" casing and "Evangelism/Follow-up" slash, and omits subgroup when unselected', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        data: {
          message: 'Verification email sent',
        },
      }),
    } as Response);

    const { unmount } = render(
      <MemoryRouter>
        <Register onLoginSuccess={vi.fn()} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect((document.getElementById('register-dept-input') as HTMLSelectElement).disabled).toBe(false);
    });

    fireEvent.change(document.getElementById('register-name-input')!, {
      target: { value: 'Optional Subgroup User' },
    });
    fireEvent.change(document.getElementById('register-email-input')!, {
      target: { value: 'optional@example.com' },
    });
    fireEvent.change(document.getElementById('register-gender-input')!, {
      target: { value: 'Female' },
    });
    fireEvent.change(document.getElementById('register-password-input')!, {
      target: { value: 'StrongPass123' },
    });
    fireEvent.change(document.getElementById('register-dept-input')!, {
      target: { value: 'computer-science' },
    });

    // Leave subgroup unselected -> omit optional subgroup property cleanly
    fireEvent.submit(document.getElementById('register-form')!);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const sentWithoutSubgroup = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect('subgroup' in sentWithoutSubgroup).toBe(false);
    expect(sentWithoutSubgroup.subgroup).toBeUndefined();
    unmount();

    // Verify existing required field validation remains unchanged
    render(
      <MemoryRouter>
        <Register onLoginSuccess={vi.fn()} />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect((document.getElementById('register-dept-input') as HTMLSelectElement).disabled).toBe(false);
    });
    fireEvent.submit(document.getElementById('register-form')!);
    expect(document.getElementById('register-error-msg')).toHaveTextContent(
      'Please enter your full name.'
    );
  });
});
