/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, CheckCircle2, Loader2, X } from 'lucide-react';
import { UserProfile } from '../../types';
import {
  PUSH_STATE_UPDATED_EVENT,
  WebPushState,
  pushNotificationsService,
} from '../../services/push/pushNotifications.service';

export const PUSH_OPT_IN_DELAY_MS = 10 * 60 * 1000;
export const PUSH_PROMPT_ANCHOR_PREFIX = 'asf_push_prompt_anchor_';

const ACTIVATABLE_STATES = new Set<WebPushState>([
  'default',
  'dismissed',
  'permission_granted_unregistered',
  'disabled',
]);

const SUPPRESSED_ROUTES = new Set<string>([
  '/',
  '/portal',
  '/sign-in',
  '/register',
  '/check-email',
  '/welcome-back',
  '/auth/verify',
  '/notifications',
]);

export function getAccountAnchorTimestampMs(
  user: Pick<UserProfile, 'id' | 'createdAt'>,
  nowMs = Date.now()
): number {
  if (typeof user.createdAt === 'string' && user.createdAt.trim()) {
    const parsed = Date.parse(user.createdAt);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  const storageKey = `${PUSH_PROMPT_ANCHOR_PREFIX}${user.id}`;
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing) {
      const parsedStored = Number(existing);
      if (Number.isFinite(parsedStored) && parsedStored > 0) {
        return parsedStored;
      }
    }
    localStorage.setItem(storageKey, String(nowMs));
  } catch {
    // Ignore storage access failures in restricted browsing modes
  }

  return nowMs;
}

export function getRemainingOptInDelayMs(
  anchorMs: number,
  nowMs = Date.now(),
  delayMs = PUSH_OPT_IN_DELAY_MS
): number {
  const elapsed = nowMs - anchorMs;
  if (elapsed >= delayMs) return 0;
  if (elapsed < 0) return delayMs;
  return delayMs - elapsed;
}

interface PushOptInToastProps {
  currentUser: UserProfile | null;
  isAuthLoading: boolean;
  delayMs?: number;
}

