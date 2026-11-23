/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { apiClient } from '../api/client';
import { API_CONFIG } from '../../config/api.config';
import {
  CANONICAL_SUBGROUPS,
  CanonicalSubgroup,
  SubgroupFilterOption,
  CANONICAL_SUBGROUP_FILTER_OPTIONS,
  resolveCanonicalSubgroupFilterValue,
  normalizeSubgroupFilterParam,
  partitionAnalyticsSubgroups,
} from '../../config/subgroups.config';

export {
  CANONICAL_SUBGROUPS,
  CANONICAL_SUBGROUP_FILTER_OPTIONS,
  resolveCanonicalSubgroupFilterValue,
  normalizeSubgroupFilterParam,
  partitionAnalyticsSubgroups,
};
export type { CanonicalSubgroup, SubgroupFilterOption };

export const CANONICAL_EXECUTIVE_OFFICES = [
  'President',
  'Vice President',
  'General Secretary',
  'Sisters’ Coordinator',
  'Financial Secretary',
  'Bible Study Coordinator',
  'Brothers’ Coordinator',
  'Prayer Coordinator',
  'Organizing Coordinator',
  'Evangelism/Follow-up Coordinator',
  'Church Mission Coordinator',
  'Public Relation Officer (PRO)/Publicity Coordinator',
  'Assistant General Secretary',
  'Choir Coordinator',
  'Drama Coordinator',
  'Academic Coordinator',
  'Librarian',
  'Off-Campus Coordinator',
  'Assistant Organizing Coordinator',
  'Assistant Off-Campus Coordinator',
  'Akindeko Hall Coordinator',
  'Obanla Male Coordinator',
  'Obanla Female Coordinator',
] as const;

export type CanonicalExecutiveOffice = typeof CANONICAL_EXECUTIVE_OFFICES[number];

export interface ExecutiveOfficeOption {
  id: string;
  name: string;
}

export const CANONICAL_EXECUTIVE_OFFICE_OPTIONS: ReadonlyArray<ExecutiveOfficeOption> = [
  { id: 'president', name: 'President' },
  { id: 'vice-president', name: 'Vice President' },
  { id: 'general-secretary', name: 'General Secretary' },
  { id: 'sisters-coordinator', name: 'Sisters’ Coordinator' },
  { id: 'financial-secretary', name: 'Financial Secretary' },
  { id: 'bible-study-coordinator', name: 'Bible Study Coordinator' },
  { id: 'brothers-coordinator', name: 'Brothers’ Coordinator' },
  { id: 'prayer-coordinator', name: 'Prayer Coordinator' },
  { id: 'organizing-coordinator', name: 'Organizing Coordinator' },
  { id: 'evangelism-follow-up-coordinator', name: 'Evangelism/Follow-up Coordinator' },
  { id: 'church-mission-coordinator', name: 'Church Mission Coordinator' },
  { id: 'publicity-coordinator', name: 'Public Relation Officer (PRO)/Publicity Coordinator' },
  { id: 'assistant-general-secretary', name: 'Assistant General Secretary' },
  { id: 'choir-coordinator', name: 'Choir Coordinator' },
  { id: 'drama-coordinator', name: 'Drama Coordinator' },
  { id: 'academic-coordinator', name: 'Academic Coordinator' },
  { id: 'librarian', name: 'Librarian' },
  { id: 'off-campus-coordinator', name: 'Off-Campus Coordinator' },
  { id: 'assistant-organizing-coordinator', name: 'Assistant Organizing Coordinator' },
  { id: 'assistant-off-campus-coordinator', name: 'Assistant Off-Campus Coordinator' },
  { id: 'akindeko-hall-coordinator', name: 'Akindeko Hall Coordinator' },
  { id: 'obanla-male-coordinator', name: 'Obanla Male Coordinator' },
  { id: 'obanla-female-coordinator', name: 'Obanla Female Coordinator' },
] as const;



export interface RosterStandingSummary {
  activeCount: number;
  sampleSize: number;
  totalMembers: number;
  breakdownText: string;
  scopeLabel: string;
}

export interface PresidentExecutiveOfficeItem {
  id?: string;
  officeId?: string;
  name?: string;
  officeName?: string;
  title?: string;
}

