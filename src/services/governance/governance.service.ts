/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiClient } from '../api/client';
import { API_CONFIG } from '../../config/api.config';
import { ApiError } from '../api/types';
import {
  CANONICAL_EXECUTIVE_OFFICE_OPTIONS,
  presidentService,
} from '../president/president.service';

export type GovernanceRequestType =
  | 'office_assignment'
  | 'dashboard_grant'
  | 'capability_grant';

export type GovernanceRequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'pending'
  | 'approved'
  | 'rejected'
  | string;

export type CreateGovernanceRequestPayload =
  | {
      requestType: 'office_assignment';
      payload: {
        userId: string;
        officeId: string;
      };
    }
  | {
      requestType: 'dashboard_grant';
      payload: {
        userId: string;
        dashboardId: string;
      };
    }
  | {
      requestType: 'capability_grant';
      payload: {
        userId: string;
        capabilityId: string;
      };
    };

export interface GovernanceActorInfo {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  department?: string;
  academicLevel?: string;
}

export interface GovernanceRequestItem {
  id: string;
  requestType: GovernanceRequestType | string;
  status: GovernanceRequestStatus;
  payload?: Record<string, any> | null;
  requesterId?: string | null;
  requesterName?: string | null;
  requesterEmail?: string | null;
  requester?: GovernanceActorInfo | string | null;
  requestedBy?: GovernanceActorInfo | string | null;
  targetUserId?: string | null;
  targetUserName?: string | null;
  targetUserEmail?: string | null;
  targetUser?: GovernanceActorInfo | null;
  target?: GovernanceActorInfo | string | null;
  reason?: string | null;
  reviewNotes?: string | null;
  rejectionReason?: string | null;
  reviewedBy?: GovernanceActorInfo | string | null;
  approvedBy?: GovernanceActorInfo | string | null;
  rejectedBy?: GovernanceActorInfo | string | null;
  reviewedAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  [key: string]: any;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidString(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value.trim());
}

export function resolveGovernanceActorName(
  actor: unknown,
  memberNameMap: Record<string, string> = {},
  fallbackName?: string | null,
  fallbackId?: string | null
): string {
  if (actor && typeof actor === 'object') {
    const obj = actor as Record<string, any>;
    const objName = String(obj.name || obj.fullName || '').trim();
    if (objName && !isUuidString(objName)) {
      return objName;
    }
    const objId = String(obj.id || '').trim();
    if (objId) {
      if (memberNameMap[objId]) return memberNameMap[objId];
      if (isUuidString(objId)) return 'User identity unavailable';
    }
  }

  if (fallbackName && fallbackName.trim() && !isUuidString(fallbackName.trim())) {
    return fallbackName.trim();
  }

  if (typeof actor === 'string' && actor.trim()) {
    const trimmed = actor.trim();
    if (memberNameMap[trimmed]) {
      return memberNameMap[trimmed];
    }
    if (isUuidString(trimmed)) {
      return 'User identity unavailable';
    }
    return trimmed;
  }

  if (fallbackId && fallbackId.trim()) {
    const trimmedFallback = fallbackId.trim();
    if (memberNameMap[trimmedFallback]) {
      return memberNameMap[trimmedFallback];
    }
    if (isUuidString(trimmedFallback)) {
      return 'User identity unavailable';
    }
    return trimmedFallback;
  }

  return 'Not specified';
}

export function formatGovernanceOfficeLabel(officeId: string | undefined | null): string | null {
  if (!officeId || typeof officeId !== 'string') return null;
  const trimmed = officeId.trim().toLowerCase();
  const matched = CANONICAL_EXECUTIVE_OFFICE_OPTIONS.find((opt) => opt.id.toLowerCase() === trimmed);
  return matched ? matched.name : null;
}

export async function loadGovernanceMemberNameMap(
  requests: GovernanceRequestItem[]
): Promise<Record<string, string>> {
  const neededIds = new Set<string>();
  const collectId = (val: unknown) => {
    if (typeof val === 'string' && isUuidString(val)) {
      neededIds.add(val.trim());
    } else if (val && typeof val === 'object' && typeof (val as any).id === 'string' && isUuidString((val as any).id)) {
      neededIds.add((val as any).id.trim());
    }
  };

  requests.forEach((req) => {
    collectId(req.requestedBy);
    collectId(req.requester);
    collectId(req.requesterId);
    collectId(req.reviewedBy);
    collectId(req.approvedBy);
    collectId(req.rejectedBy);
    collectId(req.targetUser);
    collectId(req.target);
    collectId(req.targetUserId);
    collectId(req.payload?.userId);
  });

  const nameMap: Record<string, string> = {};
  if (neededIds.size === 0) {
    return nameMap;
  }

  const allResolved = () => Array.from(neededIds).every((id) => Boolean(nameMap[id]));

  try {
    const firstPage = await presidentService.getRoster({ page: 1, limit: 100 });
    firstPage.data.forEach((m) => {
      if (m.id && m.name) nameMap[m.id] = m.name;
    });

    if (!allResolved() && firstPage.total > firstPage.data.length) {
      const pageSize = firstPage.limit || 100;
      const totalPages = Math.min(15, Math.ceil(firstPage.total / pageSize));
      for (let batchStart = 2; batchStart <= totalPages && !allResolved(); batchStart += 4) {
        const batchPages: number[] = [];
        for (let p = batchStart; p < batchStart + 4 && p <= totalPages; p++) {
          batchPages.push(p);
        }
        const results = await Promise.allSettled(
          batchPages.map((p) => presidentService.getRoster({ page: p, limit: pageSize }))
        );
        results.forEach((res) => {
          if (res.status === 'fulfilled') {
            res.value.data.forEach((m) => {
              if (m.id && m.name) nameMap[m.id] = m.name;
            });
          }
        });
      }
    }
  } catch {
    // Non-fatal: unresolved UUIDs safely render as "User identity unavailable"
  }

  return nameMap;
}

