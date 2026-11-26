/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Register from '../Register';
import SignIn from '../SignIn';
import { departmentService } from '../../services/departments/department.service';
import { authService } from '../../services/auth/auth.service';
import { UserProfile } from '../../types';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Registration Password Validation (8-char minimum on registration only)', () => {
  const mockOnLoginSuccess = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.spyOn(departmentService, 'getDepartments').mockResolvedValue([
      { id: 'dept-csc', name: 'Computer Science', school: 'SOC' },
    ]);
  });

  async function fillRequiredRegistrationFields(passwordValue: string) {
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Computer Science' })).toBeInTheDocument();
    });

    fireEvent.change(document.getElementById('register-name-input')!, {
      target: { value: 'Samuel Adebayo' },
    });
    fireEvent.change(document.getElementById('register-email-input')!, {
      target: { value: 'samuel@futa.edu.ng' },
    });
    fireEvent.change(document.getElementById('register-gender-input')!, {
      target: { value: 'Male' },
    });
    fireEvent.change(document.getElementById('register-password-input')!, {
      target: { value: passwordValue },
    });
    fireEvent.change(document.getElementById('register-dept-input')!, {
      target: { value: 'dept-csc' },
    });
  }

  it('1. rejects passwords shorter than 8 characters with clear validation error and blocks submission', async () => {
    const registerSpy = vi.spyOn(authService, 'register');

    render(
      <MemoryRouter>
        <Register onLoginSuccess={mockOnLoginSuccess} />
      </MemoryRouter>
    );

    await fillRequiredRegistrationFields('1234567');
    fireEvent.submit(document.getElementById('register-form')!);

    const errorAlert = await screen.findByRole('alert');
    expect(errorAlert).toHaveTextContent('Password must be at least 8 characters long.');
    expect(registerSpy).not.toHaveBeenCalled();
    expect(mockOnLoginSuccess).not.toHaveBeenCalled();
  });

  it('2. rejects empty password with clear validation error and blocks submission', async () => {
    const registerSpy = vi.spyOn(authService, 'register');

    render(
      <MemoryRouter>
        <Register onLoginSuccess={mockOnLoginSuccess} />
      </MemoryRouter>
    );

    await fillRequiredRegistrationFields('');
    fireEvent.submit(document.getElementById('register-form')!);

    const errorAlert = await screen.findByRole('alert');
    expect(errorAlert).toHaveTextContent('Please enter a password.');
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('3. accepts passwords of at least 8 characters and proceeds with registration', async () => {
    const mockUser: UserProfile = {
      id: 'usr-new-1',
      name: 'Samuel Adebayo',
      email: 'samuel@futa.edu.ng',
      department: 'Computer Science',
      academicLevel: '100 Level',
      roles: ['Member'],
      role: 'Member',
      accountStatus: 'Active',
      membershipStatus: 'Active Student',
    };
    const registerSpy = vi.spyOn(authService, 'register').mockResolvedValue({
      user: mockUser,
      token: 'tok-123',
    });

    render(
      <MemoryRouter>
        <Register onLoginSuccess={mockOnLoginSuccess} />
      </MemoryRouter>
    );

    await fillRequiredRegistrationFields('12345678');
    fireEvent.submit(document.getElementById('register-form')!);

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'samuel@futa.edu.ng',
          password: '12345678',
          departmentId: 'dept-csc',
        })
      );
    });
    expect(mockOnLoginSuccess).toHaveBeenCalledWith(mockUser);
    expect(mockNavigate).toHaveBeenCalledWith('/home', { replace: true });
  });

  it('4. keeps SignIn login untouched so legacy accounts with passwords under 8 characters can still sign in', async () => {
    const mockLegacyUser: UserProfile = {
      id: 'usr-legacy-1',
      name: 'Legacy Member',
      email: 'legacy@futa.edu.ng',
      department: 'Civil Engineering',
      academicLevel: '400 Level',
      roles: ['Member'],
      role: 'Member',
      accountStatus: 'Active',
      membershipStatus: 'Active Student',
    };
    const loginSpy = vi.spyOn(authService, 'login').mockResolvedValue({
      user: mockLegacyUser,
      token: 'tok-legacy',
    });

    render(
      <MemoryRouter>
        <SignIn onLoginSuccess={mockOnLoginSuccess} />
      </MemoryRouter>
    );

    fireEvent.change(document.getElementById('signin-email-input')!, {
      target: { value: 'legacy@futa.edu.ng' },
    });
    fireEvent.change(document.getElementById('signin-password-input')!, {
      target: { value: '123456' },
    });
    fireEvent.submit(document.getElementById('signin-form')!);

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'legacy@futa.edu.ng',
        password: '123456',
      });
    });
    expect(mockOnLoginSuccess).toHaveBeenCalledWith(mockLegacyUser);
  });
});
