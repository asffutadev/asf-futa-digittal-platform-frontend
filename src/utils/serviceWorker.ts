/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const SERVICE_WORKER_URL = '/sw.js';
export const SERVICE_WORKER_SCOPE = '/';

let inFlightRegistration: Promise<ServiceWorkerRegistration | null> | null = null;

/**
 * Registers or reuses the single ASF FUTA service worker (/sw.js).
 * Never requests notification permission.
 */
export async function ensureServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  if (inFlightRegistration) {
    return inFlightRegistration;
  }

  inFlightRegistration = (async () => {
    try {
      const existing = await navigator.serviceWorker.getRegistration(SERVICE_WORKER_SCOPE);
      if (existing) {
        return existing;
      }
      return await navigator.serviceWorker.register(SERVICE_WORKER_URL, {
        scope: SERVICE_WORKER_SCOPE,
      });
    } catch {
      return null;
    } finally {
      inFlightRegistration = null;
    }
  })();

  return inFlightRegistration;
}

/**
 * Waits for an active service worker registration with a bounded timeout so UI actions never hang indefinitely.
 */
export async function waitForReadyServiceWorker(
  timeoutMs = 6000
): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  const registration = await ensureServiceWorkerRegistration();
  if (!registration && !navigator.serviceWorker.ready) {
    return null;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const readyPromise = navigator.serviceWorker.ready;
    const timeoutPromise = new Promise<null>((resolve) => {
      timeoutId = setTimeout(() => resolve(null), timeoutMs);
    });
    const readyReg = await Promise.race([readyPromise, timeoutPromise]);
    return readyReg || registration || null;
  } catch {
    return registration || null;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}
