/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Outlet, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { 
  AdminRole, 
  AdminContentItem, 
  AdminMember, 
  AuditLog, 
  LeadershipRole, 
  HandoverChecklistItem, 
  GovernanceRequest, 
  SystemHealthItem, 
  SystemLogItem, 
  SystemConfiguration, 
  RoleAssignmentExecution,
  PermissionKey,
  EffectivePermissions,
  PermissionOverride,
  VALID_ADMIN_ROLES,
  isAuthorizedAdminRole,
  normalizeAdminRole,
  resolveUserAdminRoles,
  resolveAdminPortalRoles,
  hasFSAdminAccess
} from '../../types/adminTypes';
import { 
  initialAdminContent, 
  initialAdminMembers, 
  initialAuditLogs, 
  initialLeadershipRoles, 
  initialHandoverChecklist, 
  initialGovernanceRequests, 
  initialSystemHealth, 
  initialSystemLogs, 
  initialSystemConfig, 
  initialRoleAssignments,
  computeEffectivePermissions,
  getPermissionState as calcPermissionState,
  OFFICES_REGISTRY
} from '../../data/adminData';
import { AdminHeader } from '../../components/admin/AdminHeader';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { useDevState } from '../../dev/simulations/devState';
import { APP_CONFIG } from '../../config/app.config';
import { membersService } from '../../services/members/members.service';
import { authService } from '../../services/auth/auth.service';
import { ROUTES } from '../../config/routes.config';