export default function PushOptInToast({
  currentUser,
  isAuthLoading,
  delayMs = PUSH_OPT_IN_DELAY_MS,
}: PushOptInToastProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const [dismissedForVisit, setDismissedForVisit] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);
  const [isConfirmedActive, setIsConfirmedActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isSelfConfirmingRef = useRef(false);
  const lastUserIdRef = useRef<string | null>(currentUser?.id ?? null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Reset per-visit dismissal when authenticated user changes (e.g., sign out / new account)
  useEffect(() => {
    const nextUserId = currentUser?.id ?? null;
    if (lastUserIdRef.current !== nextUserId) {
      lastUserIdRef.current = nextUserId;
      setDismissedForVisit(false);
      setIsVisible(false);
      setIsEnabling(false);
      setIsConfirmedActive(false);
      setErrorMsg(null);
    }
  }, [currentUser?.id]);

  const isEligibleRoute = !SUPPRESSED_ROUTES.has(location.pathname);

  const evaluateEligibility = useCallback(async () => {
    if (
      !currentUser ||
      isAuthLoading ||
      dismissedForVisit ||
      !isEligibleRoute ||
      isSelfConfirmingRef.current
    ) {
      return;
    }

    try {
      const resolved = await pushNotificationsService.resolveCurrentState(true);
      if (!isMountedRef.current) return;

      const hasActiveSubscription =
        resolved.state === 'active' ||
        resolved.subscriptions.some((sub) => sub.status.toLowerCase() === 'active');

      if (!hasActiveSubscription && ACTIVATABLE_STATES.has(resolved.state)) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    } catch {
      // Fail silently; users can always configure notifications on /notifications
    }
  }, [currentUser, isAuthLoading, dismissedForVisit, isEligibleRoute]);

  useEffect(() => {
    if (!currentUser || isAuthLoading || dismissedForVisit || !isEligibleRoute || isConfirmedActive) {
      return;
    }

    let cancelled = false;
    const anchorMs = getAccountAnchorTimestampMs(currentUser);
    const remainingMs = getRemainingOptInDelayMs(anchorMs, Date.now(), delayMs);

    const runCheck = () => {
      if (!cancelled) {
        void evaluateEligibility();
      }
    };

    if (remainingMs === 0) {
      runCheck();
      return () => {
        cancelled = true;
      };
    }

    const timerId = window.setTimeout(runCheck, remainingMs);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [
    currentUser,
    isAuthLoading,
    dismissedForVisit,
    isEligibleRoute,
    isConfirmedActive,
    delayMs,
    evaluateEligibility,
  ]);

  // Keep synced if notifications are enabled or disabled from /notifications
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleSync = () => {
      if (!isConfirmedActive && !isSelfConfirmingRef.current) {
        void evaluateEligibility();
      }
    };
    window.addEventListener(PUSH_STATE_UPDATED_EVENT, handleSync);
    return () => {
      window.removeEventListener(PUSH_STATE_UPDATED_EVENT, handleSync);
    };
  }, [evaluateEligibility, isConfirmedActive]);

  // Auto-hide confirmation toast after activation
  useEffect(() => {
    if (!isConfirmedActive) return;
    const timerId = window.setTimeout(() => {
      isSelfConfirmingRef.current = false;
      if (isMountedRef.current) {
        setIsVisible(false);
        setIsConfirmedActive(false);
      }
    }, 3500);
    return () => window.clearTimeout(timerId);
  }, [isConfirmedActive]);

  const handleCancel = () => {
    // Only dismiss for the current app visit; next app open re-prompts if still unactivated.
    isSelfConfirmingRef.current = false;
    setDismissedForVisit(true);
    setIsVisible(false);
    setErrorMsg(null);
  };

  const handleEnableClick = async () => {
    if (isEnabling) return;
    isSelfConfirmingRef.current = true;
    setIsEnabling(true);
    setErrorMsg(null);

    const result = await pushNotificationsService.enableBrowserNotifications(Boolean(currentUser));
    if (!isMountedRef.current) return;

    setIsEnabling(false);

    if (result.status === 'active') {
      setIsConfirmedActive(true);
      return;
    }

    isSelfConfirmingRef.current = false;

    if (result.status === 'dismissed') {
      setDismissedForVisit(true);
      setIsVisible(false);
      return;
    }

    if (result.status === 'denied') {
      setErrorMsg('Notifications are blocked in browser settings.');
      return;
    }

    if (result.status === 'ownership_conflict') {
      setErrorMsg('This browser is linked to another member account.');
      return;
    }

    if (result.status === 'vapid_unavailable') {
      setErrorMsg('Push notifications are temporarily unavailable on the server.');
      return;
    }

    setErrorMsg(result.errorMessage || 'Could not enable browser notifications right now.');
  };

  const handleOpenSettings = () => {
    setDismissedForVisit(true);
    setIsVisible(false);
    setErrorMsg(null);
    navigate('/notifications');
  };

  if (!currentUser || isAuthLoading || !isEligibleRoute || !isVisible) {
    return null;
  }

  return (
    <aside
      role={isConfirmedActive ? 'status' : 'region'}
      aria-label="Enable browser notifications"
      id="push-opt-in-toast"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:w-full md:max-w-sm z-40"
    >
      <div className="bg-white border border-[#E4E4E7] rounded-2xl shadow-lg p-4 space-y-3">
        {isConfirmedActive ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-[#18181B]">
                Browser notifications are now active.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsVisible(false);
                setIsConfirmedActive(false);
              }}
              aria-label="Close notification confirmation"
              className="min-w-[44px] min-h-[44px] -my-2 -mr-2 flex items-center justify-center rounded-xl text-[#52525B] hover:bg-[#FAF8F5] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center shrink-0 mt-0.5">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#18181B] leading-snug">
                    Enable fellowship notifications
                  </h3>
                  <p className="text-xs text-[#52525B] mt-0.5 leading-relaxed">
                    Get timely service reminders and urgent fellowship announcements on this browser.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                aria-label="Cancel notification prompt"
                id="push-opt-in-toast-close"
                className="min-w-[44px] min-h-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                id="push-opt-in-toast-error"
                className="flex items-start gap-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800"
              >
                <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              {errorMsg ? (
                <button
                  type="button"
                  onClick={handleOpenSettings}
                  id="push-opt-in-toast-manage"
                  className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Notification settings</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleEnableClick}
                  disabled={isEnabling}
                  aria-busy={isEnabling}
                  id="push-opt-in-toast-enable"
                  className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isEnabling ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Enabling...</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      <span>Enable notifications</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleCancel}
                disabled={isEnabling}
                id="push-opt-in-toast-cancel"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#E4E4E7] hover:bg-[#FAF8F5] text-xs font-semibold text-[#52525B] transition-colors cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
