/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Loader2,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  PushSubscriptionRecord,
  WebPushState,
  pushNotificationsService,
} from '../../services/push/pushNotifications.service';

interface PushNotificationSettingsProps {
  isAuthenticated: boolean;
  onStatusToast?: (message: string) => void;
}

function formatDateLabel(isoString: string | null | undefined): string {
  if (!isoString) return 'Never';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return 'Unknown';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getStatusDisplayLabel(status: string): string {
  switch (status.toLowerCase()) {
    case 'active':
      return 'Active';
    case 'disabled':
      return 'Disabled';
    case 'invalid':
      return 'Invalid (re-enable required)';
    default:
      return status || 'Unknown';
  }
}

function isMobileLabel(label: string | null): boolean {
  if (!label) return false;
  return /iphone|ipad|android|mobile/i.test(label);
}

export default function PushNotificationSettings({
  isAuthenticated,
  onStatusToast,
}: PushNotificationSettingsProps) {
  const [pushState, setPushState] = useState<WebPushState>(
    isAuthenticated ? 'default' : 'unauthenticated'
  );
  const [subscriptions, setSubscriptions] = useState<PushSubscriptionRecord[]>([]);
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(isAuthenticated);
  const [isEnabling, setIsEnabling] = useState<boolean>(false);
  const [disablingEndpoint, setDisablingEndpoint] = useState<string | null>(null);
  const [isDisablingAll, setIsDisablingAll] = useState<boolean>(false);
  const [showDisableAllConfirm, setShowDisableAllConfirm] = useState<boolean>(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackInfo, setFeedbackInfo] = useState<string | null>(null);
  const [isResettingLocal, setIsResettingLocal] = useState<boolean>(false);

  const isMountedRef = useRef(true);
  const userInitiatedOverrideRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refreshState = useCallback(
    async (preserveStickyState = false) => {
      if (!isAuthenticated) {
        if (!isMountedRef.current) return;
        setPushState('unauthenticated');
        setSubscriptions([]);
        setCurrentEndpoint(null);
        setIsInitialLoading(false);
        return;
      }

      if (!preserveStickyState) {
        setIsInitialLoading(true);
      }

      const resolved = await pushNotificationsService.resolveCurrentState(true);
      if (!isMountedRef.current) return;

      if (!preserveStickyState || !userInitiatedOverrideRef.current) {
        setPushState(resolved.state);
      }
      setSubscriptions(resolved.subscriptions);
      setCurrentEndpoint(resolved.currentEndpoint);
      setIsInitialLoading(false);
    },
    [isAuthenticated]
  );

  useEffect(() => {
    userInitiatedOverrideRef.current = false;
    setFeedbackError(null);
    setFeedbackInfo(null);
    setShowDisableAllConfirm(false);
    void refreshState(false);
  }, [isAuthenticated, refreshState]);

  const handleEnableClick = async () => {
    if (isEnabling) return;
    setIsEnabling(true);
    setFeedbackError(null);
    setFeedbackInfo(null);
    setShowDisableAllConfirm(false);
    setPushState('enabling');
    userInitiatedOverrideRef.current = true;

    const result = await pushNotificationsService.enableBrowserNotifications(isAuthenticated);
    if (!isMountedRef.current) return;

    setIsEnabling(false);
    setPushState(result.status);
    if (result.currentEndpoint !== undefined) {
      setCurrentEndpoint(result.currentEndpoint);
    }
    if (result.subscriptions) {
      setSubscriptions(result.subscriptions);
    }

    if (result.status === 'active') {
      onStatusToast?.('Browser notifications are now active on this browser.');
    } else if (
      result.errorMessage &&
      result.status !== 'ownership_conflict' &&
      result.status !== 'csrf_rejected' &&
      result.status !== 'vapid_unavailable' &&
      result.status !== 'denied'
    ) {
      setFeedbackError(result.errorMessage);
    }
  };

  const handleResetConflictedSubscription = async () => {
    if (isResettingLocal) return;
    setIsResettingLocal(true);
    setFeedbackError(null);
    setFeedbackInfo(null);

    const ok = await pushNotificationsService.unsubscribeLocalBrowserSubscription();
    if (!isMountedRef.current) return;

    setIsResettingLocal(false);
    if (ok) {
      userInitiatedOverrideRef.current = false;
      setFeedbackInfo(
        'Local browser subscription cleared. Click "Enable browser notifications" to register with this account.'
      );
      await refreshState(false);
    } else {
      setFeedbackError(
        'Could not clear the local browser subscription automatically. Reset notification permissions in your browser site settings and try again.'
      );
    }
  };

  const handleDisableEndpoint = async (endpoint: string, label?: string | null) => {
    if (disablingEndpoint || isDisablingAll) return;
    setDisablingEndpoint(endpoint);
    setFeedbackError(null);
    setFeedbackInfo(null);

    const isCurrent = Boolean(currentEndpoint && endpoint === currentEndpoint);
    const result = await pushNotificationsService.disableSingleBrowser(endpoint);
    if (!isMountedRef.current) return;

    setDisablingEndpoint(null);

    if (!result.backendDisabled) {
      setFeedbackError(
        result.errorMessage || 'Unable to disable notifications for that browser. Please try again.'
      );
      return;
    }

    userInitiatedOverrideRef.current = false;
    try {
      const updated = await pushNotificationsService.getSubscriptions();
      if (isMountedRef.current) {
        setSubscriptions(updated);
      }
    } catch {
      // Fall back to marking disabled in local view only after confirmed backend DELETE
      if (isMountedRef.current) {
        setSubscriptions((prev) =>
          prev.map((item) =>
            item.endpoint === endpoint ? { ...item, status: 'disabled' } : item
          )
        );
      }
    }

    if (!isMountedRef.current) return;

    if (isCurrent) {
      setPushState('disabled');
      if (!result.localUnsubscribed) {
        const msg =
          'Notifications disabled on the server for this browser, but the local browser subscription could not be cleared automatically.';
        setFeedbackInfo(msg);
        onStatusToast?.(msg);
      } else {
        setCurrentEndpoint(null);
        const msg = 'Browser notifications disabled for this browser.';
        setFeedbackInfo(msg);
        onStatusToast?.(msg);
      }
    } else {
      const targetName = label || 'Selected browser';
      const msg = `${targetName} was disabled on your account. Browser permission on that device is unchanged.`;
      setFeedbackInfo(msg);
      onStatusToast?.(msg);
    }
  };

  const handleConfirmDisableAll = async () => {
    if (isDisablingAll || disablingEndpoint) return;
    setIsDisablingAll(true);
    setFeedbackError(null);
    setFeedbackInfo(null);

    const result = await pushNotificationsService.disableAllBrowsers();
    if (!isMountedRef.current) return;

    setIsDisablingAll(false);

    if (!result.backendDisabled) {
      setFeedbackError(
        result.errorMessage || 'Unable to disable all browser notifications right now. Please try again.'
      );
      return;
    }

    setShowDisableAllConfirm(false);
    userInitiatedOverrideRef.current = true;
    setPushState('disabled');
    if (result.localUnsubscribed) {
      setCurrentEndpoint(null);
    }

    try {
      const updated = await pushNotificationsService.getSubscriptions();
      if (isMountedRef.current) {
        setSubscriptions(updated);
      }
    } catch {
      if (isMountedRef.current) {
        setSubscriptions([]);
      }
    }

    if (!isMountedRef.current) return;
    const msg = result.localUnsubscribed
      ? 'Notifications disabled across all registered browsers, and this browser was unsubscribed locally.'
      : 'All browsers were disabled on your account, though this browser could not complete local unsubscription.';
    setFeedbackInfo(msg);
    onStatusToast?.(msg);
  };

  const canAttemptEnable =
    isAuthenticated &&
    !isInitialLoading &&
    (pushState === 'default' ||
      pushState === 'dismissed' ||
      pushState === 'permission_granted_unregistered' ||
      pushState === 'disabled' ||
      pushState === 'registration_failed');

  const isCurrentBrowserActive = pushState === 'active' && Boolean(currentEndpoint);
  const activeCount = subscriptions.filter((s) => s.status === 'active').length;

  const renderStateBanner = () => {
    if (isInitialLoading) {
      return (
        <div
          className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]"
          id="push-status-loading"
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#5B0617] shrink-0" />
          <span>Checking browser notification status...</span>
        </div>
      );
    }

    switch (pushState) {
      case 'unauthenticated':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]"
            id="push-status-unauthenticated"
          >
            <BellOff className="w-4 h-4 text-[#52525B] shrink-0 mt-0.5" />
            <span>Sign in to manage browser notifications for your fellowship account.</span>
          </div>
        );

      case 'unsupported':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]"
            id="push-status-unsupported"
          >
            <AlertCircle className="w-4 h-4 text-[#52525B] shrink-0 mt-0.5" />
            <span>
              Browser push notifications are not supported in this browser. All in-app announcements and fellowship updates remain available below.
            </span>
          </div>
        );

      case 'ios_install_required':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B] leading-relaxed"
            id="push-status-ios-install"
          >
            <Smartphone className="w-4 h-4 text-[#5B0617] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#18181B]">Add to Home Screen required on iPhone &amp; iPad</p>
              <p className="text-[#52525B]">
                Safari requires ASF FUTA to be installed as an app before enabling push alerts. Tap the Share icon, select Add to Home Screen, then open the installed app to turn on notifications.
              </p>
            </div>
          </div>
        );

      case 'service_worker_unavailable':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950"
            id="push-status-sw-unavailable"
          >
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              The service worker is not available in this browser session, so push notifications cannot be activated right now. In-app updates continue to work normally.
            </span>
          </div>
        );

      case 'push_manager_unavailable':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950"
            id="push-status-pushmanager-unavailable"
          >
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Push messaging is unavailable in this browser environment. You can still read all announcements inside the app.
            </span>
          </div>
        );

      case 'vapid_unavailable':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950"
            id="push-status-vapid-unavailable"
          >
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Browser push notifications are currently unavailable on the server. In-app notifications remain active.
            </span>
          </div>
        );

      case 'denied':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-50/70 border border-red-200 text-xs text-red-900 leading-relaxed"
            id="push-status-denied"
          >
            <BellOff className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Notifications are blocked by your browser</p>
              <p className="text-red-800">
                Allow notifications for this site in your browser site settings, then refresh this page to enable browser alerts.
              </p>
            </div>
          </div>
        );

      case 'ownership_conflict':
        return (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-50/80 border border-red-200 text-xs text-red-950 leading-relaxed"
            id="push-status-conflict"
          >
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <div className="space-y-2 flex-1">
              <p className="font-semibold">This browser is linked to another account</p>
              <p className="text-red-800">
                This browser&apos;s push subscription already belongs to another member account, so notifications are not enabled here. Sign into the original account to disable it, or reset this browser&apos;s local subscription first.
              </p>
              <button
                type="button"
                onClick={handleResetConflictedSubscription}
                disabled={isResettingLocal}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-red-300 text-xs font-semibold text-red-800 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60"
                id="push-reset-local-btn"
              >
                {isResettingLocal ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Clearing local subscription...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reset local browser subscription</span>
                  </>
                )}
              </button>
            </div>
          </div>
        );

      case 'csrf_rejected':
        return (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-50/80 border border-red-200 text-xs text-red-950"
            id="push-status-csrf-rejected"
          >
            <ShieldAlert className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>
              Security check rejected this request origin. Please reload from the official ASF FUTA portal domain and try again.
            </span>
          </div>
        );

      case 'active':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950"
            id="push-status-active"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              Browser notifications are active on this browser for fellowship service reminders and urgent notices.
            </span>
          </div>
        );

      case 'permission_granted_unregistered':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950"
            id="push-status-granted-unregistered"
          >
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Browser permission is granted, but this browser is not registered with your account yet. Click Enable browser notifications to finish setup.
            </span>
          </div>
        );

      case 'registration_failed':
        return (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-red-50/70 border border-red-200 text-xs text-red-900"
            id="push-status-registration-failed"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>
              Browser registration did not complete, so push notifications are not active yet. You can try enabling again below.
            </span>
          </div>
        );

      case 'dismissed':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]"
            id="push-status-dismissed"
          >
            <Bell className="w-4 h-4 text-[#5B0617] shrink-0 mt-0.5" />
            <span>
              The browser notification prompt was dismissed. Click Enable browser notifications whenever you are ready to allow alerts.
            </span>
          </div>
        );

      case 'disabled':
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]"
            id="push-status-disabled"
          >
            <BellOff className="w-4 h-4 text-[#52525B] shrink-0 mt-0.5" />
            <span>
              Browser notifications are disabled for this browser. Re-enable anytime to receive push alerts here.
            </span>
          </div>
        );

      case 'enabling':
        return (
          <div
            className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B]"
            id="push-status-enabling"
          >
            <Loader2 className="w-4 h-4 animate-spin text-[#5B0617] shrink-0" />
            <span>Completing browser notification setup...</span>
          </div>
        );

      case 'default':
      default:
        return (
          <div
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#52525B]"
            id="push-status-default"
          >
            <Bell className="w-4 h-4 text-[#5B0617] shrink-0 mt-0.5" />
            <span>
              Turn on browser notifications to receive timely fellowship service reminders and urgent notices even when this tab is closed.
            </span>
          </div>
        );
    }
  };

  return (
    <section
      className="bg-white border border-[#E4E4E7] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs"
      id="browser-push-settings-section"
      aria-labelledby="browser-push-heading"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3
              id="browser-push-heading"
              className="text-sm font-bold text-[#18181B] leading-snug"
            >
              Browser Push Notifications
            </h3>
            <p className="text-xs text-[#52525B] mt-0.5">
              Service reminders and urgent fellowship alerts on your registered browsers
            </p>
          </div>
        </div>
      </div>

      {/* Authoritative Status Banner */}
      {renderStateBanner()}

      {/* Error / Info Feedback Banners */}
      {feedbackError && (
        <div
          role="alert"
          className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800"
          id="push-feedback-error"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{feedbackError}</span>
        </div>
      )}

      {feedbackInfo && (
        <div
          role="status"
          className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs text-[#18181B]"
          id="push-feedback-info"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <span>{feedbackInfo}</span>
        </div>
      )}

      {/* Primary Action Controls */}
      {isAuthenticated && (
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
          {(canAttemptEnable || pushState === 'enabling') && (
            <button
              type="button"
              onClick={handleEnableClick}
              disabled={isEnabling}
              aria-busy={isEnabling}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              id="enable-browser-notifications-btn"
            >
              {isEnabling ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enabling...</span>
                </>
              ) : (
                <>
                  <Bell className="w-4 h-4" />
                  <span>Enable browser notifications</span>
                </>
              )}
            </button>
          )}

          {isCurrentBrowserActive && currentEndpoint && (
            <button
              type="button"
              onClick={() => handleDisableEndpoint(currentEndpoint, 'This browser')}
              disabled={disablingEndpoint === currentEndpoint || isDisablingAll}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E4E4E7] hover:bg-[#FAF8F5] text-[#18181B] text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              id="disable-current-browser-btn"
            >
              {disablingEndpoint === currentEndpoint ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Disabling...</span>
                </>
              ) : (
                <>
                  <BellOff className="w-4 h-4 text-[#52525B]" />
                  <span>Disable on this browser</span>
                </>
              )}
            </button>
          )}

          {subscriptions.length > 0 && !showDisableAllConfirm && (
            <button
              type="button"
              onClick={() => {
                setFeedbackError(null);
                setShowDisableAllConfirm(true);
              }}
              disabled={Boolean(disablingEndpoint) || isDisablingAll}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-red-200 hover:bg-red-50 text-red-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 sm:ml-auto"
              id="disable-all-browsers-btn"
            >
              <Trash2 className="w-4 h-4" />
              <span>Disable all browsers</span>
            </button>
          )}
        </div>
      )}

      {/* Inline Disable-All Confirmation Panel */}
      {showDisableAllConfirm && (
        <div
          role="region"
          aria-label="Confirm disabling all browsers"
          className="p-3.5 rounded-xl bg-red-50/70 border border-red-200 space-y-3"
          id="disable-all-confirm-panel"
        >
          <div className="space-y-1">
            <p className="text-xs font-bold text-red-950">
              Disable notifications across all registered browsers?
            </p>
            <p className="text-xs text-red-900 leading-relaxed">
              This disables push notifications for all browsers linked to your account on the server. Other devices&apos; browser permissions are not changed remotely; only this browser will be unsubscribed locally.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => setShowDisableAllConfirm(false)}
              disabled={isDisablingAll}
              className="min-h-[44px] flex-1 px-3.5 py-2 rounded-lg bg-white border border-[#E4E4E7] text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F5] transition-colors cursor-pointer disabled:opacity-60"
              id="cancel-disable-all-btn"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDisableAll}
              disabled={isDisablingAll}
              aria-busy={isDisablingAll}
              className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              id="confirm-disable-all-btn"
            >
              {isDisablingAll ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Disabling all...</span>
                </>
              ) : (
                <span>Confirm disable all</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Registered Browsers List */}
      {isAuthenticated && !isInitialLoading && (
        <div className="pt-2 border-t border-[#E4E4E7] space-y-2.5" id="registered-browsers-section">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
              Registered Browsers
            </h4>
            <span className="text-xs font-medium text-[#52525B] tabular-nums">
              {activeCount} active
            </span>
          </div>

          {subscriptions.length === 0 ? (
            <p
              className="text-xs text-[#52525B] py-2"
              id="registered-browsers-empty"
            >
              No browsers are currently registered for push notifications.
            </p>
          ) : (
            <ul
              className="border border-[#E4E4E7] rounded-xl divide-y divide-[#E4E4E7] overflow-hidden"
              id="registered-browsers-list"
            >
              {subscriptions.map((sub) => {
                const isCurrent = Boolean(currentEndpoint && sub.endpoint === currentEndpoint);
                const isActive = sub.status.toLowerCase() === 'active';
                const DeviceIcon = isMobileLabel(sub.deviceLabel) ? Smartphone : Monitor;
                const statusColor = isActive
                  ? 'text-emerald-700'
                  : sub.status.toLowerCase() === 'invalid'
                  ? 'text-amber-700'
                  : 'text-[#52525B]';

                return (
                  <li
                    key={sub.id || sub.endpoint}
                    className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white"
                    data-subscription-id={sub.id}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#E4E4E7] text-[#5B0617] flex items-center justify-center shrink-0 mt-0.5">
                        <DeviceIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs sm:text-sm font-semibold text-[#18181B] break-words">
                            {sub.deviceLabel || 'Unnamed browser'}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] font-semibold text-[#5B0617]">
                              (This browser)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#52525B] tabular-nums">
                          <span className={`font-semibold ${statusColor}`}>
                            {getStatusDisplayLabel(sub.status)}
                          </span>
                          <span>Added {formatDateLabel(sub.createdAt)}</span>
                          <span>
                            Last delivered: {formatDateLabel(sub.lastSuccessfulDeliveryAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {isActive && (
                      <button
                        type="button"
                        onClick={() => handleDisableEndpoint(sub.endpoint, sub.deviceLabel)}
                        disabled={disablingEndpoint === sub.endpoint || isDisablingAll}
                        className="min-h-[44px] px-3 py-2 rounded-lg border border-[#E4E4E7] hover:border-red-200 hover:bg-red-50 hover:text-red-700 text-xs font-semibold text-[#18181B] transition-colors shrink-0 cursor-pointer disabled:opacity-60 self-start sm:self-center"
                        aria-label={`Disable notifications for ${sub.deviceLabel || 'Unnamed browser'}`}
                      >
                        {disablingEndpoint === sub.endpoint ? 'Disabling...' : 'Disable'}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
