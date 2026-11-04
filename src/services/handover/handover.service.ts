/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiClient } from '../api/client';
import { API_CONFIG } from '../../config/api.config';
import { ApiError } from '../api/types';
import { serializeCsv } from '../../utils/security';

export type HandoverStatus =
  | 'Draft'
  | 'Validated'
  | 'Approved'
  | 'Published'
  | 'Invalid'
  | 'draft'
  | 'validated'
  | 'approved'
  | 'published'
  | 'invalid'
  | string;

export type HandoverResolutionResult = 'VALID' | 'AMBIGUOUS' | 'NOT_FOUND' | 'INACTIVE';

export interface HandoverCandidate {
  name: string;
  academicLevel: string;
  subgroup: string;
  department: string;
}

export interface HandoverResolutionRow {
  name: string;
  academicLevel: string;
  subgroup: string;
  office: string;
  result: HandoverResolutionResult;
  department?: string;
  candidates?: HandoverCandidate[];
}

export interface HandoverValidationErrorItem {
  row?: number;
  line?: number;
  field?: string;
  code?: string;
  message: string;
  name?: string;
  academicLevel?: string;
  subgroup?: string;
  office?: string;
}

export interface HandoverAssignmentItem {
  id?: string;
  name: string;
  academicLevel: string;
  subgroup: string;
  office: string;
  result: HandoverResolutionResult;
  department?: string;
  candidates?: HandoverCandidate[];
  memberName?: string;
  officeName?: string;
}

export interface HandoverRecord {
  id: string;
  status: HandoverStatus;
  rows: HandoverResolutionRow[];
  assignments: HandoverAssignmentItem[];
  validationErrors: HandoverValidationErrorItem[];
  academicSessionId?: string | null;
  createdBy?: string | Record<string, any> | null;
  approvedBy?: string | Record<string, any> | null;
  publishedBy?: string | Record<string, any> | null;
  createdAt?: string | null;
  approvedAt?: string | null;
  publishedAt?: string | null;
  updatedAt?: string | null;
  [key: string]: any;
}

export const HANDOVER_CSV_HEADERS = ['name', 'academicLevel', 'subgroup', 'office'] as const;
export const HANDOVER_CSV_HEADER_LINE = 'name,academicLevel,subgroup,office';
export const MAX_HANDOVER_CSV_DATA_ROWS = 30;

export function formatHandoverRowsToCsv(
  rows: ReadonlyArray<{
    name?: string;
    academicLevel?: string;
    subgroup?: string;
    office?: string;
  }>
): string {
  return serializeCsv(
    HANDOVER_CSV_HEADERS,
    rows.map((r) => [r.name ?? '', r.academicLevel ?? '', r.subgroup ?? '', r.office ?? ''])
  );
}

export const HANDOVER_CSV_TEMPLATE = formatHandoverRowsToCsv([
  {
    name: 'Sam Luke',
    academicLevel: '300 Level',
    subgroup: 'Bible Study',
    office: 'Bible Study Coordinator',
  },
  {
    name: 'Jane Smith',
    academicLevel: '400 Level',
    subgroup: 'Publicity',
    office: 'Publicity Coordinator',
  },
  {
    name: 'John Doe',
    academicLevel: '200 Level',
    subgroup: 'Prayer',
    office: 'Prayer Coordinator',
  },
]);

export const INVALID_CSV_FORMAT_MESSAGE =
  'Invalid CSV format.\n\nExpected columns:\nname, academicLevel, subgroup, office';

export function validateHandoverCsvHeaders(csvContent: string): {
  valid: boolean;
  message?: string;
} {
  const cleaned = String(csvContent ?? '').replace(/^\uFEFF/, '');
  const firstNonEmptyLine = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (!firstNonEmptyLine) {
    return {
      valid: false,
      message: INVALID_CSV_FORMAT_MESSAGE,
    };
  }

  const columns = firstNonEmptyLine.split(',').map((col) => col.trim());
  const isExactMatch =
    columns.length === HANDOVER_CSV_HEADERS.length &&
    HANDOVER_CSV_HEADERS.every((expected, idx) => columns[idx] === expected);

  if (!isExactMatch) {
    return {
      valid: false,
      message: INVALID_CSV_FORMAT_MESSAGE,
    };
  }

  return { valid: true };
}

