/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UserRole } from '../types';

export type PermissionKey =
  | 'dashboard.view'
  | 'members.view'
  | 'members.create'
  | 'members.edit'
  | 'memberAccounts.resetAccess'
  | 'announcements.view'
  | 'announcements.create'
  | 'announcements.edit'
  | 'announcements.publish'
  | 'events.view'
  | 'events.create'
  | 'events.edit'
  | 'events.publish'
  | 'media.view'
  | 'media.upload'
  | 'media.edit'
  | 'media.delete'
  | 'bibleStudy.view'
  | 'bibleStudy.create'
  | 'bibleStudy.edit'
  | 'bibleStudy.import'
  | 'bibleStudy.publish'
  | 'bibleStudy.manageGroups'
  | 'foundationalSchool.view'
  | 'foundationalSchool.manage'
  | 'fs.students.view'
  | 'fs.students.manage'
  | 'fs.teachers.assign'
  | 'fs.admissions.review'
  | 'fs.classes.manage'
  | 'fs.materials.manage'
  | 'leadership.view'
  | 'leadership.manage'
  | 'leadership.assign'
  | 'handover.view'
  | 'handover.manage'
  | 'governance.view'
  | 'governance.review'
  | 'governance.approve'
  | 'system.health.view'
  | 'system.logs.view'
  | 'system.configuration.view'
  | 'system.configuration.edit'
  | 'system.academicSessions.manage'
  | 'system.technicalAdmin'
  | 'system.dataBackup'
  | 'website.view'
  | 'website.editCopy'
  | 'website.manageSections'
  | 'website.publish'
  | 'analytics.view';

export type EffectivePermissions = Record<PermissionKey, boolean>;

export interface PermissionOverride {
  granted: PermissionKey[];
  revoked: PermissionKey[];
}

export type AuthorityLevel = 
  | 'GLOBAL_AUTHORITY'
  | 'DOMAIN_AUTHORITY'
  | 'EXECUTIVE_AUTHORITY'
  | 'DELEGATED_COORDINATOR';

export type AuthorityDomain = 
  | 'Global Fellowship Oversight'
  | 'Foundational School'
  | 'Publicity & Media'
  | 'Bible Study & Curriculum'
  | 'Secretariat & Official Records'
  | 'Organizing & Logistics'
  | 'Drama & Creative Arts'
  | 'Prayer & Intercession'
  | 'Finance & Accounts'
  | 'Treasury & Assets'
  | 'Library & Resources'
  | 'General Membership';

export interface OfficeDefinition {
  id: string;
  name: string;
  description: string;
  isExecutiveOffice: boolean;
  authorityLevel: AuthorityLevel;
  domain?: AuthorityDomain;
  domainDescription?: string;
  defaultPermissions: PermissionKey[];
}

export type AdminRole = 
  | 'President / Executive'
  | 'VP / FS Coordinator'
  | 'Publicity Coordinator'
  | 'Bible Study Coordinator'
  | 'General Secretary'
  | 'Organizing Coordinator'
  | 'Drama Coordinator'
  | 'Prayer Coordinator'
  | 'Financial Secretary'
  | 'Treasurer'
  | 'Librarian'
  | 'Technical Administrator';

export const VALID_ADMIN_ROLES: AdminRole[] = [
  'President / Executive',
  'VP / FS Coordinator',
  'Publicity Coordinator',
  'Bible Study Coordinator',
  'General Secretary',
  'Organizing Coordinator',
  'Drama Coordinator',
  'Prayer Coordinator',
  'Financial Secretary',
  'Treasurer',
  'Librarian',
  'Technical Administrator'
];

export type BackendDashboardId = 'president' | 'vice-president' | 'publicity';

/**
 * Maps the confirmed backend dashboard IDs from `/api/auth/me` (`dashboards`)
 * to the frontend AdminRole workspace representation.
 *
 * Confirmed backend dashboard IDs:
 * - "president" -> "President / Executive"
 * - "vice-president" -> "VP / FS Coordinator"
 * - "publicity" -> "Publicity Coordinator"
 */
export function mapDashboardIdToAdminRole(dashboardId: string | null | undefined): AdminRole | null {
  if (!dashboardId || typeof dashboardId !== 'string') return null;
  const lower = dashboardId.trim().toLowerCase();
  if (lower === 'president') {
    return 'President / Executive';
  }
  if (lower === 'vice-president') {
    return 'VP / FS Coordinator';
  }
  if (lower === 'publicity') {
    return 'Publicity Coordinator';
  }
  return null;
}

