/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AdminContextType } from './AdminLayout';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Search,
  RefreshCw,
  Download,
  Lock,
  ArrowRight,
  ArrowLeft,
  Info,
  XCircle,
  Check,
  Sparkles,
  Building2,
  User,
  Award,
  Repeat,
  Users,
  UserX,
} from 'lucide-react';
import {
  handoverService,
  HandoverRecord,
  HandoverValidationErrorItem,
  HandoverResolutionRow,
  HANDOVER_CSV_HEADER_LINE,
  HANDOVER_CSV_TEMPLATE,
  MAX_HANDOVER_CSV_DATA_ROWS,
  validateHandoverCsvHeaders,
  countHandoverCsvDataRows,
  validateHandoverCsvRowLimit,
  extractHandoverValidationErrors,
  extractHandoverFrom422Error,
  hasUnresolvedHandoverRows,
  isHandoverDraft,
  isHandoverValidated,
  isHandoverApproved,
  isHandoverPublished,
  isHandoverInvalid,
} from '../../services/handover/handover.service';
import {
  CANONICAL_EXECUTIVE_OFFICES,
  CANONICAL_SUBGROUPS,
} from '../../services/president/president.service';
import { ApiError } from '../../services/api/types';

function formatMemberCriteria(row: {
  name?: string;
  academicLevel?: string;
  subgroup?: string;
}): string {
  return [row.name, row.academicLevel, row.subgroup]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(' · ');
}

function formatLevelAndSubgroup(row: {
  academicLevel?: string;
  subgroup?: string;
}): string {
  return [row.academicLevel, row.subgroup]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(' · ');
}