export function countHandoverCsvDataRows(csvContent: string): number {
  const cleaned = String(csvContent ?? '').replace(/^\uFEFF/, '');
  const nonEmptyLines = cleaned
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (nonEmptyLines.length <= 1) {
    return 0;
  }

  return nonEmptyLines.length - 1;
}

export function validateHandoverCsvRowLimit(csvContent: string): {
  valid: boolean;
  dataRowCount: number;
  message?: string;
} {
  const dataRowCount = countHandoverCsvDataRows(csvContent);
  if (dataRowCount > MAX_HANDOVER_CSV_DATA_ROWS) {
    return {
      valid: false,
      dataRowCount,
      message: `CSV exceeds the maximum limit of ${MAX_HANDOVER_CSV_DATA_ROWS} data rows (${dataRowCount} rows provided).`,
    };
  }
  return {
    valid: true,
    dataRowCount,
  };
}

/**
 * Normalizes backend validation errors without parsing or rewriting the error strings.
 */
function normalizeValidationErrors(rawErrors: unknown): HandoverValidationErrorItem[] {
  if (!Array.isArray(rawErrors)) return [];
  return rawErrors.map((err: any) => {
    if (typeof err === 'string') {
      return { message: err };
    }
    if (err && typeof err === 'object') {
      const rawOffice =
        typeof err.office === 'string'
          ? err.office
          : err.office?.name ?? err.officeName ?? undefined;
      return {
        row: typeof err.row === 'number' ? err.row : typeof err.line === 'number' ? err.line : undefined,
        line: typeof err.line === 'number' ? err.line : undefined,
        field: err.field || (Array.isArray(err.path) ? err.path.join('.') : undefined),
        code: err.code,
        message: String(err.message ?? err.error ?? ''),
        name: err.name ?? err.memberName ?? err.member?.name ?? undefined,
        academicLevel: err.academicLevel ?? err.member?.academicLevel ?? undefined,
        subgroup: err.subgroup ?? err.member?.subgroup ?? undefined,
        office: rawOffice,
      };
    }
    return { message: String(err ?? '') };
  });
}

function normalizeResolutionResult(rawResult: unknown): HandoverResolutionResult {
  const normalized = String(rawResult ?? '').trim().toUpperCase();
  if (normalized === 'VALID') {
    return 'VALID';
  }
  if (normalized === 'AMBIGUOUS') {
    return 'AMBIGUOUS';
  }
  if (normalized === 'INACTIVE') {
    return 'INACTIVE';
  }
  return 'NOT_FOUND';
}

function normalizeCandidates(rawCandidates: unknown): HandoverCandidate[] {
  if (!Array.isArray(rawCandidates)) return [];
  return rawCandidates.map((c: any) => ({
    name: String(c?.name ?? '').trim(),
    academicLevel: String(c?.academicLevel ?? '').trim(),
    subgroup: String(c?.subgroup ?? '').trim(),
    department: String(c?.department ?? '').trim(),
  }));
}

function normalizeResolutionRows(rawList: unknown): HandoverResolutionRow[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item: any) => {
    const result = normalizeResolutionResult(item?.result ?? item?.status);
    const rawOffice = item?.office;
    const officeLabel =
      typeof rawOffice === 'string' && rawOffice.trim()
        ? rawOffice.trim()
        : String(item?.officeName ?? rawOffice?.name ?? '').trim();

    const name = String(item?.name ?? item?.memberName ?? item?.member?.name ?? '').trim();
    const academicLevel = String(item?.academicLevel ?? item?.member?.academicLevel ?? '').trim();
    const subgroup = String(item?.subgroup ?? item?.member?.subgroup ?? '').trim();
    const departmentRaw = item?.department ?? item?.member?.department;
    const department =
      typeof departmentRaw === 'string' && departmentRaw.trim()
        ? departmentRaw.trim()
        : departmentRaw && typeof departmentRaw === 'object' && departmentRaw.name
        ? String(departmentRaw.name).trim()
        : undefined;

    const row: HandoverResolutionRow = {
      name,
      academicLevel,
      subgroup,
      office: officeLabel,
      result,
    };

    if (department) {
      row.department = department;
    }

    if (result === 'AMBIGUOUS' || Array.isArray(item?.candidates)) {
      row.candidates = normalizeCandidates(item?.candidates);
    }

    return row;
  });
}