export function normalizeAdminRole(roleOrOffice: string | null | undefined): AdminRole | null {
  if (!roleOrOffice || typeof roleOrOffice !== 'string') return null;
  const trimmed = roleOrOffice.trim();
  if (!trimmed) return null;

  if (VALID_ADMIN_ROLES.includes(trimmed as AdminRole)) {
    return trimmed as AdminRole;
  }

  const byDashboardId = mapDashboardIdToAdminRole(trimmed);
  if (byDashboardId) {
    return byDashboardId;
  }

  const lower = trimmed.toLowerCase();
  if (lower === 'president' || lower === 'president / executive') {
    return 'President / Executive';
  }
  if (
    lower === 'vice president' ||
    lower === 'vice-president' ||
    lower === 'vp / fs coordinator' ||
    lower === 'foundational school coordinator'
  ) {
    return 'VP / FS Coordinator';
  }
  if (
    lower === 'publicity' ||
    lower === 'public relation officer (pro)/publicity coordinator' ||
    lower === 'public relations officer' ||
    lower === 'publicity coordinator'
  ) {
    return 'Publicity Coordinator';
  }
  if (
    lower === 'technical head' ||
    lower === 'technical administrator' ||
    lower === 'technical_head' ||
    lower === 'technical_admin'
  ) {
    return 'Technical Administrator';
  }
  if (lower === 'general secretary' || lower === 'assistant general secretary') {
    return 'General Secretary';
  }
  if (lower === 'bible study coordinator') {
    return 'Bible Study Coordinator';
  }
  if (lower === 'organizing coordinator' || lower === 'assistant organizing coordinator') {
    return 'Organizing Coordinator';
  }
  if (lower === 'drama coordinator') {
    return 'Drama Coordinator';
  }
  if (lower === 'prayer coordinator') {
    return 'Prayer Coordinator';
  }
  if (lower === 'financial secretary') {
    return 'Financial Secretary';
  }
  if (lower === 'treasurer') {
    return 'Treasurer';
  }
  if (lower === 'librarian') {
    return 'Librarian';
  }

  return null;
}

export function isAuthorizedAdminRole(role: string | null | undefined): role is AdminRole {
  return normalizeAdminRole(role) !== null;
}

/**
 * Determines whether an authenticated user session has the `technical_head` capability.
 * Technical Administrator access is a separate capability based on `technical_head` and is not one of the
 * three normal executive dashboards (President, Vice President, Publicity Coordinator).
 */
export function hasTechnicalHeadCapability(user: any): boolean {
  if (!user || typeof user !== 'object') return false;

  if (Array.isArray(user.capabilities)) {
    return user.capabilities.some((cap: unknown) => {
      const capId = typeof cap === 'string'
        ? cap.trim().toLowerCase()
        : cap && typeof cap === 'object'
        ? String((cap as any).id || (cap as any).name || '').trim().toLowerCase()
        : '';
      return capId === 'technical_head' || capId === 'technical_admin';
    });
  }

  return false;
}

/**
 * Determines whether an authenticated user session has authoritative Fellowship School (FS)
 * administrative access according to the backend contract:
 * - Only holding the Vice President office (`dashboards: ["vice-president"]` or executiveOffice `Vice President`) grants FS administrative access.
 * - Technical Administrator (`technical_head`), President, and Publicity Coordinator do NOT have FS administrative access.
 * - Display names or legacy generic role labels alone are not authoritative when `/api/auth/me` fields are present.
 */
export function hasFSAdminAccess(user: any): boolean {
  if (!user || typeof user !== 'object') return false;

  const hasAuthoritativeContract =
    Array.isArray(user.dashboards) ||
    Array.isArray(user.capabilities) ||
    Array.isArray(user.executiveOffices);

  if (hasAuthoritativeContract) {
    const hasVPDashboard = Array.isArray(user.dashboards) && user.dashboards.some((entry: unknown) => {
      const id = typeof entry === 'string'
        ? entry.trim().toLowerCase()
        : entry && typeof entry === 'object'
        ? String((entry as any).id || (entry as any).dashboard || (entry as any).name || '').trim().toLowerCase()
        : '';
      return id === 'vice-president';
    });

    const hasVPOffice = Array.isArray(user.executiveOffices) && user.executiveOffices.some((office: unknown) => {
      const nameOrId = typeof office === 'string'
        ? office.trim().toLowerCase()
        : office && typeof office === 'object'
        ? String((office as any).name || (office as any).id || '').trim().toLowerCase()
        : '';
      return nameOrId === 'vice president' || nameOrId === 'vice-president';
    });

    return hasVPDashboard || hasVPOffice;
  }

  // Fallback for isolated legacy test sessions without authoritative contract arrays
  const legacyRoles: string[] = Array.isArray(user.roles)
    ? user.roles
    : typeof user.role === 'string'
    ? [user.role]
    : [];
  return legacyRoles.some((r) => {
    const norm = normalizeAdminRole(r);
    return norm === 'VP / FS Coordinator';
  });
}