export interface PresidentRosterMember {
  id: string;
  name: string;
  department: string;
  departmentId?: string | null;
  academicLevel: string;
  membershipStatus: string;
  subgroup: string | null;
  avatarUrl?: string | null;
  executiveOffices: Array<string | PresidentExecutiveOfficeItem>;
}

export interface PresidentRosterQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  academicLevel?: string;
  subgroup?: string;
  office?: string;
  departmentId?: string;
}

export interface PresidentRosterResult {
  data: PresidentRosterMember[];
  total: number;
  page: number;
  limit: number;
}

export interface PresidentAnalyticsQueryParams {
  academicSession?: string;
  subgroup?: string;
  office?: string;
}

export interface DistributionEntry {
  label: string;
  count: number;
}

export interface PresidentAnalyticsData {
  totalMembers: number;
  subgroupDistribution: Record<string, number> | Array<Record<string, any>>;
  academicLevelDistribution: Record<string, number> | Array<Record<string, any>>;
  officeDistribution: Record<string, number> | Array<Record<string, any>>;
  eventCount: number;
}

/**
 * Safely extract display names from a member's executiveOffices field
 * without inventing or fabricating office values.
 */
export function formatExecutiveOffices(
  offices: Array<string | PresidentExecutiveOfficeItem> | undefined | null
): string[] {
  if (!Array.isArray(offices)) return [];
  return offices
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        return String(item.name || item.officeName || item.title || item.id || item.officeId || '').trim();
      }
      return '';
    })
    .filter(Boolean);
}

/**
 * Normalize backend distribution payload (whether Record<string, number> or Array<{ key, count }>)
 * into a clean array of { label, count } without inventing values.
 */
export function normalizeDistribution(
  rawDist: unknown,
  keyFields: string[] = ['label', 'name', 'subgroup', 'academicLevel', 'level', 'office', 'officeName', 'value']
): DistributionEntry[] {
  if (!rawDist) return [];

  if (Array.isArray(rawDist)) {
    return rawDist
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return null;
        const record = entry as Record<string, unknown>;
        let label = '';
        const hasExplicitCount = record.count !== undefined || record.total !== undefined;

        for (const k of keyFields) {
          if (k === 'value' && !hasExplicitCount && typeof record[k] === 'number') {
            continue;
          }
          const rawVal = record[k];
          if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
            label = String(rawVal).trim();
            break;
          }
        }

        if (!label && 'value' in record && record.value === null && hasExplicitCount) {
          label = 'Unassigned';
        }

        if (!label) {
          const fallbackKey = Object.keys(record).find((k) => k !== 'count' && k !== 'total' && k !== 'value');
          if (fallbackKey && record[fallbackKey] !== undefined && record[fallbackKey] !== null) {
            label = String(record[fallbackKey]).trim();
          }
        }

        const countSource =
          record.count ??
          record.total ??
          (typeof record.value === 'number' ? record.value : 0);
        const countVal = Number(countSource);

        return {
          label: label || 'Unspecified',
          count: Number.isNaN(countVal) ? 0 : countVal,
        };
      })
      .filter((item): item is DistributionEntry => item !== null);
  }

  if (typeof rawDist === 'object') {
    return Object.entries(rawDist as Record<string, unknown>).map(([key, val]) => {
      const num = typeof val === 'number' ? val : Number((val as any)?.count ?? val ?? 0);
      return {
        label: key,
        count: Number.isNaN(num) ? 0 : num,
      };
    });
  }

  return [];
}

/**
 * Merge authoritative backend officeDistribution ({ id, name }) entries with canonical office options
 * so UI office filters send exact canonical office IDs (e.g., "president", "publicity-coordinator")
 * while displaying human-readable office titles.
 */
