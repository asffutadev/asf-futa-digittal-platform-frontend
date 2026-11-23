/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import SettingsPage from '../SettingsPage';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('SettingsPage asynchronous logout synchronization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('awaits backend logout completion before closing modal and navigating to /', async () => {
    let resolveLogout!: () => void;
    const handleLogout = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve;
        })
    );

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <SettingsPage onLogout={handleLogout} />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('settings-logout-btn')!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const confirmBtn = document.getElementById('confirm-logout-btn') as HTMLButtonElement;
    const cancelBtn = document.getElementById('cancel-logout-btn') as HTMLButtonElement;

    fireEvent.click(confirmBtn);
    expect(handleLogout).toHaveBeenCalledTimes(1);

    // Loading state active: duplicate clicks blocked and navigation has not fired
    expect(confirmBtn).toBeDisabled();
    expect(cancelBtn).toBeDisabled();
    expect(confirmBtn).toHaveTextContent('Signing Out...');
    expect(mockNavigate).not.toHaveBeenCalled();

    fireEvent.click(confirmBtn);
    expect(handleLogout).toHaveBeenCalledTimes(1);

    resolveLogout();

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('keeps modal open, displays error feedback, does not navigate, and allows safe retry on failure', async () => {
    const handleLogout = vi
      .fn()
      .mockRejectedValueOnce(new Error('Logout request timed out on the server.'))
      .mockResolvedValueOnce(undefined);

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <SettingsPage onLogout={handleLogout} />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('settings-logout-btn')!);
    fireEvent.click(document.getElementById('confirm-logout-btn')!);

    await waitFor(() => {
      const alert = document.getElementById('settings-logout-error');
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveTextContent('Logout request timed out on the server.');
    });

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const retryBtn = document.getElementById('confirm-logout-btn') as HTMLButtonElement;
    expect(retryBtn).not.toBeDisabled();
    expect(retryBtn).toHaveTextContent('Retry Log Out');

    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(handleLogout).toHaveBeenCalledTimes(2);
      expect(mockNavigate).toHaveBeenCalledWith('/');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('handles unmount during pending logout without errors or navigation', async () => {
    let resolveLogout!: () => void;
    const handleLogout = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveLogout = resolve;
        })
    );

    const { unmount } = render(
      <MemoryRouter initialEntries={['/settings']}>
        <SettingsPage onLogout={handleLogout} />
      </MemoryRouter>
    );

    fireEvent.click(document.getElementById('settings-logout-btn')!);
    fireEvent.click(document.getElementById('confirm-logout-btn')!);

    unmount();
    resolveLogout();
    await Promise.resolve();

    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