/**
 * Resolves the authenticated user's authorized Admin Dashboard roles.
 *
 * When the authoritative `/api/auth/me` `dashboards` array is present on `user`:
 * - Resolves dashboard access strictly from `user.dashboards` (`"president"`, `"vice-president"`, `"publicity"`).
 * - Does NOT infer dashboard access from `roles: ["Member"]`, `executiveOffices`, or `capabilities: ["technical_head"]`.
 *
 * When `user.dashboards` is undefined (legacy/mock test sessions without `dashboards`):
 * - Falls back to explicit admin roles in `user.roles` / `user.role`.
 */
export function resolveUserAdminRoles(user: any): AdminRole[] {
  if (!user || typeof user !== 'object') return [];
  const resolved: AdminRole[] = [];

  if (Array.isArray(user.dashboards)) {
    user.dashboards.forEach((entry: unknown) => {
      const rawId =
        typeof entry === 'string'
          ? entry
          : entry && typeof entry === 'object'
          ? String((entry as any).id || (entry as any).dashboard || (entry as any).name || '')
          : '';
      const mapped = mapDashboardIdToAdminRole(rawId);
      if (mapped && !resolved.includes(mapped)) {
        resolved.push(mapped);
      }
    });
  } else {
    const addLegacyRole = (candidate: unknown) => {
      if (typeof candidate !== 'string') return;
      const norm = normalizeAdminRole(candidate);
      if (norm && !resolved.includes(norm)) {
        resolved.push(norm);
      }
    };

    if (Array.isArray(user.roles)) user.roles.forEach(addLegacyRole);
    if (typeof user.role === 'string') addLegacyRole(user.role);
  }

  // If the user holds President dashboard access, ensure 'President / Executive' is first
  const presIdx = resolved.indexOf('President / Executive');
  if (presIdx > 0) {
    resolved.splice(presIdx, 1);
    resolved.unshift('President / Executive');
  }

  return resolved;
}

/**
 * Resolves all administrative portal roles available to an authenticated user session.
 * Includes the 3 normal executive dashboards from `resolveUserAdminRoles(user)` plus
 * `'Technical Administrator'` when `hasTechnicalHeadCapability(user)` is true.
 *
 * This allows users with `capabilities: ["technical_head"]` (even with `dashboards: []`)
 * to enter `/admin` as `'Technical Administrator'` while keeping `technical_head`
 * separate from normal executive dashboard resolution.
 */
export function resolveAdminPortalRoles(user: any): AdminRole[] {
  const roles = [...resolveUserAdminRoles(user)];
  if (hasTechnicalHeadCapability(user) && !roles.includes('Technical Administrator')) {
    roles.push('Technical Administrator');
  }
  return roles;
}

export type ContentStatus = 
  | 'Draft'
  | 'Pending Review'
  | 'Revision Requested'
  | 'Approved'
  | 'Published'
  | 'Archived';

export type ContentType = 
  | 'Bible Study'
  | 'Announcement'
  | 'Event'
  | 'FS Material'
  | 'Daily Verse';

export interface AdminContentItem {
  id: string;
  type: ContentType;
  title: string;
  subTheme?: string;
  annualTheme?: string;
  author: string;
  authorRole?: string;
  status: ContentStatus;
  category?: string;
  date?: string;
  createdAt: string;
  updatedAt: string;
  reviewComments?: string[];
  
  // Specific payload fields
  lessonNumber?: number;
  keyScripture?: string;
  textScriptures?: string[];
  summary?: string;
  aims?: string[];
  introduction?: string;
  sections?: Array<{
    id: string;
    title: string;
    paragraphs: string[];
    scriptureRefs?: string[];
  }>;
  memoryVerse?: {
    reference: string;
    text: string;
  };
  discussionQuestions?: string[];
  prayerPoints?: string[];
  prayerText?: string;
  
