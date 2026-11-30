/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  pushNotificationsService,
  urlBase64ToUint8Array,
  serializePushSubscription,
  validateEndpointForSingleDisable,
  inspectPushCapabilities,
  deriveDeviceLabel,
} from '../pushNotifications.service';

const VALID_VAPID_B64 =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

function createMockPushSubscription(endpoint = 'https://fcm.googleapis.com/fcm/send/sub-123'): PushSubscription {
  return {
    endpoint,
    expirationTime: null,
    options: {} as PushSubscriptionOptions,
    getKey: vi.fn((name: PushEncryptionKeyName) => {
      const bytes = name === 'p256dh' ? new Uint8Array([1, 2, 3]) : new Uint8Array([4, 5, 6]);
      return bytes.buffer;
    }),
    toJSON: vi.fn(() => ({
      endpoint,
      keys: {
        p256dh: 'BTestP256dhKeyValue123456',
        auth: 'TestAuthSecretValue123',
      },
    })),
    unsubscribe: vi.fn().mockResolvedValue(true),
  } as unknown as PushSubscription;
}

describe('pushNotifications.service', () => {
  const originalNotification = window.Notification;
  const originalPushManager = (window as any).PushManager;
  const originalServiceWorker = navigator.serviceWorker;
  const originalUserAgent = navigator.userAgent;
  const originalPlatform = navigator.platform;
  const originalMaxTouchPoints = navigator.maxTouchPoints;
  const originalMatchMedia = window.matchMedia;

  let mockRegistration: {
    pushManager: {
      getSubscription: ReturnType<typeof vi.fn>;
      subscribe: ReturnType<typeof vi.fn>;
    };
  };

  function setupBrowserPushEnv(options?: {
    permission?: NotificationPermission;
    requestPermissionResult?: NotificationPermission;
    existingSub?: PushSubscription | null;
    subscribedSub?: PushSubscription;
    hasSW?: boolean;
    hasPushManager?: boolean;
    hasNotification?: boolean;
  }) {
    const permission = options?.permission ?? 'default';
    const requestPermission = vi
      .fn()
      .mockResolvedValue(options?.requestPermissionResult ?? 'granted');

    if (options?.hasNotification === false) {
      delete (window as any).Notification;
    } else {
      Object.defineProperty(window, 'Notification', {
        configurable: true,
        writable: true,
        value: {
          permission,
          requestPermission,
        },
      });
    }

    if (options?.hasPushManager === false) {
      delete (window as any).PushManager;
    } else {
      Object.defineProperty(window, 'PushManager', {
        configurable: true,
        writable: true,
        value: function PushManager() {},
      });
    }

    mockRegistration = {
      pushManager: {
        getSubscription: vi.fn().mockResolvedValue(options?.existingSub ?? null),
        subscribe: vi.fn().mockResolvedValue(options?.subscribedSub ?? createMockPushSubscription()),
      },
    };

    if (options?.hasSW === false) {
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        writable: true,
        value: undefined,
      });
    } else {
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        writable: true,
        value: {
          getRegistration: vi.fn().mockResolvedValue(mockRegistration),
          register: vi.fn().mockResolvedValue(mockRegistration),
          ready: Promise.resolve(mockRegistration),
        },
      });
    }

    return { requestPermission };
  }

  beforeEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
    setupBrowserPushEnv();
  });

  afterEach(() => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      writable: true,
      value: originalNotification,
    });
    Object.defineProperty(window, 'PushManager', {
      configurable: true,
      writable: true,
      value: originalPushManager,
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      writable: true,
      value: originalServiceWorker,
    });
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: originalUserAgent,
    });
    Object.defineProperty(navigator, 'platform', {
      configurable: true,
      value: originalPlatform,
    });
    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      value: originalMaxTouchPoints,
    });
    window.matchMedia = originalMatchMedia;
  });

  describe('VAPID decoding, serialization, and endpoint validation', () => {
    it('decodes a base64url VAPID public key into a Uint8Array', () => {
      const arr = urlBase64ToUint8Array(VALID_VAPID_B64);
      expect(arr).toBeInstanceOf(Uint8Array);
      expect(arr.length).toBeGreaterThan(0);
    });

    it('rejects empty or invalid VAPID public keys', () => {
      expect(() => urlBase64ToUint8Array('')).toThrow();
      expect(() => urlBase64ToUint8Array('invalid key with spaces!')).toThrow();
    });

    it('serializes PushSubscription with endpoint, keys.p256dh, keys.auth, deviceLabel and NO userId', () => {
      const sub = createMockPushSubscription('https://push.example.com/abc');
      const payload = serializePushSubscription(sub, 'Chrome on Linux');
      expect(payload).toEqual({
        endpoint: 'https://push.example.com/abc',
        keys: {
          p256dh: 'BTestP256dhKeyValue123456',
          auth: 'TestAuthSecretValue123',
        },
        deviceLabel: 'Chrome on Linux',
      });
      expect((payload as any).userId).toBeUndefined();
    });

    it('falls back to getKey() when toJSON().keys is absent', () => {
      const sub = {
        endpoint: 'https://push.example.com/fallback',
        toJSON: () => ({ endpoint: 'https://push.example.com/fallback' }),
        getKey: (name: string) =>
          (name === 'p256dh' ? new Uint8Array([1, 2, 3]).buffer : new Uint8Array([4, 5, 6]).buffer),
      } as unknown as PushSubscription;

      const payload = serializePushSubscription(sub, 'Firefox on Windows');
      expect(payload.keys.p256dh).toBeTruthy();
      expect(payload.keys.auth).toBeTruthy();
    });

    it('blocks malformed or empty endpoints from single-browser deletion so they never become disable-all', () => {
      expect(() => validateEndpointForSingleDisable('')).toThrow();
      expect(() => validateEndpointForSingleDisable('   ')).toThrow();
      expect(() => validateEndpointForSingleDisable(null)).toThrow();
      expect(() => validateEndpointForSingleDisable('not-a-url')).toThrow();
      expect(() => validateEndpointForSingleDisable('javascript:alert(1)')).toThrow();
      expect(validateEndpointForSingleDisable('https://push.example.com/ep-1')).toBe(
        'https://push.example.com/ep-1'
      );
    });

    it('detects iOS Safari outside standalone mode as ios_install_required', () => {
      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      });
      window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as any;

      const caps = inspectPushCapabilities();
      expect(caps.supported).toBe(false);
      expect(caps.reason).toBe('ios_install_required');
      expect(caps.isIOS).toBe(true);
      expect(caps.isStandalone).toBe(false);
    });

    it('allows Web Push when iOS is running in standalone Home Screen PWA mode', () => {
      Object.defineProperty(navigator, 'userAgent', {
        configurable: true,
        value:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
      });
      window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as any;

      const caps = inspectPushCapabilities();
      expect(caps.supported).toBe(true);
      expect(caps.isIOS).toBe(true);
      expect(caps.isStandalone).toBe(true);
      expect(deriveDeviceLabel(navigator.userAgent, true)).toContain('Installed App');
    });
  });

  describe('resolveCurrentState (passive mount check)', () => {
    it('never calls Notification.requestPermission during passive resolution', async () => {
      const { requestPermission } = setupBrowserPushEnv({ permission: 'default' });
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { subscriptions: [] } }),
      }) as any;

      const resolved = await pushNotificationsService.resolveCurrentState(true);
      expect(requestPermission).not.toHaveBeenCalled();
      expect(resolved.state).toBe('default');
    });

    it('does not treat Notification.permission === "granted" or local PushSubscription as active without matching backend record', async () => {
      const localSub = createMockPushSubscription('https://push.example.com/local-only');
      setupBrowserPushEnv({ permission: 'granted', existingSub: localSub });
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { subscriptions: [] } }),
      }) as any;

      const resolved = await pushNotificationsService.resolveCurrentState(true);
      expect(resolved.state).toBe('permission_granted_unregistered');
      expect(resolved.currentEndpoint).toBe('https://push.example.com/local-only');
    });

    it('marks active only when local subscription endpoint matches an active backend record', async () => {
      const endpoint = 'https://push.example.com/active-sub';
      const localSub = createMockPushSubscription(endpoint);
      setupBrowserPushEnv({ permission: 'granted', existingSub: localSub });
      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            subscriptions: [
              {
                id: 'sub-1',
                endpoint,
                status: 'active',
                deviceLabel: 'Chrome on Windows',
                lastSuccessfulDeliveryAt: null,
                createdAt: '2026-11-20T10:00:00Z',
                updatedAt: '2026-11-20T10:00:00Z',
              },
            ],
          },
        }),
      }) as any;

      const resolved = await pushNotificationsService.resolveCurrentState(true);
      expect(resolved.state).toBe('active');
    });
  });

  describe('enableBrowserNotifications (registration flow)', () => {
    it('fetches VAPID key, subscribes via PushManager, and registers via PUT with credentials: "include" and no userId', async () => {
      const endpoint = 'https://push.example.com/new-sub';
      const createdSub = createMockPushSubscription(endpoint);
      const { requestPermission } = setupBrowserPushEnv({
        permission: 'default',
        requestPermissionResult: 'granted',
        existingSub: null,
        subscribedSub: createdSub,
      });

      const fetchMock = vi
        .fn()
        // 1. GET vapid-public-key
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true, data: { publicKey: VALID_VAPID_B64 } }),
        })
        // 2. PUT push-subscriptions
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'sub-new', status: 'active', endpoint },
          }),
        })
        // 3. GET push-subscriptions
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              subscriptions: [
                {
                  id: 'sub-new',
                  endpoint,
                  status: 'active',
                  deviceLabel: 'Chrome on Linux',
                  lastSuccessfulDeliveryAt: null,
                  createdAt: '2026-11-28T10:00:00Z',
                  updatedAt: '2026-11-28T10:00:00Z',
                },
              ],
            },
          }),
        });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.enableBrowserNotifications(true);
      expect(requestPermission).toHaveBeenCalledTimes(1);
      expect(mockRegistration.pushManager.subscribe).toHaveBeenCalledTimes(1);
      expect(res.status).toBe('active');
      expect(res.currentEndpoint).toBe(endpoint);

      const putCall = fetchMock.mock.calls[1];
      expect(putCall[1].method).toBe('PUT');
      expect(putCall[1].credentials).toBe('include');
      const sentBody = JSON.parse(putCall[1].body);
      expect(sentBody.endpoint).toBe(endpoint);
      expect(sentBody.keys).toEqual({
        p256dh: 'BTestP256dhKeyValue123456',
        auth: 'TestAuthSecretValue123',
      });
      expect(sentBody.deviceLabel).toBeTruthy();
      expect(sentBody.userId).toBeUndefined();
    });

    it('refreshes an existing browser subscription via PUT without creating a duplicate', async () => {
      const endpoint = 'https://push.example.com/existing-sub';
      const existingSub = createMockPushSubscription(endpoint);
      setupBrowserPushEnv({
        permission: 'granted',
        existingSub,
      });

      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true, data: { publicKey: VALID_VAPID_B64 } }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: { id: 'sub-refreshed', status: 'active', endpoint },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true, data: { subscriptions: [] } }),
        });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.enableBrowserNotifications(true);
      expect(mockRegistration.pushManager.subscribe).not.toHaveBeenCalled();
      expect(res.status).toBe('active');
      expect(fetchMock.mock.calls[1][1].method).toBe('PUT');
    });

    it('handles 503 VAPID_NOT_CONFIGURED cleanly without retrying in a loop', async () => {
      setupBrowserPushEnv({ permission: 'granted' });
      const fetchMock = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({
          success: false,
          error: { code: 'VAPID_NOT_CONFIGURED', message: 'Push keys not configured.' },
        }),
      });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.enableBrowserNotifications(true);
      expect(res.status).toBe('vapid_unavailable');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('handles 404 when backend push routes are not deployed yet as vapid_unavailable', async () => {
      setupBrowserPushEnv({ permission: 'granted' });
      const fetchMock = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: '',
        json: async () => {
          throw new Error('Unexpected HTML 404 body');
        },
      });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.enableBrowserNotifications(true);
      expect(res.status).toBe('vapid_unavailable');
      expect(res.errorCode).toBe('PUSH_ENDPOINTS_UNAVAILABLE');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('keeps notifications NOT enabled when backend PUT fails even though browser granted permission', async () => {
      setupBrowserPushEnv({ permission: 'granted' });
      global.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true, data: { publicKey: VALID_VAPID_B64 } }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
          json: async () => ({
            success: false,
            error: { code: 'INTERNAL_ERROR', message: 'Database unavailable' },
          }),
        }) as any;

      const res = await pushNotificationsService.enableBrowserNotifications(true);
      expect(res.status).toBe('registration_failed');
      expect(res.errorMessage).toContain('Database unavailable');
    });

    it('handles 409 SUBSCRIPTION_OWNED_BY_ANOTHER_USER without retrying or claiming active', async () => {
      setupBrowserPushEnv({ permission: 'granted' });
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true, data: { publicKey: VALID_VAPID_B64 } }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 409,
          json: async () => ({
            success: false,
            error: {
              code: 'SUBSCRIPTION_OWNED_BY_ANOTHER_USER',
              message: 'Subscription already owned by another account.',
            },
          }),
        });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.enableBrowserNotifications(true);
      expect(res.status).toBe('ownership_conflict');
      expect(res.errorCode).toBe('SUBSCRIPTION_OWNED_BY_ANOTHER_USER');
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('handles 403 CSRF_ORIGIN_REJECTED without retrying', async () => {
      setupBrowserPushEnv({ permission: 'granted' });
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true, data: { publicKey: VALID_VAPID_B64 } }),
        })
        .mockResolvedValueOnce({
          ok: false,
          status: 403,
          json: async () => ({
            success: false,
            error: {
              code: 'CSRF_ORIGIN_REJECTED',
              message: 'Origin rejected.',
            },
          }),
        });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.enableBrowserNotifications(true);
      expect(res.status).toBe('csrf_rejected');
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('disableSingleBrowser and disableAllBrowsers', () => {
    it('sends DELETE { endpoint } for single browser and unsubscribes locally only when matching current endpoint', async () => {
      const currentEndpoint = 'https://push.example.com/this-browser';
      const localSub = createMockPushSubscription(currentEndpoint);
      setupBrowserPushEnv({ permission: 'granted', existingSub: localSub });

      const fetchMock = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { disabled: 1 } }),
      });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.disableSingleBrowser(currentEndpoint);
      expect(res.backendDisabled).toBe(true);
      expect(res.localUnsubscribed).toBe(true);
      expect(localSub.unsubscribe).toHaveBeenCalledTimes(1);

      const deleteCall = fetchMock.mock.calls[0];
      expect(deleteCall[1].method).toBe('DELETE');
      expect(deleteCall[1].credentials).toBe('include');
      expect(JSON.parse(deleteCall[1].body)).toEqual({ endpoint: currentEndpoint });
    });

    it('does NOT unsubscribe current browser locally when disabling a different remote endpoint', async () => {
      const currentEndpoint = 'https://push.example.com/this-browser';
      const remoteEndpoint = 'https://push.example.com/other-browser';
      const localSub = createMockPushSubscription(currentEndpoint);
      setupBrowserPushEnv({ permission: 'granted', existingSub: localSub });

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { disabled: 1 } }),
      }) as any;

      const res = await pushNotificationsService.disableSingleBrowser(remoteEndpoint);
      expect(res.backendDisabled).toBe(true);
      expect(res.localUnsubscribed).toBe(false);
      expect(localSub.unsubscribe).not.toHaveBeenCalled();
    });

    it('refuses malformed endpoint in disableSingleBrowser and never sends {} to backend', async () => {
      const fetchMock = vi.fn();
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.disableSingleBrowser('');
      expect(res.backendDisabled).toBe(false);
      expect(res.errorCode).toBe('INVALID_ENDPOINT');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('preserves local subscription if backend DELETE fails', async () => {
      const currentEndpoint = 'https://push.example.com/this-browser';
      const localSub = createMockPushSubscription(currentEndpoint);
      setupBrowserPushEnv({ permission: 'granted', existingSub: localSub });

      global.fetch = vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed' } }),
      }) as any;

      const res = await pushNotificationsService.disableSingleBrowser(currentEndpoint);
      expect(res.backendDisabled).toBe(false);
      expect(localSub.unsubscribe).not.toHaveBeenCalled();
    });

    it('sends DELETE {} for disableAllBrowsers and unsubscribes current browser locally after backend success', async () => {
      const localSub = createMockPushSubscription('https://push.example.com/this-browser');
      setupBrowserPushEnv({ permission: 'granted', existingSub: localSub });

      const fetchMock = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { disabled: 3 } }),
      });
      global.fetch = fetchMock as any;

      const res = await pushNotificationsService.disableAllBrowsers();
      expect(res.backendDisabled).toBe(true);
      expect(res.localUnsubscribed).toBe(true);
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({});
      expect(localSub.unsubscribe).toHaveBeenCalledTimes(1);
    });
  });
});