export function extractOfficeFilterOptions(
  officeDistribution: unknown
): ExecutiveOfficeOption[] {
  const liveByName = new Map<string, ExecutiveOfficeOption>();
  const liveById = new Map<string, ExecutiveOfficeOption>();
  const extraLive: ExecutiveOfficeOption[] = [];

  if (Array.isArray(officeDistribution)) {
    officeDistribution.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const rec = entry as Record<string, unknown>;
      const id = String(rec.id ?? rec.officeId ?? '').trim();
      const name = String(rec.name ?? rec.officeName ?? rec.label ?? rec.title ?? '').trim();
      if (id && name) {
        const option = { id, name };
        liveByName.set(name.toLowerCase(), option);
        liveById.set(id.toLowerCase(), option);
      }
    });
  }

  const merged: ExecutiveOfficeOption[] = CANONICAL_EXECUTIVE_OFFICE_OPTIONS.map((canonical) => {
    const matched =
      liveById.get(canonical.id.toLowerCase()) ||
      liveByName.get(canonical.name.toLowerCase());
    return matched ?? { ...canonical };
  });

  const seenIds = new Set(merged.map((o) => o.id.toLowerCase()));
  liveById.forEach((opt) => {
    if (!seenIds.has(opt.id.toLowerCase())) {
      seenIds.add(opt.id.toLowerCase());
      extraLive.push(opt);
    }
  });

  return [...merged, ...extraLive];
}

/**
 * Return canonical filter options for President Roster & Analytics subgroup selectors.
 * Separates display label and canonical backend filter value ("Church Mission") from raw
 * analytics distribution labels (e.g. "Church mission"), ensuring backend filter queries always
 * send valid canonical values without duplicates or fuzzy guessing.
 */
export function extractSubgroupFilterOptions(
  subgroupDistribution?: unknown
): SubgroupFilterOption[] {
  // Inspect analytics distribution so case-variants are partitioned explicitly rather than
  // overwriting canonical filter option values. Unmapped legacy labels are not injected as
  // backend filter parameters because the backend filter validator strictly expects the 9 canonical options.
  if (subgroupDistribution) {
    const entries = normalizeDistribution(subgroupDistribution, ['subgroup', 'label', 'name', 'value']);
    partitionAnalyticsSubgroups(entries);
  }

  return CANONICAL_SUBGROUPS.map((sg) => ({
    value: sg,
    label: sg,
  }));
}

/**
 * Compute consistent membership standing metrics across Dashboard and Analytics from loaded roster sample.
 */
export function summarizeRosterStanding(
  rosterSample: PresidentRosterMember[],
  totalMembers: number
): RosterStandingSummary {
  const sampleSize = rosterSample.length;
  const statusMap: Record<string, number> = {};
  let activeCount = 0;

  rosterSample.forEach((member) => {
    const statusLabel = (member.membershipStatus || 'Unspecified').trim();
    statusMap[statusLabel] = (statusMap[statusLabel] || 0) + 1;
    const lower = statusLabel.toLowerCase();
    if (lower === 'active' || lower === 'active student') {
      activeCount += 1;
    }
  });

  const breakdownText =
    sampleSize > 0
      ? Object.entries(statusMap)
          .map(([status, count]) => `${count} ${status}`)
          .join(' · ')
      : 'No roster sample loaded';

  const scopeLabel =
    sampleSize === 0
      ? 'No loaded sample'
      : totalMembers > sampleSize
      ? `Active standing in ${sampleSize}-member sample (of ${totalMembers} total)`
      : `Active standing in loaded roster (${sampleSize} members)`;

  return {
    activeCount,
    sampleSize,
    totalMembers,
    breakdownText,
    scopeLabel,
  };
}

function normalizeRosterMember(raw: any): PresidentRosterMember {
  const rawDept = raw?.department;
  const departmentName =
    typeof rawDept === 'string'
      ? rawDept
      : rawDept && typeof rawDept === 'object'
      ? String(rawDept.name ?? rawDept.title ?? rawDept.id ?? '')
      : '';

  const rawDeptId =
    raw?.departmentId !== undefined
      ? raw.departmentId
      : rawDept && typeof rawDept === 'object' && rawDept.id !== undefined
      ? String(rawDept.id)
      : null;

  const rawSubgroup = raw?.subgroup;
  const subgroupName =
    rawSubgroup === undefined || rawSubgroup === null
      ? null
      : typeof rawSubgroup === 'string'
      ? rawSubgroup
      : typeof rawSubgroup === 'object'
      ? String(rawSubgroup.name ?? rawSubgroup.title ?? rawSubgroup.id ?? '')
      : String(rawSubgroup);

  return {
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? ''),
    department: departmentName,
    departmentId: rawDeptId,
    academicLevel: String(raw?.academicLevel ?? ''),
    membershipStatus: String(raw?.membershipStatus ?? ''),
    subgroup: subgroupName,
    avatarUrl: raw?.avatarUrl !== undefined ? raw.avatarUrl : null,
    executiveOffices: Array.isArray(raw?.executiveOffices) ? raw.executiveOffices : [],
  };
}

