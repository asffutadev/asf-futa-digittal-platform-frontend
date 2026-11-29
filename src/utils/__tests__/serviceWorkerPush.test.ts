/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const SW_PATH = path.resolve(process.cwd(), 'public/sw.js');

interface MockClient {
  url: string;
  focus: ReturnType<typeof vi.fn>;
  navigate: ReturnType<typeof vi.fn>;
}

function loadServiceWorkerHarness(options?: {
  origin?: string;
  clientsList?: MockClient[];
}) {
  const origin = options?.origin ?? 'https://asffuta.org';
  const listeners = new Map<string, (event: any) => void>();

  const cacheStore = new Map<string, any>();
  const mockCache = {
    addAll: vi.fn().mockResolvedValue(undefined),
    put: vi.fn(async (req: any, res: any) => {
      cacheStore.set(typeof req === 'string' ? req : req.url, res);
    }),
  };

  const cachesMock = {
    open: vi.fn().mockResolvedValue(mockCache),
    keys: vi.fn().mockResolvedValue(['asf-futa-shell-v0', 'asf-futa-shell-v1']),
    delete: vi.fn().mockResolvedValue(true),
    match: vi.fn(async (req: any) => cacheStore.get(typeof req === 'string' ? req : req.url)),
  };

  const clientsList = options?.clientsList ?? [];
  const clientsMock = {
    claim: vi.fn().mockResolvedValue(undefined),
    matchAll: vi.fn().mockResolvedValue(clientsList),
    openWindow: vi.fn().mockResolvedValue(undefined),
  };

  const registrationMock = {
    showNotification: vi.fn().mockResolvedValue(undefined),
  };

  const selfMock: any = {
    location: { origin },
    registration: registrationMock,
    clients: clientsMock,
    skipWaiting: vi.fn().mockResolvedValue(undefined),
    addEventListener: vi.fn((type: string, handler: (event: any) => void) => {
      listeners.set(type, handler);
    }),
  };

  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    clone: () => ({ ok: true, body: 'cloned' }),
  });

  const code = fs.readFileSync(SW_PATH, 'utf8');
  const context = vm.createContext({
    self: selfMock,
    caches: cachesMock,
    URL,
    Promise,
    fetch: fetchMock,
  });

  vm.runInContext(code, context);

  async function dispatchEvent(type: string, eventProps: Record<string, any> = {}) {
    const handler = listeners.get(type);
    if (!handler) {
      throw new Error(`No listener registered for ${type}`);
    }
    const waitPromises: Promise<any>[] = [];
    let respondWithPromise: Promise<any> | undefined;
    const event = {
      ...eventProps,
      waitUntil: (p: Promise<any>) => {
        waitPromises.push(Promise.resolve(p));
      },
      respondWith: (p: Promise<any>) => {
        respondWithPromise = Promise.resolve(p);
      },
    };
    handler(event);
    await Promise.all(waitPromises);
    return { respondWithPromise };
  }

  return {
    selfMock,
    cachesMock,
    mockCache,
    clientsMock,
    registrationMock,
    fetchMock,
    dispatchEvent,
  };
}