export interface AdminContextType {
  activeRole: AdminRole;
  setActiveRole: (role: AdminRole) => void;
  effectivePermissions: EffectivePermissions;
  hasPermission: (key: PermissionKey) => boolean;
  getPermissionState: (key: PermissionKey, officeName?: string, overrides?: PermissionOverride) => 'DEFAULT' | 'GRANTED' | 'REVOKED' | 'NONE';
  contentItems: AdminContentItem[];
  members: AdminMember[];
  auditLogs: AuditLog[];
  leadershipRoles: LeadershipRole[];
  handoverChecklist: HandoverChecklistItem[];
  governanceRequests: GovernanceRequest[];
  systemHealth: SystemHealthItem[];
  systemLogs: SystemLogItem[];
  systemConfig: SystemConfiguration;
  roleAssignments: RoleAssignmentExecution[];
  addContent: (item: Omit<AdminContentItem, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateContent: (item: AdminContentItem) => void;
  deleteContent: (id: string) => void;
  updateContentStatus: (id: string, newStatus: AdminContentItem['status'], comment?: string) => void;
  addMember: (memberData: Omit<AdminMember, 'id' | 'joinDate' | 'lastActive'>) => void;
  updateMemberRole: (memberId: string, role: AdminMember['role']) => void;
  updateMemberLevel: (memberId: string, level: string) => void;
  updateMemberSubgroup: (memberId: string, subgroup: string) => void;
  updateMemberOverrides: (memberId: string, overrides: PermissionOverride) => void;
  resetMemberAccess: (memberId: string, customNewPassword?: string) => Promise<void> | void;
  toggleMemberStatus: (memberId: string) => void;
  activeMember?: AdminMember;
  userRoles?: string[];
  addAuditLog: (action: string, target: string, details?: string) => void;
  updateLeadershipRole: (roleId: string, updates: Partial<LeadershipRole>) => void;
  toggleHandoverChecklistItem: (itemId: string) => void;
  addHandoverChecklistItem: (roleId: string, roleName: AdminRole, label: string, category: HandoverChecklistItem['category']) => void;
  executeExecutiveHandover: (incomingList: Array<{ memberId: string; name: string; officeName: string }>) => void;
  approveGovernanceRequest: (requestId: string, comment?: string) => void;
  rejectGovernanceRequest: (requestId: string, reason: string) => void;
  executeGovernanceAction: (requestId: string) => void;
  refreshHealthDiagnostics: () => void;
  updateSystemHealthStatus: (healthId: string, status: SystemHealthItem['status'], details?: string) => void;
  addSystemLog: (severity: SystemLogItem['severity'], component: SystemLogItem['component'], event: string, status: SystemLogItem['status'], message: string, details?: string) => void;
  clearSystemLogs: () => void;
  updateSystemConfig: (updates: Partial<SystemConfiguration>) => void;
  executeRoleAssignment: (assignmentId: string) => void;
}

let globalIdCounter = 0;
const generateUniqueId = (prefix: string = 'id'): string => {
  globalIdCounter += 1;
  const rand = Math.random().toString(36).substring(2, 9);
  const time = Date.now();
  const perf = typeof performance !== 'undefined' ? Math.floor(performance.now() * 100) : 0;
  return `${prefix}-${time}-${globalIdCounter}-${rand}-${perf}`;
};

const sanitizeListWithIds = <T extends { id: string }>(list: T[], prefix: string): T[] => {
  const seenIds = new Set<string>();
  return list.map((item, idx) => {
    if (!item.id || seenIds.has(item.id)) {
      const uniqueId = generateUniqueId(`${prefix}-${idx}`);
      seenIds.add(uniqueId);
      return { ...item, id: uniqueId };
    }
    seenIds.add(item.id);
    return item;
  });
};

export const AdminLayout: React.FC = () => {
  const devState = useDevState();
  const navigate = useNavigate();
  const location = useLocation();

  // Perform Admin Portal Authorization Entry Guard
  // In production mode (!useMockServices), never trust cached localStorage for admin authorization prior to /api/auth/me verification.
  const [userSession, setUserSession] = useState<any>(() => {
    if (!APP_CONFIG.features.useMockServices) {
      return null;
    }
    try {
      const saved = localStorage.getItem('asf_user_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isVerifyingSession, setIsVerifyingSession] = useState<boolean>(() => {
    return !APP_CONFIG.features.useMockServices;
  });

  const [authVerificationError, setAuthVerificationError] = useState<string | null>(null);

  const verifyAdminSession = useCallback(() => {
    if (APP_CONFIG.features.useMockServices) {
      setIsVerifyingSession(false);
      setAuthVerificationError(null);
      return () => {};
    }

    let isMounted = true;
    setIsVerifyingSession(true);
    setAuthVerificationError(null);

    authService.getMe()
      .then((verifiedUser) => {
        if (!isMounted) return;
        setAuthVerificationError(null);
        if (!verifiedUser) {
          setUserSession(null);
        } else {
          setUserSession(verifiedUser);
        }
      })
      .catch((err: any) => {
        if (!isMounted) return;
        setUserSession(null);
        setAuthVerificationError(
          err?.message || 'Unable to verify administrative session with the server.'
        );
      })
      .finally(() => {
        if (isMounted) {
          setIsVerifyingSession(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Validate session against authoritative backend when mock services are disabled
  useEffect(() => {
    const cleanup = verifyAdminSession();
    return cleanup;
  }, [verifyAdminSession]);

  const authorizedUserAdminRoles: AdminRole[] = useMemo(() => {
    return resolveAdminPortalRoles(userSession);
  }, [userSession]);

  const userRolesList: string[] = useMemo(() => {
    const rawRoles: string[] = Array.isArray(userSession?.roles) ? userSession.roles : [];
    return Array.from(new Set([...authorizedUserAdminRoles, ...rawRoles]));
  }, [userSession, authorizedUserAdminRoles]);

  const adminRoleInSession: AdminRole | undefined = authorizedUserAdminRoles[0];
  const simulatedRole = APP_CONFIG.features.enableDevSimulations && devState.simulatedRoleOverride
    ? normalizeAdminRole(devState.simulatedRoleOverride)
    : null;
  const effectiveCurrentRole = simulatedRole || adminRoleInSession;

  const [activeRole, setActiveRoleState] = useState<AdminRole>(() => {
    if (effectiveCurrentRole && isAuthorizedAdminRole(effectiveCurrentRole)) {
      return effectiveCurrentRole;
    }
    return 'President / Executive';
  });

  const setActiveRole = (nextRole: AdminRole) => {
    const normalized = normalizeAdminRole(nextRole);
    if (!normalized) return;
    if (APP_CONFIG.features.enableDevSimulations || authorizedUserAdminRoles.includes(normalized)) {
      setActiveRoleState(normalized);
    }
  };

  // Keep activeRole synchronized with simulated role or authenticated session role changes
  useEffect(() => {
    if (simulatedRole && isAuthorizedAdminRole(simulatedRole)) {
      setActiveRoleState(simulatedRole);
    } else if (adminRoleInSession && !authorizedUserAdminRoles.includes(activeRole)) {
      setActiveRoleState(adminRoleInSession);
    }
  }, [simulatedRole, adminRoleInSession, authorizedUserAdminRoles, activeRole]);

  // Synchronously resolve the active role so initial render after session verification uses the user's actual portal role
  const syncedActiveRole: AdminRole = useMemo(() => {
    if (simulatedRole && isAuthorizedAdminRole(simulatedRole)) {
      return simulatedRole;
    }
    if (adminRoleInSession && !authorizedUserAdminRoles.includes(activeRole)) {
      return adminRoleInSession;
    }
    return activeRole;
  }, [simulatedRole, adminRoleInSession, authorizedUserAdminRoles, activeRole]);

  const hasAnyAdminRole = simulatedRole
    ? isAuthorizedAdminRole(simulatedRole)
    : authorizedUserAdminRoles.length > 0;

  const isActiveRoleAuthorized = isAuthorizedAdminRole(syncedActiveRole);

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Local storage persisted Admin Content Store (never seed mock content in live mode)
  const [contentItems, setContentItems] = useState<AdminContentItem[]>(() => {
    try {
      const saved = localStorage.getItem('asf_admin_content');
      if (saved) {
        return sanitizeListWithIds(JSON.parse(saved), 'admin-item');
      }
      return APP_CONFIG.features.useMockServices
        ? sanitizeListWithIds(initialAdminContent, 'admin-item')
        : [];
    } catch {
      return APP_CONFIG.features.useMockServices
        ? sanitizeListWithIds(initialAdminContent, 'admin-item')
        : [];
    }
  });

  // Local storage persisted Admin Members Store (never seed mock members in live mode)
  const [members, setMembers] = useState<AdminMember[]>(() => {
    try {
      const saved = localStorage.getItem('asf_admin_members');
      if (saved) {
        return sanitizeListWithIds(JSON.parse(saved), 'user');
      }
      return APP_CONFIG.features.useMockServices
        ? sanitizeListWithIds(initialAdminMembers, 'user')
        : [];
    } catch {
      return APP_CONFIG.features.useMockServices
        ? sanitizeListWithIds(initialAdminMembers, 'user')
        : [];
    }
  });

  // Audit logs store (never seed mock audit logs in live mode)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    if (!APP_CONFIG.features.useMockServices) {
      return [];
    }
    try {
      const saved = localStorage.getItem('asf_admin_audit');
      const parsed = saved ? JSON.parse(saved) : initialAuditLogs;
      return sanitizeListWithIds(parsed, 'audit');
    } catch {
      return sanitizeListWithIds(initialAuditLogs, 'audit');
    }
  });

  // Leadership roles store (never seed mock leadership roles in live mode)
  const [leadershipRoles, setLeadershipRoles] = useState<LeadershipRole[]>(() => {
    if (!APP_CONFIG.features.useMockServices) {
      return [];
    }
    try {
      const saved = localStorage.getItem('asf_admin_leadership');
      const parsed = saved ? JSON.parse(saved) : initialLeadershipRoles;
      return sanitizeListWithIds(parsed, 'role');
    } catch {
      return sanitizeListWithIds(initialLeadershipRoles, 'role');
    }
  });

  // Handover checklist store (no localStorage or mock state persistence)
  const [handoverChecklist, setHandoverChecklist] = useState<HandoverChecklistItem[]>([]);

  // Governance requests store (no localStorage or mock state persistence)
  const [governanceRequests, setGovernanceRequests] = useState<GovernanceRequest[]>([]);

  // Batch 07 Stores (strictly isolated from live mode)
  const [systemHealth, setSystemHealth] = useState<SystemHealthItem[]>(() => {
    if (!APP_CONFIG.features.useMockServices) {
      return [];
    }
    try {
      const saved = localStorage.getItem('asf_admin_health');
      const parsed = saved ? JSON.parse(saved) : initialSystemHealth;
      return sanitizeListWithIds(parsed, 'health');
    } catch {
      return sanitizeListWithIds(initialSystemHealth, 'health');
    }
  });

  const [systemLogs, setSystemLogs] = useState<SystemLogItem[]>(() => {
    if (!APP_CONFIG.features.useMockServices) {
      return [];
    }
    try {
      const saved = localStorage.getItem('asf_admin_logs');
      const parsed = saved ? JSON.parse(saved) : initialSystemLogs;
      return sanitizeListWithIds(parsed, 'log');
    } catch {
      return sanitizeListWithIds(initialSystemLogs, 'log');
    }
  });

  const [systemConfig, setSystemConfigState] = useState<SystemConfiguration>(() => {
    if (!APP_CONFIG.features.useMockServices) {
      return {
        defaultBibleTranslation: '',
        activeAcademicSession: '',
        maintenanceModeActive: false,
        allowPublicRegistration: false,
        allowUserThemeSwitching: false,
        autoBackupFrequency: 'Manual',
        retentionPolicyDays: 0,
        lastUpdated: 'Unavailable (Live backend)',
        updatedBy: 'Live configuration endpoint not connected',
      };
    }
    try {
      const saved = localStorage.getItem('asf_admin_config');
      return saved ? JSON.parse(saved) : initialSystemConfig;
    } catch {
      return initialSystemConfig;
    }
  });

  const [roleAssignments, setRoleAssignments] = useState<RoleAssignmentExecution[]>(() => {
    if (!APP_CONFIG.features.useMockServices) {
      return [];
    }
    try {
      const saved = localStorage.getItem('asf_admin_role_exec');
      const parsed = saved ? JSON.parse(saved) : initialRoleAssignments;
      return sanitizeListWithIds(parsed, 'exec');
    } catch {
      return sanitizeListWithIds(initialRoleAssignments, 'exec');
    }
  });

  // Calculate effective permissions for active persona
  const activeMember = members.find(m => m.office === syncedActiveRole || m.role === syncedActiveRole);
  const hasTechnicalHeadCapability = useMemo(() => {
    if (Array.isArray(userSession?.capabilities)) {
      return userSession.capabilities.some((c: unknown) => {
        const val = typeof c === 'string' ? c.trim().toLowerCase() : String((c as any)?.id || (c as any)?.name || '').trim().toLowerCase();
        return val === 'technical_head' || val === 'technical_admin';
      });
    }
    return syncedActiveRole === 'Technical Administrator';
  }, [userSession, syncedActiveRole]);

  const effectivePermissions = useMemo(() => {
    const baseOverrides: PermissionOverride = {
      granted: [...(activeMember?.permissionOverrides?.granted || [])],
      revoked: [...(activeMember?.permissionOverrides?.revoked || [])],
    };

    if (hasTechnicalHeadCapability && !baseOverrides.granted.includes('system.technicalAdmin')) {
      baseOverrides.granted.push('system.technicalAdmin');
    }

    const perms = computeEffectivePermissions(syncedActiveRole, baseOverrides);

    // Enforce authoritative FS access rules:
    // Only the Vice President office (VP / FS Coordinator) has administrative access to FS endpoints.
    // Technical Administrator, President, and Publicity Coordinator have NO FS access.
    const fsKeys: PermissionKey[] = [
      'foundationalSchool.view',
      'foundationalSchool.manage',
      'fs.students.view',
      'fs.students.manage',
      'fs.teachers.assign',
      'fs.admissions.review',
      'fs.classes.manage',
      'fs.materials.manage'
    ];

    const isRoleEligibleForFS = syncedActiveRole === 'VP / FS Coordinator';

    const isAuthoritativeFSAllowed = simulatedRole
      ? simulatedRole === 'VP / FS Coordinator'
      : (isRoleEligibleForFS && hasFSAdminAccess(userSession));

    for (const fk of fsKeys) {
      perms[fk] = Boolean(perms[fk] && isAuthoritativeFSAllowed);
    }

    return perms;
  }, [syncedActiveRole, activeMember, hasTechnicalHeadCapability, simulatedRole, userSession]);

  const hasPermission = (key: PermissionKey): boolean => {
    return !!effectivePermissions[key];
  };

  const getPermissionState = (
    key: PermissionKey,
    officeName?: string,
    overrides?: PermissionOverride
  ): 'DEFAULT' | 'GRANTED' | 'REVOKED' | 'NONE' => {
    return calcPermissionState(key, officeName || activeRole, overrides || activeMember?.permissionOverrides);
  };

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_content', JSON.stringify(contentItems));
  }, [contentItems]);

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_members', JSON.stringify(members));
  }, [members]);

  // When connected to the backend for authorized non-President admin roles that have members.view
  const canViewMembersDirectory = Boolean(effectivePermissions['members.view']);
  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices && !isVerifyingSession && !canViewMembersDirectory) {
      setMembers([]);
      return;
    }

    if (
      !APP_CONFIG.features.useMockServices &&
      !isVerifyingSession &&
      hasAnyAdminRole &&
      canViewMembersDirectory &&
      activeRole !== 'President / Executive'
    ) {
      membersService.getMembers({ limit: 100 })
        .then(result => {
          const memberList = result?.data || (result as any)?.members;
          if (Array.isArray(memberList)) {
            const backendMembers: AdminMember[] = memberList.map((m: any) => ({
              id: m.id,
              name: m.name || m.fullName || `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.email,
              email: m.email || '',
              phone: m.phone || '',
              role: (m.role || m.roles?.[0] || 'Member') as any,
              level: m.level || m.academicLevel || '100L',
              status: m.status || (m.accountStatus === 'suspended' ? 'Suspended' : (m.accountStatus === 'inactive' ? 'Inactive' : 'Active')),
              joinDate: m.joinDate || (m.createdAt ? new Date(m.createdAt).toLocaleDateString() : 'Recent'),
              lastActive: m.lastActive || 'Recently',
              department: m.department || '',
              faculty: m.faculty || '',
              subgroup: m.subgroup || 'General Member',
            }));
            setMembers(backendMembers);
          }
        })
        .catch(err => {
          console.warn('Real backend members fetch error in AdminLayout:', err);
        });
    }
  }, [activeRole, isVerifyingSession, hasAnyAdminRole, canViewMembersDirectory]);

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_audit', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_leadership', JSON.stringify(leadershipRoles));
  }, [leadershipRoles]);

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_health', JSON.stringify(systemHealth));
  }, [systemHealth]);

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_logs', JSON.stringify(systemLogs));
  }, [systemLogs]);

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_config', JSON.stringify(systemConfig));
  }, [systemConfig]);

  useEffect(() => {
    if (!APP_CONFIG.features.useMockServices) return;
    localStorage.setItem('asf_admin_role_exec', JSON.stringify(roleAssignments));
  }, [roleAssignments]);

  const addAuditLog = (action: string, target: string, details?: string) => {
    const newLog: AuditLog = {
      id: generateUniqueId('audit'),
      timestamp: 'Just now',
      actor: 'Current Admin',
      actorRole: activeRole,
      action,
      target,
      details
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const addContent = (itemData: Omit<AdminContentItem, 'id' | 'createdAt' | 'updatedAt'>): string => {
    const id = generateUniqueId('admin-item');
    const newItem: AdminContentItem = {
      ...itemData,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setContentItems(prev => [newItem, ...prev]);
    addAuditLog('Created Content', newItem.title, `Type: ${newItem.type}, Status: ${newItem.status}`);
    return id;
  };

  const updateContent = (updatedItem: AdminContentItem) => {
    setContentItems(prev => prev.map(item => item.id === updatedItem.id ? { ...updatedItem, updatedAt: new Date().toISOString() } : item));
    addAuditLog('Updated Content', updatedItem.title, `Status: ${updatedItem.status}`);
  };

  const deleteContent = (id: string) => {
    const targetItem = contentItems.find(i => i.id === id);
    setContentItems(prev => prev.filter(item => item.id !== id));
    if (targetItem) {
      addAuditLog('Deleted Content', targetItem.title, `Removed from library`);
    }
  };

  const updateContentStatus = (id: string, newStatus: AdminContentItem['status'], comment?: string) => {
    setContentItems(prev => prev.map(item => {
      if (item.id === id) {
        const reviewComments = comment ? [...(item.reviewComments || []), comment] : item.reviewComments;
        return {
          ...item,
          status: newStatus,
          isPublished: newStatus === 'Published',
          reviewComments,
          updatedAt: new Date().toISOString()
        };
      }
      return item;
    }));
    
    const targetItem = contentItems.find(i => i.id === id);
    addAuditLog(`Changed Status to ${newStatus}`, targetItem ? targetItem.title : id, comment);
  };

  const addMember = (memberData: Omit<AdminMember, 'id' | 'joinDate' | 'lastActive'>) => {
    const newId = generateUniqueId('user');
    const newMember: AdminMember = {
      ...memberData,
      id: newId,
      joinDate: new Date().toISOString().split('T')[0],
      lastActive: 'Just now'
    };
    setMembers(prev => [newMember, ...prev]);
    addAuditLog('Registered Member', newMember.name, `Added to ${newMember.department} (${newMember.level})`);
  };

  const updateMemberRole = (memberId: string, role: AdminMember['role']) => {
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, role, office: role, isExecutive: OFFICES_REGISTRY.some(o => o.name === role) } : m));
    const target = members.find(m => m.id === memberId);
    addAuditLog('Updated Member Office/Role', target ? target.name : memberId, `New Office: ${role}`);
  };

  const updateMemberLevel = (memberId: string, level: string) => {
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, level } : m));
    const target = members.find(m => m.id === memberId);
    addAuditLog('Overrode Academic Level', target ? target.name : memberId, `New Level: ${level}`);
  };

  const updateMemberSubgroup = (memberId: string, subgroup: string) => {
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, subgroup } : m));
    const target = members.find(m => m.id === memberId);
    addAuditLog('Updated Member Subgroup', target ? target.name : memberId, `New Subgroup: ${subgroup}`);
  };

  const updateMemberOverrides = (memberId: string, overrides: PermissionOverride) => {
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, permissionOverrides: overrides } : m));
    const target = members.find(m => m.id === memberId);
    addAuditLog('Updated Permission Overrides', target ? target.name : memberId, `Granted: ${overrides.granted.length}, Revoked: ${overrides.revoked.length}`);
  };

  const resetMemberAccess = async (memberId: string, customNewPassword?: string) => {
    const target = members.find(m => m.id === memberId);
    if (!target) return;
    if (customNewPassword) {
      try {
        await membersService.resetPassword(memberId, customNewPassword);
        addAuditLog('Admin Reset Member Password', target.name, 'Password reset by administrator');
        addSystemLog('Info', 'Auth Service', 'Member Password Reset', '200 OK', `Direct password reset applied for ${target.email}`);
        return;
      } catch (err: any) {
        addSystemLog('Error', 'Auth Service', 'Password Reset Failed', '500 Server Error', err.message);
        throw err;
      }
    }
    addAuditLog('Dispatched Access Recovery Link', target.name, `Secure reset link sent to ${target.email}`);
    addSystemLog('Info', 'Auth Service', 'Access Recovery Dispatched', '200 OK', `One-time login recovery link dispatched to ${target.email}`);
  };

  const toggleMemberStatus = (memberId: string) => {
    setMembers(prev => prev.map(m => {
      if (m.id === memberId) {
        const newStatus = m.status === 'Active' ? 'Suspended' : 'Active';
        return { ...m, status: newStatus };
      }
      return m;
    }));
  };

  const updateLeadershipRole = (roleId: string, updates: Partial<LeadershipRole>) => {
    setLeadershipRoles(prev => prev.map(r => r.id === roleId ? { ...r, ...updates, lastUpdated: 'Just now' } : r));
    const target = leadershipRoles.find(r => r.id === roleId);
    addAuditLog('Updated Leadership Role', target ? target.roleName : roleId, `Updated properties: ${Object.keys(updates).join(', ')}`);
  };

  const toggleHandoverChecklistItem = (itemId: string) => {
    setHandoverChecklist(prev => prev.map(item => {
      if (item.id === itemId) {
        const updated = { ...item, completed: !item.completed, updatedAt: 'Just now' };
        return updated;
      }
      return item;
    }));
  };

  const addHandoverChecklistItem = (roleId: string, roleName: AdminRole, label: string, category: HandoverChecklistItem['category']) => {
    const newItem: HandoverChecklistItem = {
      id: generateUniqueId('chk'),
      roleId,
      roleName,
      label,
      category,
      completed: false,
      updatedAt: 'Just now'
    };
    setHandoverChecklist(prev => [...prev, newItem]);
    addAuditLog('Added Continuity Item', roleName, label);
  };

  const executeExecutiveHandover = (incomingList: Array<{ memberId: string; name: string; officeName: string }>) => {
    // Re-assign leadership roles and member offices
    incomingList.forEach(inc => {
      // Find matching leadership role
      setLeadershipRoles(prev => prev.map(lr => {
        if (lr.roleName === inc.officeName) {
          const targetMember = members.find(m => m.id === inc.memberId || m.name.toLowerCase() === inc.name.toLowerCase());
          return {
            ...lr,
            status: 'Active',
            handoverStatus: 'Ready',
            handoverReadinessPercent: 100,
            lastUpdated: 'Just now',
            assignedMember: {
              id: targetMember ? targetMember.id : generateUniqueId('inc'),
              name: inc.name,
              email: targetMember ? targetMember.email : `${inc.name.toLowerCase().replace(/\s+/g, '.')}@asf-futa.org`,
              department: targetMember ? targetMember.department : 'Engineering',
              level: targetMember ? targetMember.level : '400 Level'
            }
          };
        }
        return lr;
      }));

      // Update member office
      setMembers(prev => prev.map(m => {
        if (m.id === inc.memberId || m.name.toLowerCase() === inc.name.toLowerCase()) {
          return {
            ...m,
            office: inc.officeName,
            isExecutive: true,
            role: inc.officeName as AdminRole,
            permissionOverrides: { granted: [], revoked: [] } // Reset overrides for new tenure
          };
        } else if (m.office === inc.officeName) {
          // Outgoing officer returns to regular member
          return {
            ...m,
            office: undefined,
            isExecutive: false,
            role: 'Member'
          };
        }
        return m;
      }));
    });

    addAuditLog('Executed Executive Council Handover', 'Executive Committee Succession', `Transferred ${incomingList.length} executive offices.`);
    addSystemLog('Success', 'Auth Service', 'Executive Succession Executed', '200 OK', `Successfully updated Executive Committee roster and default office permissions.`);
  };

  const approveGovernanceRequest = (requestId: string, comment?: string) => {
    setGovernanceRequests(prev => prev.map(req => {
      if (req.id === requestId) {
        const newApproval = {
          approverName: 'Current Administrator',
          approverRole: activeRole,
          approvedAt: new Date().toISOString(),
          comments: comment || 'Approved in governance review.'
        };
        const updatedApprovals = [...req.currentApprovals, newApproval];
        const isFullyApproved = updatedApprovals.length >= req.requiredApprovals;
        const newStatus = isFullyApproved ? 'Approved' : 'Under Review';
        return {
          ...req,
          currentApprovals: updatedApprovals,
          status: newStatus
        };
      }
      return req;
    }));
    
    const targetReq = governanceRequests.find(r => r.id === requestId);
    addAuditLog('Approved Governance Request', targetReq ? targetReq.type : requestId, comment);
  };

  const rejectGovernanceRequest = (requestId: string, reason: string) => {
    setGovernanceRequests(prev => prev.map(req => {
      if (req.id === requestId) {
        return { ...req, status: 'Rejected' };
      }
      return req;
    }));
    const targetReq = governanceRequests.find(r => r.id === requestId);
    addAuditLog('Rejected Governance Request', targetReq ? targetReq.type : requestId, `Reason: ${reason}`);
  };

  const executeGovernanceAction = (requestId: string) => {
    const req = governanceRequests.find(r => r.id === requestId);
    if (!req) return;

    if (req.type === 'Bible Study Deletion' && req.targetId) {
      deleteContent(req.targetId);
    }

    setGovernanceRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'Completed/Deleted' } : r));
    addAuditLog('Executed Governance Action', req.target, `Action type: ${req.type}`);
  };

  const refreshHealthDiagnostics = () => {
    setSystemHealth(prev => prev.map(item => ({
      ...item,
      lastChecked: 'Just now',
      latencyMs: Math.floor(Math.random() * 30) + 15
    })));
    addAuditLog('Triggered Health Check', 'All System Dependencies', 'Manual diagnostic ping completed.');
  };

  const updateSystemHealthStatus = (healthId: string, status: SystemHealthItem['status'], details?: string) => {
    setSystemHealth(prev => prev.map(item => {
      if (item.id === healthId) {
        return {
          ...item,
          status,
          diagnosticDetails: details || item.diagnosticDetails,
          lastChecked: 'Just now'
        };
      }
      return item;
    }));
    const target = systemHealth.find(h => h.id === healthId);
    addAuditLog('Updated System Health State', target ? target.name : healthId, `New State: ${status}`);
  };

  const addSystemLog = (
    severity: SystemLogItem['severity'],
    component: SystemLogItem['component'],
    event: string,
    status: SystemLogItem['status'],
    message: string,
    details?: string
  ) => {
    const newLog: SystemLogItem = {
      id: generateUniqueId('log'),
      timestamp: 'Just now',
      severity,
      component,
      event,
      status,
      message,
      details
    };
    setSystemLogs(prev => [newLog, ...prev]);
  };

  const clearSystemLogs = () => {
    setSystemLogs([]);
    addAuditLog('Cleared System Logs', 'Technical Logs Archive', 'Purged all temporary operational logs.');
  };

  const updateSystemConfig = (updates: Partial<SystemConfiguration>) => {
    const updated = {
      ...systemConfig,
      ...updates,
      lastUpdated: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + `, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      updatedBy: `Current Admin (${activeRole})`
    };
    setSystemConfigState(updated);
    addAuditLog('Updated System Configuration', 'Global Platform Settings', `Modified fields: ${Object.keys(updates).join(', ')}`);
  };

  const executeRoleAssignment = (assignmentId: string) => {
    const targetAssignment = roleAssignments.find(a => a.id === assignmentId);
    if (!targetAssignment) return;

    setRoleAssignments(prev => prev.map(a => a.id === assignmentId ? {
      ...a,
      approvalStatus: 'Executed',
      executedAt: new Date().toISOString(),
      executedBy: `Current Admin (${activeRole})`
    } : a));

    updateMemberRole(targetAssignment.targetMemberId, targetAssignment.newRole);

    addAuditLog('Executed Role Assignment', targetAssignment.targetMemberName, `Elevated to ${targetAssignment.newRole}`);
    addSystemLog('Success', 'Auth Service', 'Role Elevation Executed', '200 OK', `Successfully updated role for ${targetAssignment.targetMemberName} to ${targetAssignment.newRole}.`);
  };

  const adminContextValue: AdminContextType = {
    activeRole: syncedActiveRole,
    setActiveRole,
    effectivePermissions,
    hasPermission,
    getPermissionState,
    contentItems,
    members,
    auditLogs,
    leadershipRoles,
    handoverChecklist,
    governanceRequests,
    systemHealth,
    systemLogs,
    systemConfig,
    roleAssignments,
    addContent,
    updateContent,
    deleteContent,
    updateContentStatus,
    addMember,
    updateMemberRole,
    updateMemberLevel,
    updateMemberSubgroup,
    updateMemberOverrides,
    resetMemberAccess,
    toggleMemberStatus,
    activeMember,
    userRoles: userRolesList,
    addAuditLog,
    updateLeadershipRole,
    toggleHandoverChecklistItem,
    addHandoverChecklistItem,
    executeExecutiveHandover,
    approveGovernanceRequest,
    rejectGovernanceRequest,
    executeGovernanceAction,
    refreshHealthDiagnostics,
    updateSystemHealthStatus,
    addSystemLog,
    clearSystemLogs,
    updateSystemConfig,
    executeRoleAssignment
  };

  if (isVerifyingSession && !simulatedRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF9]" id="admin-verifying-session">
        <div className="w-8 h-8 border-2 border-[#5B0617] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // If authoritative session verification failed due to network/backend unavailability, block admin access and show retry state
  if (authVerificationError && !simulatedRole) {
    return (
      <div
        className="min-h-screen flex items-center justify-center bg-[#FDFBF9] p-6"
        id="admin-auth-unavailable"
        role="alert"
      >
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-8 max-w-md w-full shadow-sm text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 mx-auto flex items-center justify-center">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700">
              AUTHORIZATION SERVICE UNAVAILABLE
            </span>
            <h2 className="text-lg font-serif font-bold text-[#18181B]">
              Unable to Verify Administrative Access
            </h2>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Administrative workspaces require live verification with the server. Cached browser data cannot be used to grant administrative privileges while offline or when the authentication service is unreachable.
            </p>
            <p className="text-[11px] text-[#71717A]">
              {authVerificationError}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={verifyAdminSession}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#5B0617] text-white text-xs font-semibold hover:bg-[#450411] transition-colors"
            >
              Retry Verification
            </button>
            <button
              type="button"
              onClick={() => navigate('/home', { replace: true })}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#E4E4E7] text-[#18181B] text-xs font-semibold hover:bg-[#F4F4F5] transition-colors"
            >
              Return to Member App
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If unauthenticated (no userSession and no dev simulation), redirect to sign-in
  if (!userSession && !simulatedRole) {
    return <Navigate to={ROUTES.SIGN_IN} state={{ from: location }} replace />;
  }

  // If user session has no authorized admin roles, OR if activeRole is not an authorized admin role:
  // IMMEDIATELY RETURN TO MEMBER APP (DO NOT RENDER ADMIN PORTAL)
  if (!hasAnyAdminRole || !isActiveRoleAuthorized) {
    return <Navigate to="/home" replace />;
  }

  return (
    <div className="min-h-screen bg-[#FDFBF9] text-[#18181B] flex flex-col font-sans" id="asf-admin-app-root">
      {/* Admin Top Header */}
      <AdminHeader 
        activeRole={syncedActiveRole}
        onRoleChange={setActiveRole}
        availableRoles={authorizedUserAdminRoles}
        onToggleMobileNav={() => setIsMobileNavOpen(!isMobileNavOpen)}
        isMobileNavOpen={isMobileNavOpen}
      />

      {/* Main Container Layout */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto flex">
        {/* Left Sidebar */}
        <AdminSidebar 
          activeRole={syncedActiveRole}
          isMobileOpen={isMobileNavOpen}
          onCloseMobile={() => setIsMobileNavOpen(false)}
          hasPermission={hasPermission}
        />

        {/* Content Canvas */}
        <main className="flex-1 p-3 sm:p-5 lg:p-8 min-w-0 overflow-y-auto">
          <Outlet context={adminContextValue} />
        </main>
      </div>
    </div>
  );
};