  // Event specific fields
  venue?: string;
  startTime?: string;
  endTime?: string;
  speaker?: string;
  speakerRole?: string;
  mode?: 'In-Person' | 'Online / Zoom' | 'Hybrid';
  
  // Announcement visibility & targeting fields
  imageUrl?: string;
  isPublic?: boolean;
  targetAudience?: string;
  audience?: string;
  isMemberTargeted?: boolean;
  priority?: string;
  isUrgent?: boolean;

  // Flags
  isCurrent?: boolean;
  isPublished?: boolean;
}

export interface AdminMember {
  id: string;
  name: string;
  email: string;
  department: string;
  level: string;
  subgroup: string;
  office?: string;
  isExecutive?: boolean;
  role: UserRole;
  status: 'Active' | 'Pending Approval' | 'Suspended' | 'Alumni';
  joinDate: string;
  lastActive: string;
  phone?: string;
  permissionOverrides?: PermissionOverride;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  actorAuthorityLevel?: AuthorityLevel;
  action: string;
  target: string;
  details?: string;
  reason?: string;
  approvalState?: string;
  result?: string;
}

export interface RolePermissions {
  role: AdminRole;
  authorityLevel: AuthorityLevel;
  canManageStudies: boolean;
  canApproveStudies: boolean;
  canManageFS: boolean;
  canManageAnnouncements: boolean;
  canManageEvents: boolean;
  canManageMembers: boolean;
  canAccessSettings: boolean;
}

export interface LeadershipRole {
  id: string;
  roleName: AdminRole;
  category: 'Executive' | 'Coordinator' | 'Operations';
  authorityLevel: AuthorityLevel;
  domain?: AuthorityDomain;
  domainDescription?: string;
  description: string;
  assignedMember: {
    id: string;
    name: string;
    email: string;
    department: string;
    level: string;
    phone?: string;
  };
  status: 'Active' | 'Vacant' | 'Transition Pending';
  responsibilities: string[];
  capabilitiesSummary?: string[];
  isProtectedRole?: boolean;
  handoverStatus: 'Ready' | 'In Progress' | 'Needs Attention';
  handoverReadinessPercent: number;
  lastUpdated: string;
}

export interface HandoverChecklistItem {
  id: string;
  roleId: string;
  roleName: AdminRole;
  label: string;
  category: 'Documentation' | 'Access & Keys' | 'Resource Transfer' | 'Briefing';
  completed: boolean;
  updatedAt: string;
}

export interface GovernanceRequest {
  id: string;
  type: 'Bible Study Deletion' | 'Emergency Retraction' | 'Role Elevation' | 'System Reset';
  target: string;
  targetId?: string;
  requester: {
    name: string;
    role: AdminRole;
    email: string;
    authorityLevel?: AuthorityLevel;
  };
  reason: string;
  createdAt: string;
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected' | 'Completed/Deleted';
  requiredApprovals: number;
  currentApprovals: Array<{
    approverName: string;
    approverRole: AdminRole;
    approverAuthorityLevel?: AuthorityLevel;
    approvedAt: string;
    comments?: string;
  }>;
  consequences: string[];
  isDestructive: boolean;
}

export type HealthStatus = 'Operational' | 'Degraded' | 'Warning' | 'Error' | 'Unknown';

export interface SystemHealthItem {
  id: string;
  name: string;
  category: 'Core API' | 'Database' | 'Storage' | 'Offline Sync';
  status: HealthStatus;
  uptimeMetric: string;
  latencyMs: number;
  lastChecked: string;
  diagnosticDetails: string;
  endpointOrResource: string;
}

export type LogSeverity = 'Info' | 'Success' | 'Warning' | 'Error';

export interface SystemLogItem {
  id: string;
  timestamp: string;
  severity: LogSeverity;
  component: 'API Gateway' | 'Database' | 'Storage' | 'Auth Service' | 'Bible Study Engine' | 'Sync Worker';
  event: string;
  status: '200 OK' | '201 Created' | '401 Unauthorized' | '403 Forbidden' | '404 Not Found' | '500 Server Error' | 'Timeout' | 'Completed';
  message: string;
  details?: string;
}

