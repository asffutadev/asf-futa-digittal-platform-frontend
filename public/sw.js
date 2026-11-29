/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ASF FUTA Service Worker
 * Handles PWA caching lifecycle, Web Push notifications, and safe same-origin notification navigation.
 */

const SHELL_CACHE_NAME = 'asf-futa-shell-v1';
const PRECACHE_ASSETS = [
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/favicon-32x32.png',
];

const DEFAULT_TITLE = 'ASF FUTA Fellowship';
const DEFAULT_BODY = 'You have a new fellowship update.';
const DEFAULT_ICON = '/icons/icon-192.png';
const DEFAULT_BADGE = '/icons/favicon-32x32.png';
const FALLBACK_ROUTE = '/notifications';

const SAFE_SEGMENT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

/**
 * Validates and resolves a notification destination URL to an approved same-origin route.
 * Approved routes:
 *   - /notifications
 *   - /events
 *   - /events/schedule
 *   - /events/<id>
 *   - /announcements
 *   - /announcements/<id>
 * Rejects external origins, protocol-relative URLs, javascript:/data: URIs, path traversal, and unapproved paths.
 */
function resolveSafeNotificationRoute(rawUrl, currentOrigin) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return FALLBACK_ROUTE;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return FALLBACK_ROUTE;
  }

  // Reject backslashes, control characters, obfuscated schemes, and protocol-relative URLs
  const stripped = trimmed.replace(/[\u0000-\u001F\u007F-\u009F\s]+/g, '');
  if (
    stripped.startsWith('//') ||
    stripped.includes('\\') ||
    /^(javascript|data|vbscript|file|blob):/i.test(stripped)
  ) {
    return FALLBACK_ROUTE;
  }

  // Reject path traversal sequences before URL normalization
  if (/(^|\/)\.\.?(\/|$)/.test(trimmed) || /%2e%2e/i.test(trimmed)) {
    return FALLBACK_ROUTE;
  }

  let parsed;
  try {
    const baseOrigin = currentOrigin || (self.location && self.location.origin) || 'https://asf-futa.invalid';
    parsed = new URL(trimmed, baseOrigin);

    if (parsed.origin !== baseOrigin) {
      return FALLBACK_ROUTE;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return FALLBACK_ROUTE;
    }
  } catch {
    return FALLBACK_ROUTE;
  }

  const rawPathname = parsed.pathname.replace(/\/+$/, '') || '/';

  if (rawPathname === '/notifications') {
    return '/notifications';
  }
  if (rawPathname === '/events') {
    return '/events';
  }
  if (rawPathname === '/events/schedule') {
    return '/events/schedule';
  }
  if (rawPathname.startsWith('/events/')) {
    const segment = rawPathname.slice('/events/'.length);
    if (!segment.includes('/') && SAFE_SEGMENT_PATTERN.test(segment)) {
      return `/events/${segment}`;
    }
    return FALLBACK_ROUTE;
  }
  if (rawPathname === '/announcements') {
    return '/announcements';
  }
  if (rawPathname.startsWith('/announcements/')) {
    const segment = rawPathname.slice('/announcements/'.length);
    if (!segment.includes('/') && SAFE_SEGMENT_PATTERN.test(segment)) {
      return `/announcements/${segment}`;
    }
    return FALLBACK_ROUTE;
  }

  return FALLBACK_ROUTE;
}

/**
 * Validates icon/badge paths so only safe same-origin paths are passed to showNotification.
 */