export const AdminHandover: React.FC = () => {
  const navigate = useNavigate();
  const context = useOutletContext<AdminContextType | undefined>();
  const activeRole = context?.activeRole ?? 'President / Executive';
  const isPresidentAuthority = activeRole === 'President / Executive';

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [csvRawText, setCsvRawText] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);

  // Lookup by ID state
  const [lookupId, setLookupId] = useState<string>('');
  const [isLoadingHandover, setIsLoadingHandover] = useState(false);

  // Active Handover Record from backend
  const [handover, setHandover] = useState<HandoverRecord | null>(null);
  const [standaloneValidationErrors, setStandaloneValidationErrors] = useState<
    HandoverValidationErrorItem[]
  >([]);

  // Lifecycle mutation state
  const [isApproving, setIsApproving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Feedback messages
  const [errorBanner, setErrorBanner] = useState<{
    title: string;
    message: string;
    isForbidden?: boolean;
  } | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [showOfficesReference, setShowOfficesReference] = useState(false);

  const csvDataRowCount = countHandoverCsvDataRows(csvRawText);
  const isOverRowLimit = csvDataRowCount > MAX_HANDOVER_CSV_DATA_ROWS;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setErrorBanner(null);
    setActionSuccess(null);
    setStandaloneValidationErrors([]);

    try {
      const text = await file.text();
      setCsvRawText(text);
    } catch {
      setCsvRawText('');
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([HANDOVER_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'asf_executive_handover_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const extractApiError = (err: unknown, fallbackTitle: string) => {
    const apiErr = err as ApiError;
    if (apiErr?.statusCode === 401 || apiErr?.statusCode === 403) {
      return {
        title:
          apiErr.statusCode === 401
            ? 'Authentication Required (HTTP 401)'
            : 'President Authorization Required (HTTP 403)',
        message:
          apiErr.message ||
          'Only an authenticated President account can perform Executive Handover operations.',
        isForbidden: true,
      };
    }

    const rawMessage =
      err instanceof Error
        ? err.message
        : apiErr?.message || 'An unexpected backend error occurred.';

    if (apiErr?.statusCode === 409) {
      return {
        title: `${fallbackTitle} (HTTP 409 Conflict)`,
        message: rawMessage,
        isForbidden: false,
      };
    }

    return {
      title: fallbackTitle,
      message: rawMessage,
      isForbidden: false,
    };
  };

  const handleUploadAndValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPresidentAuthority) return;

    if (!selectedFile && !csvRawText.trim()) {
      setErrorBanner({
        title: 'CSV Input Required',
        message:
          'Please select a CSV file or enter CSV content with columns: name, academicLevel, subgroup, office',
      });
      return;
    }

    let textToInspect = csvRawText;
    if (!textToInspect.trim() && selectedFile && typeof selectedFile.text === 'function') {
      try {
        textToInspect = await selectedFile.text();
      } catch {
        textToInspect = '';
      }
    }

    if (textToInspect.trim()) {
      const headerValidation = validateHandoverCsvHeaders(textToInspect);
      if (!headerValidation.valid) {
        setHandover(null);
        setStandaloneValidationErrors([]);
        setErrorBanner({
          title: 'Invalid CSV format.',
          message: 'Expected columns:\nname, academicLevel, subgroup, office',
          isForbidden: false,
        });
        return;
      }

      const rowLimitValidation = validateHandoverCsvRowLimit(textToInspect);
      if (!rowLimitValidation.valid) {
        setHandover(null);
        setStandaloneValidationErrors([]);
        setErrorBanner({
          title: 'Maximum Row Limit Exceeded',
          message:
            rowLimitValidation.message ||
            `Maximum ${MAX_HANDOVER_CSV_DATA_ROWS} data rows allowed.`,
          isForbidden: false,
        });
        return;
      }
    }

    setIsUploading(true);
    setErrorBanner(null);
    setActionSuccess(null);
    setStandaloneValidationErrors([]);

    try {
      const payload = selectedFile || csvRawText;
      const result = await handoverService.uploadHandover(payload);
      setHandover(result);
      if (result.id) {
        setLookupId(result.id);
      }

      const hasUnresolved = hasUnresolvedHandoverRows(result);
      if (
        isHandoverDraft(result.status) ||
        isHandoverInvalid(result.status) ||
        hasUnresolved
      ) {
        setErrorBanner({
          title: 'Handover Remains in Draft - Resolution or Validation Issues Found',
          message:
            'A handover submission is Validated only when every row resolves to an active member (VALID) and every office is recognized. Review the rows and validation errors below, correct the CSV, and upload again.',
        });
      } else {
        setActionSuccess(
          `Handover #${result.id || 'record'} uploaded and validated by the backend. Every row resolved to a unique active member. Review the resolved slate below before approving.`
        );
      }
    } catch (err: any) {
      const draftFrom422 = extractHandoverFrom422Error(err);
      if (draftFrom422) {
        setHandover(draftFrom422);
        if (draftFrom422.id) {
          setLookupId(draftFrom422.id);
        }
        setErrorBanner({
          title: 'Handover Remains in Draft - Resolution or Validation Issues Found',
          message:
            err?.message && !/^API Error 422/i.test(err.message)
              ? err.message
              : 'A handover submission is Validated only when every row resolves to an active member (VALID) and every office is recognized. Review the rows and validation errors below, correct the CSV, and upload again.',
        });
        return;
      }

      setHandover(null);
      const extractedErrors = extractHandoverValidationErrors(err);
      if (extractedErrors.length > 0) {
        setStandaloneValidationErrors(extractedErrors);
      }
      setErrorBanner(extractApiError(err, 'Handover Upload & Validation Failed'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleInspectById = async (idToFetch?: string, preserveBanners = false) => {
    const targetId = (idToFetch ?? lookupId).trim();
    if (!targetId) {
      setErrorBanner({
        title: 'Handover ID Required',
        message: 'Enter a valid Handover ID to inspect its resolution state and assignments.',
      });
      return;
    }

    setIsLoadingHandover(true);
    if (!preserveBanners) {
      setErrorBanner(null);
      setActionSuccess(null);
      setStandaloneValidationErrors([]);
    }

    try {
      const record = await handoverService.getHandoverById(targetId);
      setHandover(record);
      setLookupId(record.id || targetId);
    } catch (err) {
      if (!preserveBanners) {
        setErrorBanner(extractApiError(err, 'Failed to Load Handover Record'));
      }
    } finally {
      setIsLoadingHandover(false);
    }
  };

  const hasUnresolvedRows = hasUnresolvedHandoverRows(handover);

  const canApprove =
    isPresidentAuthority &&
    Boolean(handover?.id) &&
    isHandoverValidated(handover?.status) &&
    !hasUnresolvedRows;

  const canPublish =
    isPresidentAuthority &&
    Boolean(handover?.id) &&
    isHandoverApproved(handover?.status) &&
    !hasUnresolvedRows;

  const handleApproveHandover = async () => {
    if (!handover?.id || !canApprove) return;

    setIsApproving(true);
    setErrorBanner(null);
    setActionSuccess(null);

    try {
      const updated = await handoverService.approveHandover(handover.id);
      setHandover(updated);
      setActionSuccess(
        `Executive Handover #${updated.id || handover.id} has been officially Approved. You may now Publish the handover to execute the transition.`
      );
    } catch (err: any) {
      const extractedErrors = extractHandoverValidationErrors(err);
      if (extractedErrors.length > 0) {
        setStandaloneValidationErrors(extractedErrors);
      }
      setErrorBanner(extractApiError(err, 'Handover Approval Failed'));
      if (err?.statusCode === 409 && handover.id) {
        await handleInspectById(handover.id, true);
      }
    } finally {
      setIsApproving(false);
    }
  };

  const handlePublishHandover = async () => {
    if (!handover?.id || !canPublish) return;

    setIsPublishing(true);
    setErrorBanner(null);
    setActionSuccess(null);

    try {
      const updated = await handoverService.publishHandover(handover.id);
      setHandover(updated);
      setActionSuccess(
        `Executive Handover #${updated.id || handover.id} Published! The backend has executed the executive office transition.`
      );
    } catch (err: any) {
      const extractedErrors = extractHandoverValidationErrors(err);
      if (extractedErrors.length > 0) {
        setStandaloneValidationErrors(extractedErrors);
      }
      setErrorBanner(extractApiError(err, 'Handover Publication Failed'));
      if (err?.statusCode === 409 && handover.id) {
        await handleInspectById(handover.id, true);
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    if (isHandoverPublished(status)) {
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
    if (isHandoverApproved(status)) {
      return 'bg-blue-100 text-blue-800 border-blue-300';
    }
    if (isHandoverValidated(status) && !hasUnresolvedRows) {
      return 'bg-amber-100 text-amber-800 border-amber-300';
    }
    if (isHandoverDraft(status) || isHandoverInvalid(status) || hasUnresolvedRows) {
      return 'bg-red-100 text-red-800 border-red-300';
    }
    return 'bg-stone-100 text-stone-700 border-stone-300';
  };

  const displayRows: HandoverResolutionRow[] = handover?.rows ?? [];

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12" id="executive-handover-view">
      {/* Header */}
      <div className="bg-white rounded-[2rem] p-8 border border-stone-200/80 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-stone-500 mb-2 font-medium">
              <button
                type="button"
                onClick={() => navigate('/admin/dashboard')}
                className="hover:text-[#5B0617] flex items-center gap-1"
              >
                <ArrowLeft size={14} />
                <span>Presidential Portal</span>
              </button>
              <span>/</span>
              <span className="text-[#5B0617] font-semibold">Executive Handover</span>
            </div>

            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#1C1917] text-white text-[10px] font-bold uppercase tracking-widest mb-3">
              <Repeat size={12} className="text-[#E11D48]" />
              Presidential Executive Transition
            </div>
            <h1 className="font-serif text-3xl text-[#1C1917]">
              Executive Handover & Tenure Transition
            </h1>
            <p className="text-sm text-stone-500 mt-1 max-w-2xl">
              Enter each incoming executive&apos;s name, academic level, subgroup, and executive office (maximum {MAX_HANDOVER_CSV_DATA_ROWS} data rows). The backend resolves members automatically and validates the incoming slate before approval and publication.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-[#1C1917] transition-colors"
            >
              <Download size={15} className="text-[#E11D48]" />
              Download CSV Template
            </button>
            <button
              type="button"
              onClick={() => setShowOfficesReference((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 transition-colors"
            >
              <Info size={15} className="text-stone-500" />
              {showOfficesReference
                ? 'Hide Canonical Reference'
                : `View Offices & Subgroups (${CANONICAL_EXECUTIVE_OFFICES.length})`}
            </button>
          </div>
        </div>

        {/* Lifecycle Stepper */}
        <div className="mt-8 pt-6 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            {
              step: '1',
              title: 'Upload & Validate',
              endpoint: 'POST /api/president/handovers',
              active:
                !handover ||
                isHandoverDraft(handover.status) ||
                isHandoverInvalid(handover.status) ||
                hasUnresolvedRows,
              done:
                Boolean(handover) &&
                !hasUnresolvedRows &&
                (isHandoverValidated(handover?.status) ||
                  isHandoverApproved(handover?.status) ||
                  isHandoverPublished(handover?.status)),
            },
            {
              step: '2',
              title: 'Review Resolution',
              endpoint: 'GET /api/president/handovers/:id',
              active: isHandoverValidated(handover?.status) && !hasUnresolvedRows,
              done:
                Boolean(handover) &&
                !hasUnresolvedRows &&
                (isHandoverValidated(handover?.status) ||
                  isHandoverApproved(handover?.status) ||
                  isHandoverPublished(handover?.status)),
            },
            {
              step: '3',
              title: 'Approve Handover',
              endpoint: 'POST /api/president/handovers/:id/approve',
              active: isHandoverValidated(handover?.status) && !hasUnresolvedRows,
              done:
                Boolean(handover) &&
                (isHandoverApproved(handover?.status) ||
                  isHandoverPublished(handover?.status)),
            },
            {
              step: '4',
              title: 'Publish Transition',
              endpoint: 'POST /api/president/handovers/:id/publish',
              active: isHandoverApproved(handover?.status),
              done: isHandoverPublished(handover?.status),
            },
          ].map((item) => (
            <div
              key={item.step}
              className={`p-4 rounded-2xl border transition-all ${
                item.done
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : item.active
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-stone-50 border-stone-200/70 text-stone-500'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    item.done
                      ? 'text-emerald-700'
                      : item.active
                      ? 'text-amber-400'
                      : 'text-stone-400'
                  }`}
                >
                  Step {item.step}
                </span>
                {item.done && <CheckCircle2 size={15} className="text-emerald-600" />}
              </div>
              <p
                className={`text-sm font-bold ${
                  item.done
                    ? 'text-emerald-950'
                    : item.active
                    ? 'text-white'
                    : 'text-stone-700'
                }`}
              >
                {item.title}
              </p>
              <p
                className={`text-[11px] font-mono mt-1 truncate ${
                  item.done
                    ? 'text-emerald-700'
                    : item.active
                    ? 'text-stone-300'
                    : 'text-stone-400'
                }`}
              >
                {item.endpoint}
              </p>
            </div>
          ))}
        </div>

        {/* Canonical Subgroups & Executive Offices Reference Drawer */}
        {showOfficesReference && (
          <div className="mt-6 p-6 rounded-2xl bg-stone-50 border border-stone-200 space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#1C1917]">
                  CSV Columns & Canonical Values
                </h3>
                <span className="text-[11px] font-mono bg-white px-2.5 py-1 rounded-lg border border-stone-200 text-stone-700">
                  CSV Header: {HANDOVER_CSV_HEADER_LINE}
                </span>
              </div>
              <p className="text-xs text-stone-600">
                Provide each incoming executive&apos;s <code className="font-mono font-bold text-[#1C1917]">name</code>, <code className="font-mono font-bold text-[#1C1917]">academicLevel</code>, <code className="font-mono font-bold text-[#1C1917]">subgroup</code>, and human-readable <code className="font-mono font-bold text-[#1C1917]">office</code> name. Internal database IDs are never required.
              </p>
            </div>

            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-2.5">
                Canonical Subgroups ({CANONICAL_SUBGROUPS.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {CANONICAL_SUBGROUPS.map((subgroup) => (
                  <span
                    key={subgroup}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200/80 text-xs font-semibold text-[#1C1917]"
                  >
                    <Users size={12} className="text-[#5B0617] shrink-0" />
                    {subgroup}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-widest text-stone-500 mb-2.5">
                Canonical Executive Offices ({CANONICAL_EXECUTIVE_OFFICES.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {CANONICAL_EXECUTIVE_OFFICES.map((office) => (
                  <div
                    key={office}
                    className="px-3 py-2 rounded-xl bg-white border border-stone-200/80 text-xs font-medium text-[#1C1917] flex items-center gap-1.5"
                  >
                    <Award size={12} className="text-[#E11D48] shrink-0" />
                    <span className="truncate font-semibold" title={office}>
                      {office}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Non-President Notice */}
      {!isPresidentAuthority && (
        <div
          role="alert"
          className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3 text-xs"
        >
          <AlertTriangle size={18} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">President Authorization Required</p>
            <p className="mt-0.5">
              Uploading, approving, and publishing an Executive Handover requires explicit President authority. Technical Head or other offices cannot substitute for Presidential sign-off.
            </p>
          </div>
        </div>
      )}

      {/* Feedback Banners */}
      {errorBanner && (
        <div
          role="alert"
          className={`p-6 rounded-2xl border flex items-start gap-4 ${
            errorBanner.isForbidden
              ? 'bg-red-950 text-white border-red-800'
              : 'bg-red-50 text-red-950 border-red-200'
          }`}
          id="handover-error-banner"
        >
          <AlertTriangle
            size={22}
            className={
              errorBanner.isForbidden
                ? 'text-red-400 shrink-0 mt-0.5'
                : 'text-red-600 shrink-0 mt-0.5'
            }
          />
          <div className="flex-1">
            <h3 className="text-sm font-bold">{errorBanner.title}</h3>
            <p
              className={`text-xs mt-1 leading-relaxed whitespace-pre-line ${
                errorBanner.isForbidden ? 'text-red-200' : 'text-red-800'
              }`}
            >
              {errorBanner.message}
            </p>
          </div>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3"
          id="handover-success-banner"
        >
          <CheckCircle2 size={20} className="text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs font-medium leading-relaxed">{actionSuccess}</div>
        </div>
      )}

      {/* Standalone Backend Validation Errors (displayed exactly as received without parsing) */}
      {!handover && standaloneValidationErrors.length > 0 && (
        <div
          className="rounded-2xl border border-red-200 bg-red-50/50 overflow-hidden"
          data-testid="handover-standalone-validation-errors"
        >
          <div className="px-6 py-4 bg-red-100/80 border-b border-red-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <XCircle size={18} className="text-red-600" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-red-950">
                Backend CSV Validation Errors ({standaloneValidationErrors.length})
              </h3>
            </div>
            <span className="text-xs text-red-800 font-medium">
              Correct the CSV and upload again
            </span>
          </div>
          <ul className="divide-y divide-red-200/50 text-xs text-red-950">
            {standaloneValidationErrors.map((errItem, idx) => (
              <li key={idx} className="py-3.5 px-6 font-medium whitespace-pre-line">
                {errItem.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Upload & Inspect Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Step 1: Upload Handover CSV */}
        <div className="lg:col-span-7 bg-white rounded-[2rem] p-8 border border-stone-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#E11D48]">
                  Step 1 • Upload & Validate
                </span>
                <h2 className="font-serif text-xl text-[#1C1917] mt-0.5">
                  Submit Executive Handover CSV
                </h2>
              </div>
              <div className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-[#1C1917]">
                <Upload size={18} />
              </div>
            </div>

            <form onSubmit={handleUploadAndValidate} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-2">
                  Handover CSV File (
                  <code className="text-[#E11D48]">{HANDOVER_CSV_HEADER_LINE}</code>)
                </label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-200 hover:border-[#1C1917] rounded-2xl p-6 text-center cursor-pointer transition-colors bg-stone-50/50"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileChange}
                    className="hidden"
                    data-testid="handover-csv-input"
                  />
                  <FileText size={28} className="mx-auto text-stone-400 mb-2" />
                  {selectedFile ? (
                    <div>
                      <p className="text-sm font-bold text-[#1C1917]">{selectedFile.name}</p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {(selectedFile.size / 1024).toFixed(1)} KB • Click to replace file
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-bold text-[#1C1917]">
                        Click to select CSV file
                      </p>
                      <p className="text-xs text-stone-500 mt-1">
                        Columns must be{' '}
                        <span className="font-mono font-semibold text-[#1C1917]">
                          {HANDOVER_CSV_HEADER_LINE}
                        </span>{' '}
                        - maximum {MAX_HANDOVER_CSV_DATA_ROWS} data rows.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                    CSV Content (Resolved by Backend)
                  </label>
                  <span
                    className={`text-[11px] font-mono ${
                      isOverRowLimit ? 'text-red-600 font-bold' : 'text-stone-400'
                    }`}
                    data-testid="handover-row-count-indicator"
                  >
                    {csvDataRowCount} / {MAX_HANDOVER_CSV_DATA_ROWS} data rows
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={csvRawText}
                  onChange={(e) => {
                    setCsvRawText(e.target.value);
                    if (selectedFile) {
                      setSelectedFile(null);
                    }
                  }}
                  placeholder={HANDOVER_CSV_TEMPLATE}
                  className={`w-full px-4 py-3 rounded-xl border font-mono text-xs text-stone-800 focus:outline-none ${
                    isOverRowLimit
                      ? 'border-red-400 focus:border-red-600 bg-red-50/20'
                      : 'border-stone-200 focus:border-[#1C1917]'
                  }`}
                  id="handover-csv-textarea"
                />
                {isOverRowLimit && (
                  <p
                    className="mt-2 text-xs text-red-700 font-medium flex items-center gap-1.5"
                    data-testid="handover-row-limit-warning"
                  >
                    <AlertTriangle size={14} className="text-red-600 shrink-0" />
                    <span>
                      Maximum {MAX_HANDOVER_CSV_DATA_ROWS} data rows allowed. Your CSV currently contains {csvDataRowCount} data rows.
                    </span>
                  </p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <p className="text-[11px] text-stone-500">
                  Uploading resolves members and validates offices via{' '}
                  <code className="font-mono">POST /api/president/handovers</code>. It will{' '}
                  <strong>not</strong> publish changes until you explicitly approve and publish.
                </p>
                <button
                  type="submit"
                  disabled={
                    !isPresidentAuthority ||
                    isUploading ||
                    (!selectedFile && !csvRawText.trim())
                  }
                  className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1C1917] hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition-colors"
                  id="upload-handover-btn"
                >
                  {isUploading ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      Validating...
                    </>
                  ) : (
                    <>
                      <Upload size={15} />
                      Upload & Validate
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Step 2: Inspect Existing Handover & Resolution Rules */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-[2rem] p-8 border border-stone-200/80 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-widest text-stone-500">
              Step 2 • Inspect Handover Record
            </span>
            <h2 className="font-serif text-xl text-[#1C1917] mt-0.5 mb-4">
              Load Handover by ID
            </h2>
            <p className="text-xs text-stone-500 mb-4">
              Retrieve an existing handover record from{' '}
              <code className="font-mono text-stone-700">GET /api/president/handovers/:id</code>{' '}
              to inspect its status, validation errors, or complete approval and publication.
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="text"
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                  placeholder="Enter Handover ID..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#1C1917]"
                  id="handover-lookup-id-input"
                />
              </div>
              <button
                type="button"
                onClick={() => handleInspectById()}
                disabled={isLoadingHandover || !lookupId.trim()}
                className="px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                id="inspect-handover-btn"
              >
                {isLoadingHandover ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <ArrowRight size={14} />
                )}
                Inspect
              </button>
            </div>
          </div>

          {/* Backend Resolution & Publication Authority Notice */}
          <div className="bg-[#1C1917] text-white rounded-[2rem] p-8 shadow-sm">
            <div className="flex items-center gap-2.5 mb-4">
              <Lock size={16} className="text-[#E11D48]" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-300">
                Authoritative Handover Resolution Rules
              </h3>
            </div>
            <ul className="space-y-2.5 text-xs text-stone-300 leading-relaxed">
              <li className="flex items-start gap-2">
                <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Human-Readable CSV (<code className="text-amber-300 font-mono">{HANDOVER_CSV_HEADER_LINE}</code>):</strong>{' '}
                  Enter each incoming executive&apos;s name, academic level, canonical subgroup, and human-readable executive office name (up to {MAX_HANDOVER_CSV_DATA_ROWS} rows). The backend resolves member identity automatically.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Strict Resolution Outcomes:</strong> Each row resolves as{' '}
                  <code className="text-emerald-400 font-mono">VALID</code>,{' '}
                  <code className="text-amber-300 font-mono">AMBIGUOUS</code>,{' '}
                  <code className="text-red-400 font-mono">NOT_FOUND</code>, or{' '}
                  <code className="text-orange-300 font-mono">INACTIVE</code>. Only when every row is <code className="text-emerald-400 font-mono">VALID</code> does the handover become <code className="text-amber-300 font-mono">Validated</code>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Atomic Tenure Transition:</strong> Once{' '}
                  <code className="text-amber-300 font-mono">Approved</code> and{' '}
                  <code className="text-amber-300 font-mono">Published</code>, the backend re-verifies active member status and transitions all executive offices transactionally.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Active Handover Inspection & Lifecycle Controls */}
      {handover && (
        <div
          className="bg-white rounded-[2rem] p-8 border border-stone-200/80 shadow-sm space-y-8"
          id="handover-detail-panel"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-stone-100">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold border ${getStatusBadgeStyle(
                    handover.status
                  )}`}
                  data-testid="handover-status-badge"
                >
                  {isHandoverDraft(handover.status) ||
                  isHandoverInvalid(handover.status) ||
                  hasUnresolvedRows ? (
                    <AlertTriangle size={14} />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  {hasUnresolvedRows && isHandoverValidated(handover.status)
                    ? 'Draft'
                    : handover.status}
                </span>
                {handover.id && (
                  <span className="text-xs font-mono text-stone-500 bg-stone-100 px-3 py-1 rounded-lg">
                    Record: {handover.id}
                  </span>
                )}
                {handover.academicSessionId && (
                  <span className="text-xs font-bold text-stone-700 bg-stone-100 px-3 py-1 rounded-lg">
                    Session: {handover.academicSessionId}
                  </span>
                )}
              </div>
              <h2 className="font-serif text-2xl text-[#1C1917]">
                Handover Resolution & Lifecycle Control
              </h2>
              <div className="flex flex-wrap gap-4 text-xs text-stone-500 mt-1">
                {handover.createdAt && (
                  <span>Uploaded: {new Date(handover.createdAt).toLocaleString()}</span>
                )}
                {handover.approvedAt && (
                  <span>Approved: {new Date(handover.approvedAt).toLocaleString()}</span>
                )}
                {handover.publishedAt && (
                  <span>Published: {new Date(handover.publishedAt).toLocaleString()}</span>
                )}
              </div>
            </div>

            {/* Step 3 & Step 4 Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              {handover.id && (
                <button
                  type="button"
                  onClick={() => handleInspectById(handover.id)}
                  disabled={isLoadingHandover}
                  className="px-4 py-2.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-700 inline-flex items-center gap-1.5"
                >
                  <RefreshCw size={14} className={isLoadingHandover ? 'animate-spin' : ''} />
                  Refresh State
                </button>
              )}

              <button
                type="button"
                onClick={handleApproveHandover}
                disabled={!canApprove || isApproving || isPublishing}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-stone-200 disabled:text-stone-400 text-white text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
                id="approve-handover-btn"
              >
                {isApproving ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Approving...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={15} />
                    Approve Handover
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handlePublishHandover}
                disabled={!canPublish || isPublishing || isApproving}
                className="px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-rose-700 disabled:bg-stone-200 disabled:text-stone-400 text-white text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
                id="publish-handover-btn"
              >
                {isPublishing ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    Publish Handover
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Backend Validation Errors Section (displayed directly without parsing) */}
          {handover.validationErrors.length > 0 && (
            <div
              className="rounded-2xl border border-red-200 bg-red-50/50 overflow-hidden"
              data-testid="handover-validation-errors"
            >
              <div className="px-6 py-4 bg-red-100/80 border-b border-red-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <XCircle size={18} className="text-red-600" />
                  <h3 className="text-xs font-bold uppercase tracking-widest text-red-950">
                    Backend Validation Errors ({handover.validationErrors.length})
                  </h3>
                </div>
                <span className="text-xs text-red-800 font-medium">
                  Remain in Draft until all validation errors are resolved
                </span>
              </div>
              <ul className="divide-y divide-red-200/50 text-xs text-red-950">
                {handover.validationErrors.map((errItem, idx) => (
                  <li key={idx} className="py-3.5 px-6 font-medium whitespace-pre-line">
                    {errItem.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Resolution Results / Incoming Executive Slate */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-500">
                Member Resolution & Incoming Executive Slate ({displayRows.length})
              </h3>
              {canApprove && (
                <span className="text-xs text-amber-700 font-medium">
                  Validated • Ready for Presidential Approval
                </span>
              )}
              {(isHandoverDraft(handover.status) || hasUnresolvedRows) && (
                <span className="text-xs text-red-700 font-medium">
                  Draft • Resolve all unmatched, ambiguous, or inactive rows in the CSV and upload again
                </span>
              )}
              {isHandoverApproved(handover.status) && !hasUnresolvedRows && (
                <span className="text-xs text-blue-700 font-medium">
                  Approved • Ready to Publish
                </span>
              )}
              {isHandoverPublished(handover.status) && (
                <span className="text-xs text-emerald-700 font-bold">
                  Published & Active
                </span>
              )}
            </div>

            {displayRows.length === 0 ? (
              <div
                className="p-8 rounded-2xl bg-stone-50 border border-stone-200/60 text-center text-xs text-stone-600 space-y-1"
                data-testid="handover-no-rows-notice"
              >
                <p className="font-semibold text-stone-700">
                  Per-row resolution details are not included in reloaded handover records.
                </p>
                <p className="text-stone-500">
                  Current status (<span className="font-mono font-semibold">{handover.status}</span>) and any validation errors are shown above. Upload a CSV to view row-by-row resolution details.
                </p>
              </div>
            ) : (
              <div className="space-y-4" data-testid="handover-resolution-rows">
                {displayRows.map((row, idx) => {
                  const levelAndSubgroup = formatLevelAndSubgroup(row);
                  const criteriaSummary = formatMemberCriteria(row);

                  if (row.result === 'NOT_FOUND') {
                    return (
                      <div
                        key={`${row.office}-${row.name}-${idx}`}
                        className="p-5 rounded-2xl border border-red-200 bg-red-50/60 space-y-2.5"
                        data-testid={`handover-row-not-found-${idx}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-100 text-red-800 border border-red-300 text-xs font-bold">
                            <XCircle size={14} className="text-red-600 shrink-0" />
                            <span>NOT_FOUND</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                            <Award size={14} className="text-[#E11D48] shrink-0" />
                            <span>{row.office || '-'}</span>
                          </span>
                        </div>

                        <div className="text-xs text-red-950 space-y-1">
                          <p className="font-semibold">No existing member matches:</p>
                          <p className="font-bold text-sm text-[#1C1917]">{criteriaSummary}</p>
                        </div>

                        <p className="text-xs text-red-800">
                          Please verify the member&apos;s name, academic level, and canonical subgroup in your CSV and upload again.
                        </p>
                      </div>
                    );
                  }

                  if (row.result === 'INACTIVE') {
                    return (
                      <div
                        key={`${row.office}-${row.name}-${idx}`}
                        className="p-5 rounded-2xl border border-orange-300 bg-orange-50/60 space-y-2.5"
                        data-testid={`handover-row-inactive-${idx}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-100 text-orange-900 border border-orange-300 text-xs font-bold">
                            <UserX size={14} className="text-orange-700 shrink-0" />
                            <span>INACTIVE</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                            <Award size={14} className="text-[#E11D48] shrink-0" />
                            <span>{row.office || '-'}</span>
                          </span>
                        </div>

                        <div className="text-xs text-orange-950 space-y-1">
                          <p className="font-semibold">Matched member is inactive or suspended:</p>
                          <p className="font-bold text-sm text-[#1C1917]">{criteriaSummary}</p>
                          {row.department && (
                            <p className="text-xs text-stone-600 flex items-center gap-1.5 pt-0.5">
                              <Building2 size={12} className="text-stone-400 shrink-0" />
                              <span>{row.department}</span>
                            </p>
                          )}
                        </div>

                        <p className="text-xs text-orange-900">
                          Exactly one member matched the identity criteria, but that member is suspended or is not an active student. Please correct the CSV or resolve the member&apos;s status through the appropriate backend workflow before uploading again.
                        </p>
                      </div>
                    );
                  }

                  if (row.result === 'AMBIGUOUS') {
                    const candidates = row.candidates ?? [];
                    return (
                      <div
                        key={`${row.office}-${row.name}-${idx}`}
                        className="p-5 rounded-2xl border border-amber-300 bg-amber-50/60 space-y-3"
                        data-testid={`handover-row-ambiguous-${idx}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold">
                            <AlertTriangle size={14} className="text-amber-700 shrink-0" />
                            <span>AMBIGUOUS</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C1917]">
                            <Award size={14} className="text-[#E11D48] shrink-0" />
                            <span>{row.office || '-'}</span>
                          </span>
                        </div>

                        <div className="text-xs text-amber-950 space-y-1">
                          <p className="font-semibold">More than one member matches:</p>
                          <p className="font-bold text-sm text-[#1C1917]">{criteriaSummary}</p>
                        </div>

                        {candidates.length > 0 && (
                          <div className="pt-1 space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                              Matching Candidates ({candidates.length})
                            </p>
                            <ol className="space-y-2">
                              {candidates.map((candidate, cIdx) => (
                                <li
                                  key={`${candidate.name}-${candidate.department}-${cIdx}`}
                                  className="p-3 rounded-xl bg-white border border-amber-200/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                  data-testid={`handover-row-${idx}-candidate-${cIdx}`}
                                >
                                  <div className="space-y-0.5">
                                    <div className="font-bold text-[#1C1917] flex items-center gap-2">
                                      <span className="text-amber-800">{cIdx + 1}.</span>
                                      <User size={13} className="text-stone-400 shrink-0" />
                                      <span>{candidate.name}</span>
                                    </div>
                                    <div className="text-stone-600 font-medium pl-5">
                                      {[candidate.academicLevel, candidate.subgroup]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-stone-700 font-semibold">
                                    <Building2 size={13} className="text-stone-400 shrink-0" />
                                    <span>{candidate.department || '-'}</span>
                                  </div>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}

                        <p className="text-xs text-amber-900">
                          Please correct the CSV if the supplied information does not uniquely identify the intended member and upload again.
                        </p>
                      </div>
                    );
                  }

                  // VALID row
                  return (
                    <div
                      key={`${row.office}-${row.name}-${idx}`}
                      className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      data-testid={`handover-row-valid-${idx}`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold">
                            <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
                            <span>VALID</span>
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#1C1917] pt-1">
                          ✓ {row.name || '-'}
                        </p>
                        {levelAndSubgroup && (
                          <p className="text-xs text-stone-600 font-medium">{levelAndSubgroup}</p>
                        )}
                        {row.department && (
                          <p className="text-xs text-stone-500 flex items-center gap-1.5 pt-0.5">
                            <Building2 size={12} className="text-stone-400 shrink-0" />
                            <span>{row.department}</span>
                          </p>
                        )}
                      </div>

                      <div className="sm:text-right">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400 block">
                          Executive Office
                        </span>
                        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1C1917] mt-0.5">
                          <Award size={15} className="text-[#E11D48] shrink-0" />
                          <span>{row.office || '-'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
