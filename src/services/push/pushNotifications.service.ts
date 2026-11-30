/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { API_CONFIG } from '../../config/api.config';
import { apiClient } from '../api/client';
import { ApiError } from '../api/types';
import { waitForReadyServiceWorker } from '../../utils/serviceWorker';

export type PushSubscriptionStatus = 'active' | 'disabled' | 'invalid' | string;

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  status: PushSubscriptionStatus;
  deviceLabel: string | null;
  lastSuccessfulDeliveryAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterPushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceLabel: string;
}

export interface RegisterPushSubscriptionResult {
  id: string;
  status: PushSubscriptionStatus;
  endpoint: string;
}

export type WebPushState =
  | 'unsupported'
  | 'ios_install_required'
  | 'unauthenticated'
  | 'service_worker_unavailable'
  | 'push_manager_unavailable'
  | 'vapid_unavailable'
  | 'default'
  | 'dismissed'
  | 'denied'
  | 'permission_granted_unregistered'
  | 'enabling'
  | 'active'
  | 'registration_failed'
  | 'ownership_conflict'
  | 'csrf_rejected'
  | 'disabled';

export interface PushCapabilityReport {
  supported: boolean;
  reason?:
    | 'unsupported'
    | 'ios_install_required'
    | 'service_worker_unavailable'
    | 'push_manager_unavailable';
  isIOS: boolean;
  isStandalone: boolean;
  permission: NotificationPermission | 'unsupported';
}

export interface EnablePushResult {
  status: WebPushState;
  currentEndpoint?: string | null;
  registration?: RegisterPushSubscriptionResult;
  subscriptions?: PushSubscriptionRecord[];
  errorCode?: string;
  errorMessage?: string;
}