function resolveSafeAssetPath(rawAsset, fallback, currentOrigin) {
  if (!rawAsset || typeof rawAsset !== 'string') {
    return fallback;
  }
  const trimmed = rawAsset.trim();
  if (!trimmed || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  if (/^(javascript|data|vbscript|file):/i.test(trimmed.replace(/\s+/g, ''))) {
    return fallback;
  }
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const baseOrigin = currentOrigin || (self.location && self.location.origin) || 'https://asf-futa.invalid';
    const parsed = new URL(trimmed, baseOrigin);
    if (parsed.origin === baseOrigin && (parsed.protocol === 'http:' || parsed.protocol === 'https:')) {
      return parsed.pathname;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/**
 * Parses incoming PushMessageData safely, supporting JSON payloads, malformed JSON, and plain text.
 */
function parsePushPayload(pushEvent, currentOrigin) {
  let parsed = null;
  let fallbackText = '';

  if (pushEvent && pushEvent.data) {
    try {
      if (typeof pushEvent.data.json === 'function') {
        parsed = pushEvent.data.json();
      }
    } catch {
      parsed = null;
    }

    if (!parsed && typeof pushEvent.data.text === 'function') {
      try {
        fallbackText = pushEvent.data.text() || '';
      } catch {
        fallbackText = '';
      }
    }
  }

  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const title =
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim()
        : DEFAULT_TITLE;
    const body =
      typeof parsed.body === 'string' && parsed.body.trim()
        ? parsed.body.trim()
        : typeof parsed.message === 'string' && parsed.message.trim()
        ? parsed.message.trim()
        : DEFAULT_BODY;
    const icon = resolveSafeAssetPath(parsed.icon, DEFAULT_ICON, currentOrigin);
    const badge = resolveSafeAssetPath(parsed.badge, DEFAULT_BADGE, currentOrigin);
    const tag =
      typeof parsed.tag === 'string' && parsed.tag.trim()
        ? parsed.tag.trim()
        : 'asf-notification';
    const candidateUrl =
      (parsed.data && typeof parsed.data.url === 'string' && parsed.data.url) ||
      (typeof parsed.url === 'string' && parsed.url) ||
      (typeof parsed.route === 'string' && parsed.route) ||
      FALLBACK_ROUTE;
    const safeRoute = resolveSafeNotificationRoute(candidateUrl, currentOrigin);

    return {
      title,
      options: {
        body,
        icon,
        badge,
        tag,
        data: {
          url: safeRoute,
        },
      },
    };
  }

  // Plain-text or malformed-JSON fallback
  let safeBody = DEFAULT_BODY;
  if (typeof fallbackText === 'string' && fallbackText.trim()) {
    const trimmedText = fallbackText.trim();
    // Avoid exposing raw broken JSON syntax directly as a body if it looks like corrupted JSON
    safeBody =
      trimmedText.startsWith('{') || trimmedText.startsWith('[')
        ? DEFAULT_BODY
        : trimmedText.slice(0, 300);
  }

  return {
    title: DEFAULT_TITLE,
    options: {
      body: safeBody,
      icon: DEFAULT_ICON,
      badge: DEFAULT_BADGE,
      tag: 'asf-notification',
      data: {
        url: FALLBACK_ROUTE,
      },
    },
  };
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => name.startsWith('asf-futa-') && name !== SHELL_CACHE_NAME)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!request || request.method !== 'GET') {
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin requests or API endpoints
  if (requestUrl.origin !== self.location.origin) {
    return;
  }
  if (requestUrl.pathname.startsWith('/api')) {
    return;
  }

  // Cache-first only for static manifest and icon assets; let app/HMR/navigation hit network directly
  const isStaticIconOrManifest =
    requestUrl.pathname === '/manifest.json' ||
    requestUrl.pathname.startsWith('/icons/') ||
    requestUrl.pathname.startsWith('/brand/');

  if (!isStaticIconOrManifest) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const clone = networkResponse.clone();
          caches.open(SHELL_CACHE_NAME).then((cache) => cache.put(request, clone)).catch(() => undefined);
        }
        return networkResponse;
      });
    })
  );
});

self.addEventListener('push', (event) => {
  const origin = (self.location && self.location.origin) || 'https://asf-futa.invalid';
  const payload = parsePushPayload(event, origin);
  event.waitUntil(self.registration.showNotification(payload.title, payload.options));
});

self.addEventListener('notificationclick', (event) => {
  if (event.notification && typeof event.notification.close === 'function') {
    event.notification.close();
  }

  const origin = (self.location && self.location.origin) || 'https://asf-futa.invalid';
  const rawDestination =
    (event.notification &&
      event.notification.data &&
      (event.notification.data.url || event.notification.data.route)) ||
    FALLBACK_ROUTE;
  const safePath = resolveSafeNotificationRoute(rawDestination, origin);
  const targetUrl = new URL(safePath, origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if (client && typeof client.url === 'string' && client.url.startsWith(origin)) {
            if (client.url !== targetUrl && typeof client.navigate === 'function') {
              try {
                await client.navigate(targetUrl);
              } catch {
                // Ignore navigation error and still focus client
              }
            }
            if (typeof client.focus === 'function') {
              return client.focus();
            }
            return client;
          }
        }
        if (typeof self.clients.openWindow === 'function') {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