function normalizeAssignments(rows: HandoverResolutionRow[], rawList: unknown): HandoverAssignmentItem[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item: any, idx: number) => {
    const resolvedRow = rows[idx];
    return {
      id: item?.id ? String(item.id) : undefined,
      name: resolvedRow?.name ?? String(item?.name ?? item?.memberName ?? item?.member?.name ?? '').trim(),
      academicLevel:
        resolvedRow?.academicLevel ?? String(item?.academicLevel ?? item?.member?.academicLevel ?? '').trim(),
      subgroup: resolvedRow?.subgroup ?? String(item?.subgroup ?? item?.member?.subgroup ?? '').trim(),
      office: resolvedRow?.office ?? String(item?.officeName ?? item?.office?.name ?? item?.office ?? '').trim(),
      result: resolvedRow?.result ?? normalizeResolutionResult(item?.result),
      department: resolvedRow?.department,
      candidates: resolvedRow?.candidates,
      memberName: resolvedRow?.name || undefined,
      officeName: resolvedRow?.office || undefined,
    };
  });
}

export function normalizeHandoverRecord(raw: any): HandoverRecord {
  const source = raw?.handover ?? raw?.data ?? raw ?? {};
  // Do NOT invent missing row data when GET/list omits rows[]
  const rawRows = Array.isArray(source.rows) ? source.rows : [];
  const rawValidationErrors =
    source.validationErrors ??
    source.errors ??
    raw?.validationErrors ??
    raw?.errors ??
    [];

  const rows = normalizeResolutionRows(rawRows);
  const validationErrors = normalizeValidationErrors(rawValidationErrors);
  const assignments = normalizeAssignments(rows, rawRows);

  const hasUnresolved =
    validationErrors.length > 0 || rows.some((row) => row.result !== 'VALID');
  const fallbackStatus = hasUnresolved ? 'Draft' : 'Validated';

  return {
    ...source,
    id: String(source.id ?? source.handoverId ?? ''),
    status: String(source.status ?? fallbackStatus),
    rows,
    assignments,
    validationErrors,
  };
}

export function extractHandoverValidationErrors(error: any): HandoverValidationErrorItem[] {
  if (!error) return [];
  const details =
    error.validationErrors ??
    error.errors ??
    error.details ??
    error.error?.details ??
    error.data?.validationErrors ??
    error.data?.errors;
  if (Array.isArray(details)) {
    return normalizeValidationErrors(details);
  }
  if (details && typeof details === 'object') {
    if (Array.isArray(details.validationErrors)) return normalizeValidationErrors(details.validationErrors);
    if (Array.isArray(details.errors)) return normalizeValidationErrors(details.errors);
    if (Array.isArray(details.issues)) return normalizeValidationErrors(details.issues);
  }
  return [];
}

export function extractHandoverFrom422Error(error: any): HandoverRecord | null {
  if (!error || error.statusCode !== 422) return null;
  const candidate = error.data ?? error.details ?? error;
  if (!candidate || typeof candidate !== 'object') return null;

  const inner = candidate.handover ?? candidate.data ?? candidate;
  const hasDraftFields =
    Array.isArray(inner?.rows) ||
    Array.isArray(inner?.validationErrors) ||
    Array.isArray(candidate?.validationErrors) ||
    typeof inner?.status === 'string';

  if (!hasDraftFields) return null;

  const normalized = normalizeHandoverRecord(inner);
  return {
    ...normalized,
    status: normalized.status && !isHandoverValidated(normalized.status) ? normalized.status : 'Draft',
  };
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return await file.text();
  }
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read CSV file'));
    reader.readAsText(file);
  });
}