export interface SystemConfiguration {
  syncIntervalMinutes: number;
  offlineCacheLimitMB: number;
  conflictResolutionPolicy: 'Server Wins' | 'Client Wins' | 'Manual Merge';
  defaultStudyLanguage: 'English' | 'Yoruba' | 'Bilingual';
  maxMediaUploadSizeMB: number;
  apiTimeoutSeconds: number;
  maintenanceModeActive: boolean;
  maintenanceReason?: string;
  autoArchiveOutlinesSemesterEnd: boolean;
  auditLogRetentionDays: number;
  lastUpdated: string;
  updatedBy: string;
}

export interface RoleAssignmentExecution {
  id: string;
  targetMemberId: string;
  targetMemberName: string;
  targetMemberEmail: string;
  department: string;
  level: string;
  currentRole: string;
  newRole: AdminRole;
  approvalStatus: 'Approved' | 'Pending Dual Approval' | 'Executed' | 'Cancelled';
  requestedBy: string;
  approvedBy: string;
  reason: string;
  createdAt: string;
  executedAt?: string;
  executedBy?: string;
  consequences: string[];
}

export function getAuthorityLevelForRole(role: AdminRole): AuthorityLevel {
  if (role === 'President / Executive') {
    return 'GLOBAL_AUTHORITY';
  }
  if (
    role === 'VP / FS Coordinator' ||
    role === 'Publicity Coordinator' ||
    role === 'Bible Study Coordinator' ||
    role === 'General Secretary'
  ) {
    return 'DOMAIN_AUTHORITY';
  }
  return 'DELEGATED_COORDINATOR';
}

export function getAuthorityScopeForRole(role: AdminRole): {
  domain: AuthorityDomain;
  title: string;
  subtitle: string;
  isGlobal: boolean;
  isFSLead: boolean;
} {
  if (role === 'President / Executive') {
    return {
      domain: 'Global Fellowship Oversight',
      title: 'Highest Overall Authority',
      subtitle: 'Global Executive Oversight & General Governance',
      isGlobal: true,
      isFSLead: false
    };
  }
  if (role === 'VP / FS Coordinator') {
    return {
      domain: 'Foundational School',
      title: 'FS Domain Authority',
      subtitle: 'Head of Foundational School (Discipleship & Induction)',
      isGlobal: false,
      isFSLead: true
    };
  }
  if (role === 'Publicity Coordinator') {
    return {
      domain: 'Publicity & Media',
      title: 'Publicity Domain Authority',
      subtitle: 'Media Communications, Public Broadcasts & Graphics',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'Bible Study Coordinator') {
    return {
      domain: 'Bible Study & Curriculum',
      title: 'Bible Study Domain Authority',
      subtitle: 'Syllabus Development, Outlines & Discussion Facilitators',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'General Secretary') {
    return {
      domain: 'Secretariat & Official Records',
      title: 'Secretariat Domain Authority',
      subtitle: 'Official Minutes, Rosters & Secretariat Governance',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'Organizing Coordinator') {
    return {
      domain: 'Organizing & Logistics',
      title: 'Logistics Domain Authority',
      subtitle: 'Venue Arrangements, Event Scheduling & Operations',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'Drama Coordinator') {
    return {
      domain: 'Drama & Creative Arts',
      title: 'Drama Ministry Lead',
      subtitle: 'Evangelistic Scripts, Rehearsals & Production',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'Prayer Coordinator') {
    return {
      domain: 'Prayer & Intercession',
      title: 'Prayer Ministry Lead',
      subtitle: 'Intercessory Chains, Vigils & Spiritual Warfare',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'Financial Secretary') {
    return {
      domain: 'Finance & Accounts',
      title: 'Finance Administrator',
      subtitle: 'Budget Formulations, Tithes & Financial Records',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'Treasurer') {
    return {
      domain: 'Treasury & Assets',
      title: 'Treasury Officer',
      subtitle: 'Disbursements, Physical Custody & Account Balancing',
      isGlobal: false,
      isFSLead: false
    };
  }
  if (role === 'Librarian') {
    return {
      domain: 'Library & Resources',
      title: 'Resource Administrator',
      subtitle: 'Spiritual Book Catalog, E-Library & Archive Custody',
      isGlobal: false,
      isFSLead: false
    };
  }
  return {
    domain: 'General Membership',
    title: 'Fellowship Member',
    subtitle: 'Standard Member Access',
    isGlobal: false,
    isFSLead: false
  };
}