function normalizeGovernanceRequest(raw: any): GovernanceRequestItem {
  if (!raw || typeof raw !== 'object') {
    return {
      id: '',
      requestType: '',
      status: 'Pending',
      payload: null,
      reviewNotes: null,
    };
  }

  return {
    ...raw,
    id: String(raw.id ?? ''),
    requestType: String(raw.requestType ?? raw.type ?? ''),
    status: String(raw.status ?? 'Pending'),
    payload: raw.payload !== undefined ? raw.payload : (raw.details !== undefined ? raw.details : null),
    reviewNotes: raw.reviewNotes ?? null,
    rejectionReason: raw.rejectionReason ?? null,
    reason: raw.reason ?? null,
    reviewedBy: raw.reviewedBy ?? null,
    reviewedAt: raw.reviewedAt ?? null,
  };
}

export function formatGovernanceRequestTypeLabel(requestType: string): string {
  switch (requestType) {
    case 'office_assignment':
      return 'Office Assignment';
    case 'dashboard_grant':
      return 'Dashboard Access Grant';
    case 'capability_grant':
      return 'Capability Grant';
    default:
      return requestType || 'Governance Request';
  }
}

export function isGovernanceRequestPending(status: string | undefined | null): boolean {
  return String(status || '').trim().toLowerCase() === 'pending';
}

export function isGovernanceRequestApproved(status: string | undefined | null): boolean {
  return String(status || '').trim().toLowerCase() === 'approved';
}

export function isGovernanceRequestRejected(status: string | undefined | null): boolean {
  return String(status || '').trim().toLowerCase() === 'rejected';
}

export class GovernanceService {
  /**
   * Create a governance request:
   * POST /api/governance/requests
   */
  async createRequest(input: CreateGovernanceRequestPayload): Promise<GovernanceRequestItem> {
    const response = await apiClient.post<any>(API_CONFIG.endpoints.governance.requests, input);
    const data = response?.data?.data ?? response?.data ?? response;
    return normalizeGovernanceRequest(data);
  }

  /**
   * Retrieve governance requests for Presidential review:
   * GET /api/president/governance/requests
   */
  async getPresidentRequests(): Promise<GovernanceRequestItem[]> {
    const response = await apiClient.get<any>(API_CONFIG.endpoints.president.governanceRequests);
    const payload = response?.data;

    let rawList: any[] = [];
    if (Array.isArray(payload)) {
      rawList = payload;
    } else if (payload && typeof payload === 'object') {
      if (Array.isArray(payload.requests)) rawList = payload.requests;
      else if (Array.isArray(payload.data)) rawList = payload.data;
      else if (Array.isArray(payload.items)) rawList = payload.items;
    }

    return rawList.map(normalizeGovernanceRequest);
  }

  /**
   * Approve a pending governance request (President only):
   * POST /api/president/governance/requests/:id/approve
   */
  async approveRequest(id: string): Promise<GovernanceRequestItem> {
    const trimmedId = (id || '').trim();
    if (!trimmedId) {
      const err: ApiError = {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Governance request ID is required.',
      };
      throw err;
    }

    const response = await apiClient.post<any>(
      API_CONFIG.endpoints.president.approveGovernanceRequest(trimmedId),
      {}
    );
    const data = response?.data?.data ?? response?.data ?? response;
    return normalizeGovernanceRequest(data);
  }

  /**
   * Reject a pending governance request (President only):
   * POST /api/president/governance/requests/:id/reject
   * Requires an explicit rejection reason.
   */
  async rejectRequest(id: string, reason: string): Promise<GovernanceRequestItem> {
    const trimmedId = (id || '').trim();
    if (!trimmedId) {
      const err: ApiError = {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Governance request ID is required.',
      };
      throw err;
    }

    const trimmedReason = (reason || '').trim();
    if (!trimmedReason) {
      const err: ApiError = {
        statusCode: 422,
        code: 'VALIDATION_ERROR',
        message: 'A rejection reason is required.',
      };
      throw err;
    }

    const response = await apiClient.post<any>(
      API_CONFIG.endpoints.president.rejectGovernanceRequest(trimmedId),
      { reason: trimmedReason }
    );
    const data = response?.data?.data ?? response?.data ?? response;
    return normalizeGovernanceRequest(data);
  }
}

export const governanceService = new GovernanceService();