export interface DisablePushResult {
  backendDisabled: boolean;
  localUnsubscribed: boolean;
  endpointDisabled?: string;
  errorCode?: string;
  errorMessage?: string;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer | null): string {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Converts a base64url-encoded VAPID public key into a Uint8Array suitable for PushManager.subscribe().
 */
export function urlBase64ToUint8Array(base64UrlString: string): Uint8Array<ArrayBuffer> {
  if (!base64UrlString || typeof base64UrlString !== 'string') {
    const err = new Error('VAPID public key is missing.') as Error & { code?: string };
    err.code = 'INVALID_VAPID_KEY';
    throw err;
  }

  const trimmed = base64UrlString.trim();
  if (!trimmed || !/^[A-Za-z0-9\-_]+=*$/.test(trimmed)) {
    const err = new Error('VAPID public key format is invalid.') as Error & { code?: string };
    err.code = 'INVALID_VAPID_KEY';
    throw err;
  }

  const padding = '='.repeat((4 - (trimmed.length % 4)) % 4);
  const base64 = (trimmed + padding).replace(/-/g, '+').replace(/_/g, '/');

  let rawData: string;
  try {
    rawData = atob(base64);
  } catch {
    const err = new Error('Unable to decode VAPID public key.') as Error & { code?: string };
    err.code = 'INVALID_VAPID_KEY';
    throw err;
  }

  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Detects iPhone, iPad, iPod, and iPadOS desktop-UA Safari browsers.
 */
export function isIOSDevice(
  userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  platform = typeof navigator !== 'undefined' ? navigator.platform : '',
  maxTouchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0
): boolean {
  const ua = (userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) {
    return true;
  }
  // iPadOS 13+ reports Macintosh in UA with touch support
  if (platform === 'MacIntel' && maxTouchPoints > 1) {
    return true;
  }
  return false;
}

/**
 * Detects whether the web app is running as an installed standalone PWA.
 */
export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) {
    return true;
  }
  if (typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(display-mode: standalone)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Produces a concise, non-sensitive browser/device label for device management UI.
 */
export function deriveDeviceLabel(
  userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  standalone = isStandalonePWA()
): string {
  const ua = userAgent || '';
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) {
    browser = 'Edge';
  } else if (/OPR\/|Opera/i.test(ua)) {
    browser = 'Opera';
  } else if (/Chrome|CriOS/i.test(ua) && !/Edg\//i.test(ua)) {
    browser = 'Chrome';
  } else if (/Firefox|FxiOS/i.test(ua)) {
    browser = 'Firefox';
  } else if (/Safari/i.test(ua) && !/Chrome|CriOS/i.test(ua)) {
    browser = 'Safari';
  }

  let os = '';
  if (/iPhone/i.test(ua)) {
    os = 'iPhone';
  } else if (/iPad/i.test(ua)) {
    os = 'iPad';
  } else if (/Android/i.test(ua)) {
    os = 'Android';
  } else if (/Windows/i.test(ua)) {
    os = 'Windows';
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  const base = os ? `${browser} on ${os}` : browser;
  const label = standalone ? `${base} (Installed App)` : base;
  return label.slice(0, 100);
}

/**
 * Validates an endpoint strictly for single-browser deletion so a malformed endpoint
 * can NEVER fall through into a disable-all `{}` payload.
 */
export function validateEndpointForSingleDisable(endpoint: unknown): string {
  if (typeof endpoint !== 'string') {
    const err = new Error('A valid push subscription endpoint is required.') as Error & { code?: string };
    err.code = 'INVALID_ENDPOINT';
    throw err;
  }
  const trimmed = endpoint.trim();
  if (!trimmed) {
    const err = new Error('Push subscription endpoint cannot be empty.') as Error & { code?: string };
    err.code = 'INVALID_ENDPOINT';
    throw err;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    const err = new Error('Push subscription endpoint URL is malformed.') as Error & { code?: string };
    err.code = 'INVALID_ENDPOINT';
    throw err;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    const err = new Error('Push subscription endpoint protocol is invalid.') as Error & { code?: string };
    err.code = 'INVALID_ENDPOINT';
    throw err;
  }

  return trimmed;
}

/**
 * Serializes a browser PushSubscription into the exact backend PUT payload shape (never including userId).
 */
export function serializePushSubscription(
  subscription: PushSubscription,
  deviceLabel = deriveDeviceLabel()
): RegisterPushSubscriptionPayload {
  if (!subscription) {
    const err = new Error('Browser push subscription object is missing.') as Error & { code?: string };
    err.code = 'INVALID_PUSH_SUBSCRIPTION';
    throw err;
  }

  const json = typeof subscription.toJSON === 'function' ? subscription.toJSON() : undefined;
  const endpoint = (json?.endpoint || subscription.endpoint || '').trim();
  const validEndpoint = validateEndpointForSingleDisable(endpoint);

  let p256dh = json?.keys?.p256dh?.trim() || '';
  let auth = json?.keys?.auth?.trim() || '';

  if ((!p256dh || !auth) && typeof subscription.getKey === 'function') {
    if (!p256dh) {
      p256dh = arrayBufferToBase64Url(subscription.getKey('p256dh'));
    }
    if (!auth) {
      auth = arrayBufferToBase64Url(subscription.getKey('auth'));
    }
  }

  if (!p256dh || !auth) {
    const err = new Error('Browser push subscription keys are incomplete.') as Error & { code?: string };
    err.code = 'INVALID_PUSH_SUBSCRIPTION';
    throw err;
  }

  return {
    endpoint: validEndpoint,
    keys: {
      p256dh,
      auth,
    },
    deviceLabel: (deviceLabel || deriveDeviceLabel()).trim() || 'Browser',
  };
}

/**
 * Inspects current browser, iOS standalone PWA, Notification, Service Worker, and PushManager capabilities.
 */
export function inspectPushCapabilities(): PushCapabilityReport {
  const ios = isIOSDevice();
  const standalone = isStandalonePWA();

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      supported: false,
      reason: 'unsupported',
      isIOS: ios,
      isStandalone: standalone,
      permission: 'unsupported',
    };
  }

  if (ios && !standalone) {
    return {
      supported: false,
      reason: 'ios_install_required',
      isIOS: true,
      isStandalone: false,
      permission: 'Notification' in window ? window.Notification.permission : 'unsupported',
    };
  }

  if (window.isSecureContext === false) {
    return {
      supported: false,
      reason: 'unsupported',
      isIOS: ios,
      isStandalone: standalone,
      permission: 'unsupported',
    };
  }

  const permissionState: NotificationPermission | 'unsupported' =
    typeof window !== 'undefined' && 'Notification' in window && window.Notification
      ? window.Notification.permission
      : 'unsupported';

  if (!('Notification' in window)) {
    return {
      supported: false,
      reason: 'unsupported',
      isIOS: ios,
      isStandalone: standalone,
      permission: 'unsupported',
    };
  }

  if (!('serviceWorker' in navigator)) {
    return {
      supported: false,
      reason: 'service_worker_unavailable',
      isIOS: ios,
      isStandalone: standalone,
      permission: permissionState,
    };
  }

  if (!('PushManager' in window)) {
    return {
      supported: false,
      reason: 'push_manager_unavailable',
      isIOS: ios,
      isStandalone: standalone,
      permission: permissionState,
    };
  }

  return {
    supported: true,
    isIOS: ios,
    isStandalone: standalone,
    permission: permissionState,
  };
}

