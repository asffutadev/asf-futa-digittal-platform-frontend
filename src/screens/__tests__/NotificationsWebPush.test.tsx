/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Notifications from '../Notifications';
import { Notification, UserProfile } from '../../types';
import { pushNotificationsService } from '../../services/push/pushNotifications.service';

const mockUser: UserProfile = {
  id: 'usr-123',
  name: 'Temiloluwa Afolabi',
  email: 'temi@example.com',
  department: 'Computer Science',
  academicLevel: '400 Level',
  level: '400 Level',
  roles: ['Member'],
  role: 'Member',
};

const sampleNotifications: Notification[] = [
  {
    id: 'notif-1',
    title: 'Midweek Bible Study',
    body: 'Join us tonight at 5:00 PM at the Sanctuary.',
    timestamp: '1 hour ago',
    read: false,
    category: 'Bible Study',
    priority: 'Normal',
  },
];

describe('Notifications Screen - Web Push & Device Management UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not request Notification.permission on mount and renders explicit Enable button in default state', async () => {
    const resolveSpy = vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValueOnce({
      state: 'default',
      capabilities: {
        supported: true,
        isIOS: false,
        isStandalone: false,
        permission: 'default',
      },
      subscriptions: [],
      currentEndpoint: null,
    });
    const enableSpy = vi.spyOn(pushNotificationsService, 'enableBrowserNotifications');

    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={vi.fn()}
        currentUser={mockUser}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Enable browser notifications/i })).toBeInTheDocument();
    });

    expect(resolveSpy).toHaveBeenCalledWith(true);
    expect(enableSpy).not.toHaveBeenCalled();
  });

  it('requests permission and registers only when user clicks Enable browser notifications', async () => {
    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValueOnce({
      state: 'default',
      capabilities: {
        supported: true,
        isIOS: false,
        isStandalone: false,
        permission: 'default',
      },
      subscriptions: [],
      currentEndpoint: null,
    });

    const enableSpy = vi
      .spyOn(pushNotificationsService, 'enableBrowserNotifications')
      .mockResolvedValueOnce({
        status: 'active',
        currentEndpoint: 'https://push.example.com/ep-1',
        registration: {
          id: 'sub-1',
          status: 'active',
          endpoint: 'https://push.example.com/ep-1',
        },
        subscriptions: [
          {
            id: 'sub-1',
            endpoint: 'https://push.example.com/ep-1',
            status: 'active',
            deviceLabel: 'Chrome on Windows',
            lastSuccessfulDeliveryAt: '2026-11-28T08:00:00Z',
            createdAt: '2026-11-20T08:00:00Z',
            updatedAt: '2026-11-28T08:00:00Z',
          },
        ],
      });

    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={vi.fn()}
        currentUser={mockUser}
      />
    );

    const enableBtn = await screen.findByRole('button', { name: /Enable browser notifications/i });
    fireEvent.click(enableBtn);

    await waitFor(() => {
      expect(enableSpy).toHaveBeenCalledTimes(1);
      expect(document.getElementById('push-status-active')).toBeInTheDocument();
      expect(screen.getByText('Chrome on Windows')).toBeInTheDocument();
      expect(screen.getByText('(This browser)')).toBeInTheDocument();
    });

    // Security check: raw endpoint URL must NEVER be rendered in the DOM
    expect(document.body.textContent).not.toContain('https://push.example.com/ep-1');
  });

  it('renders clear guidance for unsupported browsers while keeping in-app notifications usable', async () => {
    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValueOnce({
      state: 'unsupported',
      capabilities: {
        supported: false,
        reason: 'unsupported',
        isIOS: false,
        isStandalone: false,
        permission: 'unsupported',
      },
      subscriptions: [],
      currentEndpoint: null,
    });

    const onToggleRead = vi.fn();
    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={onToggleRead}
        currentUser={mockUser}
      />
    );

    await waitFor(() => {
      expect(document.getElementById('push-status-unsupported')).toBeInTheDocument();
    });

    expect(screen.queryByRole('button', { name: /Enable browser notifications/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Midweek Bible Study'));
    expect(onToggleRead).toHaveBeenCalledWith('notif-1');
  });

  it('renders iOS Add to Home Screen instructions when iOS Safari is not standalone', async () => {
    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValueOnce({
      state: 'ios_install_required',
      capabilities: {
        supported: false,
        reason: 'ios_install_required',
        isIOS: true,
        isStandalone: false,
        permission: 'unsupported',
      },
      subscriptions: [],
      currentEndpoint: null,
    });

    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={vi.fn()}
        currentUser={mockUser}
      />
    );

    await waitFor(() => {
      expect(document.getElementById('push-status-ios-install')).toBeInTheDocument();
      expect(screen.getByText(/Add to Home Screen required on iPhone & iPad/i)).toBeInTheDocument();
    });
  });

  it('renders denied, dismissed, service_worker_unavailable, push_manager_unavailable, and permission_granted_unregistered states distinctly', async () => {
    const states = [
      { state: 'denied' as const, id: 'push-status-denied', showEnable: false },
      { state: 'dismissed' as const, id: 'push-status-dismissed', showEnable: true },
      { state: 'service_worker_unavailable' as const, id: 'push-status-sw-unavailable', showEnable: false },
      { state: 'push_manager_unavailable' as const, id: 'push-status-pushmanager-unavailable', showEnable: false },
      { state: 'permission_granted_unregistered' as const, id: 'push-status-granted-unregistered', showEnable: true },
    ];

    for (const item of states) {
      vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValueOnce({
        state: item.state,
        capabilities: {
          supported: item.state !== 'service_worker_unavailable' && item.state !== 'push_manager_unavailable',
          isIOS: false,
          isStandalone: false,
          permission: item.state === 'denied' ? 'denied' : item.state === 'permission_granted_unregistered' ? 'granted' : 'default',
        },
        subscriptions: [],
        currentEndpoint: null,
      });

      const { unmount } = render(
        <Notifications
          notifications={sampleNotifications}
          onMarkAllAsRead={vi.fn()}
          onClearAll={vi.fn()}
          onToggleRead={vi.fn()}
          currentUser={mockUser}
        />
      );

      await waitFor(() => {
        expect(document.getElementById(item.id)).toBeInTheDocument();
      });

      if (item.showEnable) {
        expect(screen.getByRole('button', { name: /Enable browser notifications/i })).toBeInTheDocument();
      } else {
        expect(screen.queryByRole('button', { name: /Enable browser notifications/i })).not.toBeInTheDocument();
      }

      unmount();
    }
  });

  it('renders 409 SUBSCRIPTION_OWNED_BY_ANOTHER_USER conflict state and local reset action safely', async () => {
    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValue({
      state: 'default',
      capabilities: {
        supported: true,
        isIOS: false,
        isStandalone: false,
        permission: 'default',
      },
      subscriptions: [],
      currentEndpoint: null,
    });

    vi.spyOn(pushNotificationsService, 'enableBrowserNotifications').mockResolvedValueOnce({
      status: 'ownership_conflict',
      errorCode: 'SUBSCRIPTION_OWNED_BY_ANOTHER_USER',
      errorMessage: 'This browser subscription belongs to another member account.',
    });

    const unsubLocalSpy = vi
      .spyOn(pushNotificationsService, 'unsubscribeLocalBrowserSubscription')
      .mockResolvedValueOnce(true);

    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={vi.fn()}
        currentUser={mockUser}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: /Enable browser notifications/i }));

    await waitFor(() => {
      expect(document.getElementById('push-status-conflict')).toBeInTheDocument();
      expect(document.getElementById('push-status-active')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Reset local browser subscription/i }));
    await waitFor(() => {
      expect(unsubLocalSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('lists registered browsers including null deviceLabel and null timestamp, disables single browser, and handles failure without losing prior list', async () => {
    const subs = [
      {
        id: 'sub-current',
        endpoint: 'https://push.example.com/current',
        status: 'active',
        deviceLabel: 'Chrome on Windows',
        lastSuccessfulDeliveryAt: '2026-11-28T09:00:00Z',
        createdAt: '2026-11-01T09:00:00Z',
        updatedAt: '2026-11-28T09:00:00Z',
      },
      {
        id: 'sub-other',
        endpoint: 'https://push.example.com/other',
        status: 'active',
        deviceLabel: null,
        lastSuccessfulDeliveryAt: null,
        createdAt: '2026-11-10T09:00:00Z',
        updatedAt: '2026-11-10T09:00:00Z',
      },
      {
        id: 'sub-disabled',
        endpoint: 'https://push.example.com/old',
        status: 'disabled',
        deviceLabel: 'Safari on iPhone',
        lastSuccessfulDeliveryAt: null,
        createdAt: '2026-10-01T09:00:00Z',
        updatedAt: '2026-10-15T09:00:00Z',
      },
    ];

    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValueOnce({
      state: 'active',
      capabilities: {
        supported: true,
        isIOS: false,
        isStandalone: false,
        permission: 'granted',
      },
      subscriptions: subs,
      currentEndpoint: 'https://push.example.com/current',
    });

    const disableSingleSpy = vi
      .spyOn(pushNotificationsService, 'disableSingleBrowser')
      .mockResolvedValueOnce({
        backendDisabled: false,
        localUnsubscribed: false,
        errorMessage: 'Network error while disabling browser.',
      })
      .mockResolvedValueOnce({
        backendDisabled: true,
        localUnsubscribed: false,
        endpointDisabled: 'https://push.example.com/other',
      });

    vi.spyOn(pushNotificationsService, 'getSubscriptions').mockResolvedValueOnce([
      subs[0],
      { ...subs[1], status: 'disabled' },
      subs[2],
    ]);

    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={vi.fn()}
        currentUser={mockUser}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Chrome on Windows')).toBeInTheDocument();
      expect(screen.getByText('Unnamed browser')).toBeInTheDocument();
      expect(screen.getByText('Safari on iPhone')).toBeInTheDocument();
      expect(screen.getByText('2 active')).toBeInTheDocument();
    });

    // Never expose raw endpoints in DOM
    expect(document.body.textContent).not.toContain('https://push.example.com/');

    // First attempt fails -> preserves prior list and displays error
    const disableUnnamedBtn = screen.getByRole('button', {
      name: /Disable notifications for Unnamed browser/i,
    });
    fireEvent.click(disableUnnamedBtn);

    await waitFor(() => {
      expect(document.getElementById('push-feedback-error')).toHaveTextContent(
        'Network error while disabling browser.'
      );
      expect(screen.getByText('2 active')).toBeInTheDocument();
    });

    // Second attempt succeeds -> updates list cleanly
    fireEvent.click(disableUnnamedBtn);
    await waitFor(() => {
      expect(disableSingleSpy).toHaveBeenLastCalledWith('https://push.example.com/other');
      expect(screen.getByText('1 active')).toBeInTheDocument();
    });
  });

  it('requires inline confirmation before disabling all browsers and explains local vs remote scope', async () => {
    const subs = [
      {
        id: 'sub-1',
        endpoint: 'https://push.example.com/current',
        status: 'active',
        deviceLabel: 'Chrome on Android',
        lastSuccessfulDeliveryAt: null,
        createdAt: '2026-11-20T09:00:00Z',
        updatedAt: '2026-11-20T09:00:00Z',
      },
    ];

    vi.spyOn(pushNotificationsService, 'resolveCurrentState').mockResolvedValueOnce({
      state: 'active',
      capabilities: {
        supported: true,
        isIOS: false,
        isStandalone: false,
        permission: 'granted',
      },
      subscriptions: subs,
      currentEndpoint: 'https://push.example.com/current',
    });

    const disableAllSpy = vi
      .spyOn(pushNotificationsService, 'disableAllBrowsers')
      .mockResolvedValueOnce({
        backendDisabled: true,
        localUnsubscribed: true,
      });

    vi.spyOn(pushNotificationsService, 'getSubscriptions').mockResolvedValueOnce([]);

    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={vi.fn()}
        currentUser={mockUser}
      />
    );

    const disableAllBtn = await screen.findByRole('button', { name: /Disable all browsers/i });
    fireEvent.click(disableAllBtn);

    const confirmPanel = document.getElementById('disable-all-confirm-panel');
    expect(confirmPanel).toBeInTheDocument();
    expect(confirmPanel).toHaveTextContent(/only this browser will be unsubscribed locally/i);
    expect(disableAllSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Confirm disable all/i }));

    await waitFor(() => {
      expect(disableAllSpy).toHaveBeenCalledTimes(1);
      expect(document.getElementById('registered-browsers-empty')).toBeInTheDocument();
      expect(document.getElementById('push-status-disabled')).toBeInTheDocument();
    });
  });

  it('handles unauthenticated state without fetching subscriptions', async () => {
    const resolveSpy = vi.spyOn(pushNotificationsService, 'resolveCurrentState');

    render(
      <Notifications
        notifications={sampleNotifications}
        onMarkAllAsRead={vi.fn()}
        onClearAll={vi.fn()}
        onToggleRead={vi.fn()}
        currentUser={null}
      />
    );

    await waitFor(() => {
      expect(document.getElementById('push-status-unauthenticated')).toBeInTheDocument();
    });

    expect(resolveSpy).not.toHaveBeenCalled();
  });
});