describe('public/sw.js Service Worker (Push, NotificationClick, Lifecycle)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('push event handling', () => {
    it('shows notification with parsed JSON title, body, icon, badge, tag, and safe route', async () => {
      const { registrationMock, dispatchEvent } = loadServiceWorkerHarness();

      await dispatchEvent('push', {
        data: {
          json: () => ({
            title: 'Sunday Worship Service',
            body: 'Service starts at 8:00 AM at the Sanctuary.',
            icon: '/icons/icon-192.png',
            badge: '/icons/favicon-32x32.png',
            tag: 'sunday-service-1',
            url: '/events/evt-101',
          }),
        },
      });

      expect(registrationMock.showNotification).toHaveBeenCalledWith('Sunday Worship Service', {
        body: 'Service starts at 8:00 AM at the Sanctuary.',
        icon: '/icons/icon-192.png',
        badge: '/icons/favicon-32x32.png',
        tag: 'sunday-service-1',
        data: { url: '/events/evt-101' },
      });
    });

    it('falls back safely when push JSON is malformed', async () => {
      const { registrationMock, dispatchEvent } = loadServiceWorkerHarness();

      await dispatchEvent('push', {
        data: {
          json: () => {
            throw new SyntaxError('Unexpected token');
          },
          text: () => '{malformed json',
        },
      });

      expect(registrationMock.showNotification).toHaveBeenCalledWith('ASF FUTA Fellowship', {
        body: 'You have a new fellowship update.',
        icon: '/icons/icon-192.png',
        badge: '/icons/favicon-32x32.png',
        tag: 'asf-notification',
        data: { url: '/notifications' },
      });
    });

    it('handles plain-text push payloads safely with fallback title', async () => {
      const { registrationMock, dispatchEvent } = loadServiceWorkerHarness();

      await dispatchEvent('push', {
        data: {
          json: () => {
            throw new Error('Not JSON');
          },
          text: () => 'Prayer meeting starts in 30 minutes.',
        },
      });

      expect(registrationMock.showNotification).toHaveBeenCalledWith('ASF FUTA Fellowship', {
        body: 'Prayer meeting starts in 30 minutes.',
        icon: '/icons/icon-192.png',
        badge: '/icons/favicon-32x32.png',
        tag: 'asf-notification',
        data: { url: '/notifications' },
      });
    });

    it('handles missing push data with default title and body', async () => {
      const { registrationMock, dispatchEvent } = loadServiceWorkerHarness();

      await dispatchEvent('push', {});

      expect(registrationMock.showNotification).toHaveBeenCalledWith('ASF FUTA Fellowship', {
        body: 'You have a new fellowship update.',
        icon: '/icons/icon-192.png',
        badge: '/icons/favicon-32x32.png',
        tag: 'asf-notification',
        data: { url: '/notifications' },
      });
    });

    it('sanitizes unsafe external or javascript: icon/badge/url values in push payload', async () => {
      const { registrationMock, dispatchEvent } = loadServiceWorkerHarness();

      await dispatchEvent('push', {
        data: {
          json: () => ({
            title: 'Notice',
            body: 'Body text',
            icon: 'https://evil.example/icon.png',
            badge: 'javascript:alert(1)',
            url: 'https://evil.example/phish',
          }),
        },
      });

      expect(registrationMock.showNotification).toHaveBeenCalledWith('Notice', {
        body: 'Body text',
        icon: '/icons/icon-192.png',
        badge: '/icons/favicon-32x32.png',
        tag: 'asf-notification',
        data: { url: '/notifications' },
      });
    });
  });

  describe('notificationclick event handling & destination validation', () => {
    it.each([
      ['/notifications', 'https://asffuta.org/notifications'],
      ['/events', 'https://asffuta.org/events'],
      ['/events/schedule', 'https://asffuta.org/events/schedule'],
      ['/events/evt-2026-01', 'https://asffuta.org/events/evt-2026-01'],
      ['/announcements', 'https://asffuta.org/announcements'],
      ['/announcements/ann_42', 'https://asffuta.org/announcements/ann_42'],
    ])('allows approved destination route %s', async (route, expectedHref) => {
      const { clientsMock, dispatchEvent } = loadServiceWorkerHarness();
      const closeFn = vi.fn();

      await dispatchEvent('notificationclick', {
        notification: {
          close: closeFn,
          data: { url: route },
        },
      });

      expect(closeFn).toHaveBeenCalledTimes(1);
      expect(clientsMock.openWindow).toHaveBeenCalledWith(expectedHref);
    });

    it.each([
      'https://evil.example/events/1',
      'http://evil.example/notifications',
      '//evil.example/events',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      '/events/../admin/dashboard',
      '/events/%2e%2e/admin',
      '/admin/dashboard',
      '/settings',
      '/events/nested/path',
      '',
    ])('rejects unapproved or dangerous URL %s and falls back to /notifications', async (unsafeUrl) => {
      const { clientsMock, dispatchEvent } = loadServiceWorkerHarness();
      const closeFn = vi.fn();

      await dispatchEvent('notificationclick', {
        notification: {
          close: closeFn,
          data: { url: unsafeUrl },
        },
      });

      expect(closeFn).toHaveBeenCalledTimes(1);
      expect(clientsMock.openWindow).toHaveBeenCalledWith('https://asffuta.org/notifications');
    });

    it('focuses and navigates an existing same-origin window client instead of opening a duplicate tab', async () => {
      const existingClient: MockClient = {
        url: 'https://asffuta.org/home',
        navigate: vi.fn().mockResolvedValue(undefined),
        focus: vi.fn().mockResolvedValue(undefined),
      };
      const { clientsMock, dispatchEvent } = loadServiceWorkerHarness({
        clientsList: [existingClient],
      });

      await dispatchEvent('notificationclick', {
        notification: {
          close: vi.fn(),
          data: { url: '/announcements/ann-99' },
        },
      });

      expect(existingClient.navigate).toHaveBeenCalledWith('https://asffuta.org/announcements/ann-99');
      expect(existingClient.focus).toHaveBeenCalledTimes(1);
      expect(clientsMock.openWindow).not.toHaveBeenCalled();
    });
  });

  describe('preserved install, activate, and fetch caching behavior', () => {
    it('precaches manifest and icons on install and calls skipWaiting', async () => {
      const { selfMock, mockCache, dispatchEvent } = loadServiceWorkerHarness();
      await dispatchEvent('install');

      expect(mockCache.addAll).toHaveBeenCalledWith([
        '/manifest.json',
        '/icons/icon-192.png',
        '/icons/icon-512.png',
        '/icons/favicon-32x32.png',
      ]);
      expect(selfMock.skipWaiting).toHaveBeenCalledTimes(1);
    });

    it('cleans up stale asf-futa caches and claims clients on activate', async () => {
      const { cachesMock, clientsMock, dispatchEvent } = loadServiceWorkerHarness();
      await dispatchEvent('activate');

      expect(cachesMock.delete).toHaveBeenCalledWith('asf-futa-shell-v0');
      expect(cachesMock.delete).not.toHaveBeenCalledWith('asf-futa-shell-v1');
      expect(clientsMock.claim).toHaveBeenCalledTimes(1);
    });

    it('never intercepts /api/* requests during fetch', async () => {
      const { dispatchEvent } = loadServiceWorkerHarness();
      const { respondWithPromise } = await dispatchEvent('fetch', {
        request: {
          method: 'GET',
          url: 'https://asffuta.org/api/push-subscriptions',
        },
      });

      expect(respondWithPromise).toBeUndefined();
    });

    it('caches same-origin /icons/* GET requests cleanly', async () => {
      const { fetchMock, mockCache, dispatchEvent } = loadServiceWorkerHarness();
      const { respondWithPromise } = await dispatchEvent('fetch', {
        request: {
          method: 'GET',
          url: 'https://asffuta.org/icons/icon-192.png',
        },
      });

      expect(respondWithPromise).toBeDefined();
      await respondWithPromise;
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(mockCache.put).toHaveBeenCalledTimes(1);
    });
  });
});