function normalizeSubscriptionRecord(raw: any): PushSubscriptionRecord {
  return {
    id: String(raw?.id ?? ''),
    endpoint: String(raw?.endpoint ?? ''),
    status: String(raw?.status ?? 'active'),
    deviceLabel: typeof raw?.deviceLabel === 'string' && raw.deviceLabel.trim() ? raw.deviceLabel : null,
    lastSuccessfulDeliveryAt:
      typeof raw?.lastSuccessfulDeliveryAt === 'string' ? raw.lastSuccessfulDeliveryAt : null,
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : '',
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

function extractErrorInfo(err: unknown): { statusCode?: number; code?: string; message: string } {
  if (!err || typeof err !== 'object') {
    return { message: 'An unexpected error occurred.' };
  }
  const apiErr = err as Partial<ApiError> & { message?: string; code?: string; statusCode?: number };
  return {
    statusCode: apiErr.statusCode,
    code: apiErr.code,
    message: apiErr.message || 'An unexpected error occurred.',
  };
}

export const PUSH_STATE_UPDATED_EVENT = 'asf-push-subscription-updated';

function emitPushStateUpdated(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent(PUSH_STATE_UPDATED_EVENT));
    } catch {
      // ignore non-DOM environments
    }
  }
}

class PushNotificationsService {
  /**
   * GET /api/push-subscriptions/vapid-public-key
   */
  async getVapidPublicKey(): Promise<string> {
    const res = await apiClient.get<{ publicKey?: string }>(
      API_CONFIG.endpoints.pushSubscriptions.vapidPublicKey
    );
    const publicKey = res?.data?.publicKey;
    if (!publicKey || typeof publicKey !== 'string' || !publicKey.trim()) {
      const err = new Error('VAPID public key is unavailable.') as Error & {
        code?: string;
        statusCode?: number;
      };
      err.code = 'VAPID_NOT_CONFIGURED';
      err.statusCode = 503;
      throw err;
    }
    return publicKey.trim();
  }

  /**
   * GET /api/push-subscriptions
   */
  async getSubscriptions(): Promise<PushSubscriptionRecord[]> {
    const res = await apiClient.get<{ subscriptions?: PushSubscriptionRecord[] } | PushSubscriptionRecord[]>(
      API_CONFIG.endpoints.pushSubscriptions.base
    );
    const rawList = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(res?.data?.subscriptions)
      ? res.data.subscriptions
      : [];
    return rawList.map(normalizeSubscriptionRecord);
  }

  /**
   * PUT /api/push-subscriptions
   * Never sends userId; uses HttpOnly asf_session cookie via credentials: 'include'.
   */
  async registerSubscription(
    payload: RegisterPushSubscriptionPayload
  ): Promise<RegisterPushSubscriptionResult> {
    const validEndpoint = validateEndpointForSingleDisable(payload.endpoint);
    if (!payload.keys?.p256dh || !payload.keys?.auth) {
      const err = new Error('Subscription encryption keys are required.') as Error & { code?: string };
      err.code = 'INVALID_PUSH_SUBSCRIPTION';
      throw err;
    }

    const sanitizedPayload: RegisterPushSubscriptionPayload = {
      endpoint: validEndpoint,
      keys: {
        p256dh: payload.keys.p256dh,
        auth: payload.keys.auth,
      },
      deviceLabel: payload.deviceLabel || deriveDeviceLabel(),
    };

    const res = await apiClient.put<RegisterPushSubscriptionResult>(
      API_CONFIG.endpoints.pushSubscriptions.base,
      sanitizedPayload
    );
    return {
      id: String(res?.data?.id ?? ''),
      status: String(res?.data?.status ?? 'active'),
      endpoint: String(res?.data?.endpoint ?? validEndpoint),
    };
  }