export function isHandoverDraft(status: string | undefined | null): boolean {
  return String(status || '').trim().toLowerCase() === 'draft';
}

export function isHandoverValidated(status: string | undefined | null): boolean {
  return String(status || '').trim().toLowerCase() === 'validated';
}

export function isHandoverApproved(status: string | undefined | null): boolean {
  return String(status || '').trim().toLowerCase() === 'approved';
}

export function isHandoverPublished(status: string | undefined | null): boolean {
  return String(status || '').trim().toLowerCase() === 'published';
}

export function isHandoverInvalid(status: string | undefined | null): boolean {
  const s = String(status || '').trim().toLowerCase();
  return s === 'invalid' || s === 'failed' || s === 'failed validation';
}

export function hasUnresolvedHandoverRows(
  handover: Pick<HandoverRecord, 'rows' | 'validationErrors'> | null | undefined
): boolean {
  if (!handover) return false;
  const hasUnresolvedRow =
    Array.isArray(handover.rows) && handover.rows.some((row) => row.result !== 'VALID');
  const hasValidationErrors =
    Array.isArray(handover.validationErrors) && handover.validationErrors.length > 0;
  return hasUnresolvedRow || hasValidationErrors;
}

export class HandoverService {
  /**
   * Upload & validate Executive Handover CSV:
   * POST /api/president/handovers
   *
   * Strict CSV contract:
   * name,academicLevel,subgroup,office
   * Maximum 30 data rows.
   *
   * The backend is authoritative for member and office resolution.
   */
  async uploadHandover(input: File | string | { csv: string }): Promise<HandoverRecord> {
    let csvContent = '';

    if (typeof input === 'string') {
      csvContent = input;
    } else if (typeof File !== 'undefined' && input instanceof File) {
      csvContent = await readFileAsText(input);
    } else if (input && typeof input === 'object' && 'csv' in input) {
      csvContent = input.csv;
    }

    try {
      const response = await apiClient.post<any>(API_CONFIG.endpoints.president.handovers, {
        csv: csvContent,
      });
      return normalizeHandoverRecord(response?.data ?? response);
    } catch (err: any) {
      const draftRecord = extractHandoverFrom422Error(err);
      if (draftRecord) {
        return draftRecord;
      }
      throw err;
    }
  }

  /**
   * Retrieve Executive Handover details by ID:
   * GET /api/president/handovers/:id
   */
  async getHandoverById(id: string): Promise<HandoverRecord> {
    const trimmedId = (id || '').trim();
    if (!trimmedId) {
      const err: ApiError = {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Handover ID is required.',
      };
      throw err;
    }

    const response = await apiClient.get<any>(API_CONFIG.endpoints.president.handoverDetail(trimmedId));
    return normalizeHandoverRecord(response?.data ?? response);
  }

  async getHandover(id: string): Promise<HandoverRecord> {
    return this.getHandoverById(id);
  }

  /**
   * Approve a Validated Executive Handover:
   * POST /api/president/handovers/:id/approve
   */
  async approveHandover(id: string): Promise<HandoverRecord> {
    const trimmedId = (id || '').trim();
    if (!trimmedId) {
      const err: ApiError = {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Handover ID is required.',
      };
      throw err;
    }

    const response = await apiClient.post<any>(
      API_CONFIG.endpoints.president.approveHandover(trimmedId),
      {}
    );
    return normalizeHandoverRecord(response?.data ?? response);
  }

  /**
   * Publish an Approved Executive Handover (executes office transition on backend):
   * POST /api/president/handovers/:id/publish
   */
  async publishHandover(id: string): Promise<HandoverRecord> {
    const trimmedId = (id || '').trim();
    if (!trimmedId) {
      const err: ApiError = {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Handover ID is required.',
      };
      throw err;
    }

    const response = await apiClient.post<any>(
      API_CONFIG.endpoints.president.publishHandover(trimmedId),
      {}
    );
    return normalizeHandoverRecord(response?.data ?? response);
  }
}

export const handoverService = new HandoverService();
