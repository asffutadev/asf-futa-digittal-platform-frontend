/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { ComponentType, LazyExoticComponent } from 'react';

const RELOAD_STORAGE_KEY = 'asf_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15000;

export interface LazyRetryOptions {
  retryDelayMs?: number;
  onReload?: () => void;
  disableAutoReload?: boolean;
}

export function isDynamicImportError(error: unknown): boolean {
  if (!error) return false;

  const name =
    typeof (error as { name?: unknown }).name === 'string'
      ? (error as { name: string }).name.toLowerCase()
      : '';

  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : typeof error === 'string'
      ? error.toLowerCase()
      : String(error).toLowerCase();

  return (
    name === 'chunkloaderror' ||
    message.includes('dynamically imported module') ||
    message.includes('loading chunk') ||
    message.includes('loading css chunk') ||
    message.includes('importing a module script failed') ||
    message.includes('failed to fetch')
  );
}

function getLastReloadTimestamp(): number {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return 0;
    const raw = window.sessionStorage.getItem(RELOAD_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function setLastReloadTimestamp(now: number): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

function isVitestRuntime(): boolean {
  return (
    typeof process !== 'undefined' &&
    Boolean(process.env?.VITEST || process.env?.NODE_ENV === 'test')
  );
}

/**
 * Wraps React.lazy with automatic recovery for transient dynamic import failures
 * or stale Vite module graph hashes after server restarts/deployments.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options: LazyRetryOptions = {}
): LazyExoticComponent<T> {
  const { retryDelayMs = 150, onReload, disableAutoReload = false } = options;

  return React.lazy(async () => {
    try {
      return await importer();
    } catch (firstError) {
      if (!isDynamicImportError(firstError)) {
        throw firstError;
      }

      // Brief retry in case of a transient network or dev-server hiccup
      if (retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      }

      try {
        return await importer();
      } catch (retryError) {
        if (
          !disableAutoReload &&
          isDynamicImportError(retryError) &&
          typeof window !== 'undefined' &&
          (!isVitestRuntime() || typeof onReload === 'function')
        ) {
          const now = Date.now();
          const lastReload = getLastReloadTimestamp();
          if (now - lastReload > RELOAD_COOLDOWN_MS) {
            setLastReloadTimestamp(now);
            try {
              if (onReload) {
                onReload();
              } else {
                window.location.reload();
              }
              return await new Promise<never>(() => {});
            } catch {
              // Fall through to ErrorBoundary if reload is blocked
            }
          }
        }

        throw retryError;
      }
    }
  });
}