export class PresidentService {
  /**
   * Fetch authoritative President Fellowship Roster:
   * GET /api/president/roster
   */
  async getRoster(params: PresidentRosterQueryParams = {}): Promise<PresidentRosterResult> {
    const query = new URLSearchParams();
    if (params.page !== undefined) query.append('page', String(params.page));
    if (params.limit !== undefined) query.append('limit', String(params.limit));
    if (params.search && params.search.trim()) query.append('search', params.search.trim());
    if (params.academicLevel && params.academicLevel.trim()) query.append('academicLevel', params.academicLevel.trim());
    const normalizedSubgroup = normalizeSubgroupFilterParam(params.subgroup);
    if (normalizedSubgroup) query.append('subgroup', normalizedSubgroup);
    if (params.office && params.office.trim()) query.append('office', params.office.trim());
    if (params.departmentId && params.departmentId.trim()) query.append('departmentId', params.departmentId.trim());

    const queryString = query.toString();
    const url = `${API_CONFIG.endpoints.president.roster}${queryString ? `?${queryString}` : ''}`;

    const response = await apiClient.get<any>(url);
    const payload = response?.data;

    let rawList: any[] = [];
    if (Array.isArray(payload)) {
      rawList = payload;
    } else if (payload && typeof payload === 'object') {
      if (Array.isArray(payload.data)) rawList = payload.data;
      else if (Array.isArray(payload.roster)) rawList = payload.roster;
      else if (Array.isArray(payload.members)) rawList = payload.members;
      else if (Array.isArray(payload.items)) rawList = payload.items;
    }

    const normalizedList = rawList.map(normalizeRosterMember);

    const meta = response?.meta || (payload && typeof payload === 'object' && !Array.isArray(payload) ? (payload.meta || payload) : {});
    const total = typeof meta?.total === 'number'
      ? meta.total
      : typeof (response as any)?.total === 'number'
      ? (response as any).total
      : normalizedList.length;
    const page = typeof meta?.page === 'number'
      ? meta.page
      : typeof (response as any)?.page === 'number'
      ? (response as any).page
      : (params.page ?? 1);
    const limit = typeof meta?.limit === 'number'
      ? meta.limit
      : typeof (response as any)?.limit === 'number'
      ? (response as any).limit
      : (params.limit ?? 20);

    return {
      data: normalizedList,
      total,
      page,
      limit,
    };
  }

  /**
   * Fetch authoritative President Analytics:
   * GET /api/president/analytics
   */
  async getAnalytics(params: PresidentAnalyticsQueryParams = {}): Promise<PresidentAnalyticsData> {
    const query = new URLSearchParams();
    if (params.academicSession && params.academicSession.trim()) {
      query.append('academicSession', params.academicSession.trim());
    }
    const normalizedSubgroup = normalizeSubgroupFilterParam(params.subgroup);
    if (normalizedSubgroup) {
      query.append('subgroup', normalizedSubgroup);
    }
    if (params.office && params.office.trim()) {
      query.append('office', params.office.trim());
    }

    const queryString = query.toString();
    const url = `${API_CONFIG.endpoints.president.analytics}${queryString ? `?${queryString}` : ''}`;

    const response = await apiClient.get<any>(url);
    const raw = response?.data?.data ?? response?.data ?? {};

    return {
      totalMembers: typeof raw.totalMembers === 'number' ? raw.totalMembers : 0,
      subgroupDistribution: raw.subgroupDistribution ?? {},
      academicLevelDistribution: raw.academicLevelDistribution ?? {},
      officeDistribution: raw.officeDistribution ?? {},
      eventCount: typeof raw.eventCount === 'number' ? raw.eventCount : 0,
    };
  }
}

export const presidentService = new PresidentService();