  /**
   * DELETE /api/push-subscriptions with { endpoint } (single browser only).
   * Rejects empty/malformed endpoints so they can never degrade into disable-all `{}`.
   */
  async disableSubscriptionByEndpoint(endpoint: string): Promise<void> {
    const validEndpoint = validateEndpointForSingleDisable(endpoint);
    await apiClient.delete<unknown>(API_CONFIG.endpoints.pushSubscriptions.base, {
      endpoint: validEndpoint,
    });
  }

  /**
   * DELETE /api/push-subscriptions with {} (all browsers for authenticated member).
   */
  async disableAllSubscriptions(): Promise<void> {
    await apiClient.delete<unknown>(API_CONFIG.endpoints.pushSubscriptions.base, {});
  }

  /**
   * Reads the current browser's PushSubscription without prompting for permission.
   */
  async getLocalBrowserSubscription(): Promise<PushSubscription | null> {
    const caps = inspectPushCapabilities();
    if (!caps.supported) {
      return null;
    }
    const reg = await waitForReadyServiceWorker(2500);
    if (!reg || !reg.pushManager || typeof reg.pushManager.getSubscription !== 'function') {
      return null;
    }
    try {
      return await reg.pushManager.getSubscription();
    } catch {
      return null;
    }
  }

  /**
   * Unsubscribes ONLY the current browser's local PushManager subscription.
   */
  async unsubscribeLocalBrowserSubscription(): Promise<boolean> {
    const sub = await this.getLocalBrowserSubscription();
    if (!sub) {
      return true;
    }
    try {
      return await sub.unsubscribe();
    } catch {
      return false;
    }
  }

  /**
   * Resolves the authoritative initial or refreshed WebPushState without ever requesting permission.
   */
  async resolveCurrentState(isAuthenticated: boolean): Promise<{
    state: WebPushState;
    capabilities: PushCapabilityReport;
    subscriptions: PushSubscriptionRecord[];
    currentEndpoint: string | null;
    errorCode?: string;
    errorMessage?: string;
  }> {
    const capabilities = inspectPushCapabilities();

    if (!isAuthenticated) {
      return {
        state: 'unauthenticated',
        capabilities,
        subscriptions: [],
        currentEndpoint: null,
      };
    }

    let subscriptions: PushSubscriptionRecord[] = [];
    let listError: { statusCode?: number; code?: string; message: string } | null = null;
    try {
      subscriptions = await this.getSubscriptions();
    } catch (err) {
      listError = extractErrorInfo(err);
    }

    if (listError?.statusCode === 401 || listError?.code === 'UNAUTHENTICATED') {
      return {
        state: 'unauthenticated',
        capabilities,
        subscriptions: [],
        currentEndpoint: null,
        errorCode: listError.code,
        errorMessage: listError.message,
      };
    }

    if (listError?.statusCode === 403 && listError?.code === 'CSRF_ORIGIN_REJECTED') {
      return {
        state: 'csrf_rejected',
        capabilities,
        subscriptions,
        currentEndpoint: null,
        errorCode: listError.code,
        errorMessage: listError.message,
      };
    }

    if (!capabilities.supported) {
      return {
        state: capabilities.reason || 'unsupported',
        capabilities,
        subscriptions,
        currentEndpoint: null,
        errorCode: listError?.code,
        errorMessage: listError?.message,
      };
    }

    const reg = await waitForReadyServiceWorker(2500);
    if (!reg) {
      return {
        state: 'service_worker_unavailable',
        capabilities,
        subscriptions,
        currentEndpoint: null,
      };
    }
    if (!reg.pushManager) {
      return {
        state: 'push_manager_unavailable',
        capabilities,
        subscriptions,
        currentEndpoint: null,
      };
    }

    let localSub: PushSubscription | null = null;
    try {
      localSub = await reg.pushManager.getSubscription();
    } catch {
      localSub = null;
    }
    const currentEndpoint = localSub?.endpoint ? localSub.endpoint.trim() : null;

    if (capabilities.permission === 'denied') {
      return {
        state: 'denied',
        capabilities,
        subscriptions,
        currentEndpoint,
      };
    }

    if (capabilities.permission === 'default') {
      return {
        state: 'default',
        capabilities,
        subscriptions,
        currentEndpoint,
      };
    }

    // Permission is 'granted': NEVER treat permission or local subscription alone as enabled!
    // Must match an active backend subscription record for this browser's endpoint.
    const matchedBackendSub = currentEndpoint
      ? subscriptions.find((s) => s.endpoint === currentEndpoint)
      : undefined;

    if (matchedBackendSub && matchedBackendSub.status === 'active') {
      return {
        state: 'active',
        capabilities,
        subscriptions,
        currentEndpoint,
      };
    }

    if (matchedBackendSub && (matchedBackendSub.status === 'disabled' || matchedBackendSub.status === 'invalid')) {
      return {
        state: 'disabled',
        capabilities,
        subscriptions,
        currentEndpoint,
      };
    }

    return {
      state: 'permission_granted_unregistered',
      capabilities,
      subscriptions,
      currentEndpoint,
      errorCode: listError?.code,
      errorMessage: listError?.message,
    };
  }

