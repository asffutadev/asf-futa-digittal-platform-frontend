/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import PushOptInToast, {
  PUSH_OPT_IN_DELAY_MS,
  PUSH_PROMPT_ANCHOR_PREFIX,
  getAccountAnchorTimestampMs,
  getRemainingOptInDelayMs,
} from '../PushOptInToast';
import { UserProfile } from '../../../types';
import { pushNotificationsService } from '../../../services/push/pushNotifications.service';

function makeUser(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 'usr-toast-1',
    name: 'Temiloluwa Afolabi',
    email: 'temi@example.com',
    department: 'Computer Science',
    academicLevel: '400 Level',
    roles: ['Member'],
    role: 'Member',
    ...overrides,
  };
}

function NavHelper({ to }: { to: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(to)}>
      Go to {to}
    </button>
  );
}

describe('PushOptInToast (10-minute account creation reminder & next-open re-prompt)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('computes anchor and remaining delay accurately from createdAt or localStorage fallback', () => {
    const now = Date.UTC(2026, 10, 29, 10, 0, 0);
    const createdFourMinsAgo = new Date(now - 4 * 60 * 1000).toISOString();
    const userWithCreatedAt = makeUser({ createdAt: createdFourMinsAgo });

    const anchor = getAccountAnchorTimestampMs(userWithCreatedAt, now);
    expect(anchor).toBe(Date.parse(createdFourMinsAgo));
    expect(getRemainingOptInDelayMs(anchor, now)).toBe(6 * 60 * 1000);

    const userWithoutCreatedAt = makeUser({ id: 'usr-no-created-at', createdAt: undefined });
    const firstAnchor = getAccountAnchorTimestampMs(userWithoutCreatedAt, now);
    expect(firstAnchor).toBe(now);
    expect(localStorage.getItem(`${PUSH_PROMPT_ANCHOR_PREFIX}usr-no-created-at`)).toBe(String(now));
    expect(getRemainingOptInDelayMs(firstAnchor, now + PUSH_OPT_IN_DELAY_MS)).toBe(0);
  });

  it('waits 10 minutes after new account creation before popping up and never requests permission automatically', async () => {
    vi.useFakeTimers();
    const startNow = Date.UTC(2026, 10, 29, 12, 0, 0);
    vi.setSystemTime(startNow);

    const resolveSpy = vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValue({
      state: 'default',
      capabilities: { supported: true, isIOS: false, isStandalone: false, permission: 'default' },
      subscriptions: [],
      currentEndpoint: null,
    });
    const enableSpy = vi.spyOn(pushNotificationsService, 'enableBrowserNotifications');

    const newUser = makeUser({ createdAt: new Date(startNow).toISOString() });

    render(
      <MemoryRouter initialEntries={['/home']}>
        <PushOptInToast currentUser={newUser} isAuthLoading={false} />
      </MemoryRouter>
    );

    // Before 10 minutes: hidden and does not resolve/prompt early
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9 * 60 * 1000);
    });
    expect(document.getElementById('push-opt-in-toast')).not.toBeInTheDocument();
    expect(resolveSpy).not.toHaveBeenCalled();

    // At 10 minutes: evaluates and pops up toast
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1 * 60 * 1000);
    });

    expect(resolveSpy).toHaveBeenCalledWith(true);
    expect(document.getElementById('push-opt-in-toast')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enable notifications/i })).toBeInTheDocument();
    expect(enableSpy).not.toHaveBeenCalled();
  });

  it('pops up on app open when account is older than 10 minutes, hides on Cancel across routes, and pops up again on next app open', async () => {
    const oldCreatedAt = new Date(Date.now() - 25 * 60 * 1000).toISOString();
    const existingUser = makeUser({ createdAt: oldCreatedAt });

    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValue({
      state: 'default',
      capabilities: { supported: true, isIOS: false, isStandalone: false, permission: 'default' },
      subscriptions: [],
      currentEndpoint: null,
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/home']}>
        <NavHelper to="/events" />
        <PushOptInToast currentUser={existingUser} isAuthLoading={false} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(document.getElementById('push-opt-in-toast')).toBeInTheDocument();
    });

    // Click Cancel -> dismisses for this app visit
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(document.getElementById('push-opt-in-toast')).not.toBeInTheDocument();

    // Navigating within the same app visit must NOT bring it back
    fireEvent.click(screen.getByRole('button', { name: 'Go to /events' }));
    expect(document.getElementById('push-opt-in-toast')).not.toBeInTheDocument();

    // Close and re-open the app -> pops up again since notifications are still unactivated
    unmount();

    render(
      <MemoryRouter initialEntries={['/home']}>
        <PushOptInToast currentUser={existingUser} isAuthLoading={false} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(document.getElementById('push-opt-in-toast')).toBeInTheDocument();
    });
  });

  it('does not show if the user already has an active push subscription', async () => {
    const oldCreatedAt = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const user = makeUser({ createdAt: oldCreatedAt });

    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValue({
      state: 'default',
      capabilities: { supported: true, isIOS: false, isStandalone: false, permission: 'default' },
      subscriptions: [
        {
          id: 'sub-1',
          endpoint: 'https://push.example.com/ep-1',
          status: 'active',
          deviceLabel: 'Chrome on Android',
          lastSuccessfulDeliveryAt: null,
          createdAt: oldCreatedAt,
          updatedAt: oldCreatedAt,
        },
      ],
      currentEndpoint: null,
    });

    render(
      <MemoryRouter initialEntries={['/home']}>
        <PushOptInToast currentUser={user} isAuthLoading={false} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(pushNotificationsService.resolveCurrentState).toHaveBeenCalledTimes(1);
    });
    expect(document.getElementById('push-opt-in-toast')).not.toBeInTheDocument();
  });

  it('is suppressed on /notifications and public/auth routes', async () => {
    const oldCreatedAt = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const user = makeUser({ createdAt: oldCreatedAt });
    const resolveSpy = vi.spyOn(pushNotificationsService, 'resolveCurrentState');

    render(
      <MemoryRouter initialEntries={['/notifications']}>
        <PushOptInToast currentUser={user} isAuthLoading={false} />
      </MemoryRouter>
    );

    expect(resolveSpy).not.toHaveBeenCalled();
    expect(document.getElementById('push-opt-in-toast')).not.toBeInTheDocument();
  });

  it('triggers enableBrowserNotifications on click and shows confirmation state', async () => {
    const oldCreatedAt = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const user = makeUser({ createdAt: oldCreatedAt });

    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValue({
      state: 'default',
      capabilities: { supported: true, isIOS: false, isStandalone: false, permission: 'default' },
      subscriptions: [],
      currentEndpoint: null,
    });
    const enableSpy = vi
      .spyOn(pushNotificationsService, 'enableBrowserNotifications')
      .mockResolvedValue({
        status: 'active',
        currentEndpoint: 'https://push.example.com/ep-1',
      });

    render(
      <MemoryRouter initialEntries={['/home']}>
        <PushOptInToast currentUser={user} isAuthLoading={false} />
      </MemoryRouter>
    );

    const enableBtn = await screen.findByRole('button', { name: /Enable notifications/i });
    fireEvent.click(enableBtn);

    await waitFor(() => {
      expect(enableSpy).toHaveBeenCalledWith(true);
      expect(screen.getByText(/Browser notifications are now active/i)).toBeInTheDocument();
    });
  });
});