  /**
   * Explicit click-handler workflow to enable browser push notifications and register with backend.
   * Must ONLY be called inside a direct user click handler.
   */
  async enableBrowserNotifications(isAuthenticated: boolean): Promise<EnablePushResult> {
    if (!isAuthenticated) {
      return {
        status: 'unauthenticated',
        errorMessage: 'Sign in to enable browser notifications.',
      };
    }

    const capabilities = inspectPushCapabilities();
    if (!capabilities.supported) {
      return {
        status: capabilities.reason || 'unsupported',
      };
    }

    if (window.Notification.permission === 'denied') {
      return {
        status: 'denied',
      };
    }

    let permission: NotificationPermission = window.Notification.permission;
    if (permission !== 'granted') {
      try {
        permission = await window.Notification.requestPermission();
      } catch (err) {
        const info = extractErrorInfo(err);
        return {
          status: 'registration_failed',
          errorCode: info.code || 'PERMISSION_REQUEST_FAILED',
          errorMessage: info.message,
        };
      }
    }

    if (permission === 'denied') {
      return { status: 'denied' };
    }
    if (permission !== 'granted') {
      return { status: 'dismissed' };
    }

    const reg = await waitForReadyServiceWorker();
    if (!reg) {
      return {
        status: 'service_worker_unavailable',
        errorMessage: 'Service worker is not ready in this browser.',
      };
    }
    if (!reg.pushManager || typeof reg.pushManager.subscribe !== 'function') {
      return {
        status: 'push_manager_unavailable',
        errorMessage: 'Push manager is unavailable in this browser.',
      };
    }

    let applicationServerKey: Uint8Array<ArrayBuffer>;
    try {
      const publicKey = await this.getVapidPublicKey();
      applicationServerKey = urlBase64ToUint8Array(publicKey);
    } catch (err) {
      const info = extractErrorInfo(err);
      if (info.statusCode === 503 || info.statusCode === 404 || info.code === 'VAPID_NOT_CONFIGURED') {
        return {
          status: 'vapid_unavailable',
          errorCode: info.statusCode === 404 ? 'PUSH_ENDPOINTS_UNAVAILABLE' : 'VAPID_NOT_CONFIGURED',
          errorMessage:
            info.statusCode === 404
              ? 'Browser push endpoints are not available on the server yet.'
              : info.message,
        };
      }
      if (info.statusCode === 401 || info.code === 'UNAUTHENTICATED') {
        return {
          status: 'unauthenticated',
          errorCode: info.code,
          errorMessage: info.message,
        };
      }
      if (info.statusCode === 403 && info.code === 'CSRF_ORIGIN_REJECTED') {
        return {
          status: 'csrf_rejected',
          errorCode: info.code,
          errorMessage: info.message,
        };
      }
      return {
        status: 'registration_failed',
        errorCode: info.code,
        errorMessage: info.message,
      };
    }

    let pushSub: PushSubscription | null = null;
    try {
      pushSub = await reg.pushManager.getSubscription();
      if (!pushSub) {
        pushSub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      }
    } catch (err) {
      const info = extractErrorInfo(err);
      return {
        status: 'registration_failed',
        errorCode: info.code || 'PUSH_SUBSCRIBE_FAILED',
        errorMessage: info.message || 'Could not create a browser push subscription.',
      };
    }

    let payload: RegisterPushSubscriptionPayload;
    try {
      payload = serializePushSubscription(pushSub, deriveDeviceLabel());
    } catch (err) {
      const info = extractErrorInfo(err);
      return {
        status: 'registration_failed',
        errorCode: info.code,
        errorMessage: info.message,
      };
    }

    try {
      const registration = await this.registerSubscription(payload);
      let subscriptions: PushSubscriptionRecord[] = [];
      try {
        subscriptions = await this.getSubscriptions();
      } catch {
        const nowIso = new Date().toISOString();
        subscriptions = [
          {
            id: registration.id,
            endpoint: registration.endpoint || payload.endpoint,
            status: registration.status,
            deviceLabel: payload.deviceLabel,
            lastSuccessfulDeliveryAt: null,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
        ];
      }

      const nextStatus = registration.status === 'active' ? 'active' : 'disabled';
      if (nextStatus === 'active') {
        emitPushStateUpdated();
      }

      return {
        status: nextStatus,
        currentEndpoint: registration.endpoint || payload.endpoint,
        registration,
        subscriptions,
      };
    } catch (err) {
      const info = extractErrorInfo(err);
      if (info.statusCode === 409 || info.code === 'SUBSCRIPTION_OWNED_BY_ANOTHER_USER') {
        return {
          status: 'ownership_conflict',
          currentEndpoint: payload.endpoint,
          errorCode: 'SUBSCRIPTION_OWNED_BY_ANOTHER_USER',
          errorMessage:
            info.message ||
            'This browser subscription belongs to another member account.',
        };
      }
      if (info.statusCode === 403 && info.code === 'CSRF_ORIGIN_REJECTED') {
        return {
          status: 'csrf_rejected',
          currentEndpoint: payload.endpoint,
          errorCode: 'CSRF_ORIGIN_REJECTED',
          errorMessage: info.message,
        };
      }
      if (info.statusCode === 401 || info.code === 'UNAUTHENTICATED') {
        return {
          status: 'unauthenticated',
          errorCode: info.code,
          errorMessage: info.message,
        };
      }
      if (info.statusCode === 503 || info.code === 'VAPID_NOT_CONFIGURED') {
        return {
          status: 'vapid_unavailable',
          errorCode: 'VAPID_NOT_CONFIGURED',
          errorMessage: info.message,
        };
      }
      return {
        status: 'registration_failed',
        currentEndpoint: payload.endpoint,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
  }

  /**
   * Disables a specific browser subscription on the backend first, then unsubscribes locally
   * ONLY if the disabled endpoint matches the current browser's local subscription.
   */
  async disableSingleBrowser(endpoint: string): Promise<DisablePushResult> {
    let validEndpoint: string;
    try {
      validEndpoint = validateEndpointForSingleDisable(endpoint);
    } catch (err) {
      const info = extractErrorInfo(err);
      return {
        backendDisabled: false,
        localUnsubscribed: false,
        errorCode: info.code || 'INVALID_ENDPOINT',
        errorMessage: info.message,
      };
    }

    try {
      await this.disableSubscriptionByEndpoint(validEndpoint);
    } catch (err) {
      const info = extractErrorInfo(err);
      return {
        backendDisabled: false,
        localUnsubscribed: false,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }

    const localSub = await this.getLocalBrowserSubscription();
    let localUnsubscribed = false;
    if (localSub && localSub.endpoint === validEndpoint) {
      try {
        localUnsubscribed = await localSub.unsubscribe();
      } catch {
        localUnsubscribed = false;
      }
    }

    emitPushStateUpdated();

    return {
      backendDisabled: true,
      localUnsubscribed,
      endpointDisabled: validEndpoint,
    };
  }

  /**
   * Disables ALL browser subscriptions for the authenticated user on the backend,
   * and unsubscribes ONLY the current browser's local subscription.
   */
  async disableAllBrowsers(): Promise<DisablePushResult> {
    try {
      await this.disableAllSubscriptions();
    } catch (err) {
      const info = extractErrorInfo(err);
      return {
        backendDisabled: false,
        localUnsubscribed: false,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }

    const localUnsubscribed = await this.unsubscribeLocalBrowserSubscription();
    emitPushStateUpdated();
    return {
      backendDisabled: true,
      localUnsubscribed,
    };
  }
}

export const pushNotificationsService = new PushNotificationsService();
