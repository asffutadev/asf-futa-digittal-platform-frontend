/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  FSMaterial, 
  FSAdmission, 
  FSAdmissionAdminView, 
  FSAdmissionReviewAction,
  ApplyFSAdmissionPayload,
  ReviewFSAdmissionPayload,
  FSManualUploadResult,
  FSStudentRosterItem,
  FSStudentWithdrawResult,
  FSClass,
  CreateFSClassPayload,
  UpdateFSClassPayload,
  FinalizeFSClassPayload,
  FinalizeFSClassResult,
  FSTeacherAssignment,
  AssignFSTeacherPayload,
  RemoveFSTeacherResult,
  EligibleFSTeacher,
  FSAcademicSession,
  FSManualInfo,
  PaginatedEligibleTeachers,
  EligibleTeachersMeta,
} from '../../types';
import { mockFSMaterials } from '../../data/fsData';
import { initialFSAdmissions, initialFSStudents } from '../../data/fsAdminData';
import { APP_CONFIG } from '../../config/app.config';
import { apiClient } from '../api/client';

export const MAX_FS_MANUAL_SIZE_BYTES = 20 * 1024 * 1024; // 20 MiB

let mockClassesStore: FSClass[] = [
  {
    id: 'class-2025-a',
    name: '2025/2026 Cohort Alpha',
    academicSession: '2025/2026',
    isActive: true,
    createdBy: 'vp-mock',
    createdAt: '2025-10-15T10:00:00.000Z',
    updatedAt: '2025-10-15T10:00:00.000Z',
  },
  {
    id: 'class-2024-archive',
    name: '2024/2025 Cohort Alpha',
    academicSession: '2024/2025',
    isActive: false,
    createdBy: 'vp-mock',
    createdAt: '2024-10-15T10:00:00.000Z',
    updatedAt: '2025-07-15T10:00:00.000Z',
  },
];

let mockTeacherAssignmentsStore: FSTeacherAssignment[] = [
  {
    id: 'ft-assign-1',
    userId: 'usr-teacher-1',
    classId: 'class-2025-a',
    teacherName: 'Bro. David Adeleke',
    teacherEmail: 'david.adeleke@futa.edu.ng',
    className: '2025/2026 Cohort Alpha',
    academicSession: '2025/2026',
    assignedBy: 'vp-mock',
    createdAt: '2025-10-16T09:00:00.000Z',
  },
];

export function resolveFSClassIsActive(raw: any): boolean {
  if (typeof raw?.isActive === 'boolean') {
    return raw.isActive;
  }

  if (typeof raw?.status === 'string') {
    const normalizedStatus = raw.status.trim().toLowerCase();
    if (normalizedStatus === 'active') {
      return true;
    }
    if (normalizedStatus === 'archived') {
      return false;
    }
  }

  return false;
}

export function normalizeFSClass(raw: any): FSClass {
  return {
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? ''),
    academicSessionId: raw?.academicSessionId ?? raw?.academic_session_id ?? undefined,
    academicSession: String(raw?.academicSession ?? raw?.session?.name ?? raw?.academicSessionId ?? ''),
    semester: raw?.semester ?? undefined,
    teacherCap: raw?.teacherCap !== undefined ? raw.teacherCap : (raw?.teacher_cap !== undefined ? raw.teacher_cap : undefined),
    description: raw?.description ?? null,
    isActive: resolveFSClassIsActive(raw),
    createdBy: raw?.createdBy ?? null,
    createdAt: String(raw?.createdAt ?? new Date().toISOString()),
    updatedAt: raw?.updatedAt ? String(raw.updatedAt) : undefined,
  };
}

function normalizeFSTeacherAssignment(raw: any): FSTeacherAssignment {
  return {
    id: String(raw?.id ?? ''),
    userId: String(raw?.userId ?? raw?.teacherId ?? ''),
    classId: String(raw?.classId ?? ''),
    teacherName: raw?.teacherName ?? raw?.name ?? raw?.user?.name ?? undefined,
    teacherEmail: raw?.teacherEmail ?? raw?.email ?? raw?.user?.email ?? undefined,
    className: raw?.className ?? raw?.class?.name ?? undefined,
    academicSession: raw?.academicSession ?? raw?.class?.academicSession ?? undefined,
    assignedBy: raw?.assignedBy ?? null,
    createdAt: String(raw?.createdAt ?? new Date().toISOString()),
  };
}

export const fsService = {
  /**
   * Apply for Fellowship School (Student)
   * Connects to backend: POST /api/fs/admissions
   */
  async applyForAdmission(payload: ApplyFSAdmissionPayload = {}): Promise<FSAdmission> {
    if (APP_CONFIG.features.useMockServices) {
      const mockResult: FSAdmission = {
        id: `adm-${Date.now()}`,
        userId: 'usr-mock-student',
        testimony: payload.testimony ? payload.testimony.trim() : null,
        status: 'Pending',
        assignedClassId: null,
        reviewedBy: null,
        reviewedAt: null,
        reviewNotes: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return mockResult;
    }

    const body: { testimony?: string } = {};
    if (payload.testimony && payload.testimony.trim().length > 0) {
      body.testimony = payload.testimony.trim();
    }

    const res = await apiClient.post<FSAdmission>('/api/fs/admissions', body);
    return res.data;
  },

  /**
   * View FS Applications (Vice President / FS Coordinator)
   * Connects to backend: GET /api/fs/admissions/admin
   * Authorized: Vice President office only
   * Query: ?status=Pending | Approved | Rejected (optional)
   */
  async getAdminAdmissions(statusFilter?: string): Promise<FSAdmissionAdminView[]> {
    if (APP_CONFIG.features.useMockServices) {
      const mapped: FSAdmissionAdminView[] = initialFSAdmissions.map(adm => {
        let mappedStatus: 'Pending' | 'Approved' | 'Rejected' | string = adm.status;
        if (adm.status === 'Pending Review' || adm.status === 'Interview Scheduled') {
          mappedStatus = 'Pending';
        } else if (adm.status === 'Declined') {
          mappedStatus = 'Rejected';
        }

        return {
          id: adm.id,
          userId: `usr-${adm.id}`,
          applicantName: adm.applicantName,
          applicantEmail: adm.email,
          applicantLevel: adm.academicLevel,
          testimony: adm.salvationTestimonySummary || null,
          status: mappedStatus,
          assignedClassId: null,
          reviewedBy: adm.reviewedBy || null,
          reviewedAt: adm.reviewedBy ? new Date().toISOString() : null,
          reviewNotes: adm.reviewerNotes || null,
          createdAt: adm.applicationDate,
        };
      });

      if (statusFilter && statusFilter !== 'ALL') {
        return mapped.filter(a => a.status.toLowerCase() === statusFilter.toLowerCase());
      }
      return mapped;
    }

    let url = '/api/fs/admissions/admin';
    if (statusFilter && statusFilter !== 'ALL') {
      const params = new URLSearchParams({ status: statusFilter });
      url += `?${params.toString()}`;
    }

    const res = await apiClient.get<FSAdmissionAdminView[]>(url);
    return Array.isArray(res.data) ? res.data : [];
  },

  /**
   * Review FS Admission Application (Vice President / FS Coordinator)
   * PATCH /api/fs/admissions/admin/:id/review
   * Payload: { action: 'approve' | 'reject', classId?: string, reviewNotes?: string }
   */
  async reviewAdmission(id: string, payload: ReviewFSAdmissionPayload): Promise<FSAdmission> {
    if (APP_CONFIG.features.useMockServices) {
      return {
        id,
        userId: `usr-${id}`,
        testimony: null,
        status: payload.action === 'approve' ? 'Approved' : 'Rejected',
        assignedClassId: payload.action === 'approve' ? (payload.classId || null) : null,
        reviewedBy: 'vp-mock',
        reviewedAt: new Date().toISOString(),
        reviewNotes: payload.reviewNotes || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const body: {
      action: FSAdmissionReviewAction;
      classId?: string;
      reviewNotes?: string;
    } = {
      action: payload.action,
    };
    if (payload.action === 'approve' && payload.classId) {
      body.classId = payload.classId.trim();
    }
    if (payload.reviewNotes && payload.reviewNotes.trim().length > 0) {
      body.reviewNotes = payload.reviewNotes.trim();
    }

    const res = await apiClient.patch<FSAdmission>(
      `/api/fs/admissions/admin/${encodeURIComponent(id)}/review`,
      body
    );
    return res.data;
  },

  /**
   * List FS Academic Sessions (Vice President)
   * GET /api/fs/academic-sessions
   * Not paginated, standard success envelope, data: FSAcademicSession[]
   */
  async getAcademicSessions(): Promise<FSAcademicSession[]> {
    if (APP_CONFIG.features.useMockServices) {
      return [
        {
          id: 'session-2025-2026',
          name: '2025/2026',
          isActive: true,
          startDate: '2025-09-01T00:00:00.000Z',
          endDate: '2026-07-31T23:59:59.000Z',
          createdAt: '2025-08-15T10:00:00.000Z',
        },
        {
          id: 'session-2024-2025',
          name: '2024/2025',
          isActive: false,
          startDate: '2024-09-01T00:00:00.000Z',
          endDate: '2025-07-31T23:59:59.000Z',
          createdAt: '2024-08-15T10:00:00.000Z',
        },
      ];
    }

    const res = await apiClient.get<FSAcademicSession[]>('/api/fs/academic-sessions');
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray((res.data as any)?.sessions)
      ? (res.data as any).sessions
      : Array.isArray((res.data as any)?.data)
      ? (res.data as any).data
      : [];
    return rawList.map((s: any) => ({
      id: String(s.id ?? ''),
      name: String(s.name ?? s.id ?? ''),
      startDate: s.startDate || s.start_date || undefined,
      endDate: s.endDate || s.end_date || undefined,
      isActive: Boolean(s.isActive ?? s.is_active),
      createdAt: s.createdAt || s.created_at || undefined,
      updatedAt: s.updatedAt || s.updated_at || undefined,
    }));
  },

  /**
   * List FS Classes (Vice President)
   * GET /api/fs/classes
   */
  async getClasses(): Promise<FSClass[]> {
    if (APP_CONFIG.features.useMockServices) {
      return [...mockClassesStore];
    }

    const res = await apiClient.get<any>('/api/fs/classes');
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray((res.data as any)?.classes)
      ? (res.data as any).classes
      : Array.isArray((res.data as any)?.data)
      ? (res.data as any).data
      : [];
    return rawList.map(normalizeFSClass);
  },

  /**
   * Get Class by ID (Vice President)
   * GET /api/fs/classes/:id
   */
  async getClassById(classId: string): Promise<FSClass> {
    if (APP_CONFIG.features.useMockServices) {
      const cls = mockClassesStore.find(c => c.id === classId);
      if (cls) return cls;
      throw { statusCode: 404, code: 'CLASS_NOT_FOUND', message: 'Class not found' };
    }

    const res = await apiClient.get<any>(`/api/fs/classes/${encodeURIComponent(classId)}`);
    return normalizeFSClass(res.data?.class || res.data?.data || res.data);
  },

  /**
   * Export Class Roster CSV (Vice President)
   * GET /api/fs/classes/:id/roster-export
   */
  async exportClassRoster(classId: string): Promise<Blob> {
    if (APP_CONFIG.features.useMockServices) {
      return new Blob(['Student ID,Name,Email,Status\nusr-1,Student Name,student@futa.edu.ng,Active'], { type: 'text/csv' });
    }
    return await apiClient.getBlob(`/api/fs/classes/${encodeURIComponent(classId)}/roster-export`);
  },

  /**
   * Create FS Class (Vice President)
   * POST /api/fs/classes
   * Required: name (2-255 chars), academicSessionId, semester ('First' | 'Second')
   * Optional: teacherCap (positive integer), description (max 1000 chars) - omitted when absent
   */
  async createClass(payload: CreateFSClassPayload): Promise<FSClass> {
    const trimmedName = (payload.name || '').trim();
    if (trimmedName.length < 2 || trimmedName.length > 255) {
      const err: any = new Error('Class name must be between 2 and 255 characters.');
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const sessionId = (payload.academicSessionId || payload.academicSession || '').trim();
    if (!sessionId) {
      const err: any = new Error('Academic session ID is required.');
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const semester = payload.semester || 'First';

    if (payload.teacherCap !== undefined && payload.teacherCap !== null) {
      const capNum = Number(payload.teacherCap);
      if (!Number.isInteger(capNum) || capNum <= 0) {
        const err: any = new Error('Teacher cap must be a positive integer when supplied.');
        err.code = 'VALIDATION_ERROR';
        throw err;
      }
    }

    if (payload.description && payload.description.trim().length > 1000) {
      const err: any = new Error('Class description must not exceed 1000 characters.');
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    if (APP_CONFIG.features.useMockServices) {
      const created: FSClass = {
        id: `class-${Date.now()}`,
        name: trimmedName,
        academicSessionId: sessionId,
        academicSession: payload.academicSession || sessionId,
        semester,
        teacherCap: payload.teacherCap !== undefined && payload.teacherCap !== null ? Number(payload.teacherCap) : undefined,
        description: payload.description ? payload.description.trim() : null,
        isActive: true,
        createdBy: 'vp-mock',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      mockClassesStore = [created, ...mockClassesStore];
      return created;
    }

    // Omit optional fields rather than sending null on creation
    const body: Record<string, any> = {
      name: trimmedName,
      academicSessionId: sessionId,
      semester,
    };
    if (payload.teacherCap !== undefined && payload.teacherCap !== null) {
      body.teacherCap = Number(payload.teacherCap);
    }
    if (payload.description && payload.description.trim()) {
      body.description = payload.description.trim();
    }

    const res = await apiClient.post<any>('/api/fs/classes', body);
    return normalizeFSClass(res.data?.class || res.data?.data || res.data);
  },

  /**
   * Update FS Class (Vice President)
   * PUT /api/fs/classes/:id
   * Documented fields: name, description, manualVisible, teacherCap, status ('Active' | 'Archived')
   * Note: academicSessionId and semester cannot be updated. teacherCap: null clears cap.
   */
  async updateClass(classId: string, payload: UpdateFSClassPayload): Promise<FSClass> {
    if (payload.teacherCap !== undefined && payload.teacherCap !== null) {
      const capNum = Number(payload.teacherCap);
      if (!Number.isInteger(capNum) || capNum <= 0) {
        throw new Error('Teacher cap must be a positive integer or null to clear the cap.');
      }
    }

    const resolvedStatus: 'Active' | 'Archived' | undefined = payload.status
      ? payload.status
      : payload.isActive !== undefined
      ? (payload.isActive ? 'Active' : 'Archived')
      : undefined;

    if (APP_CONFIG.features.useMockServices) {
      const idx = mockClassesStore.findIndex(c => c.id === classId);
      const existing = idx >= 0 ? mockClassesStore[idx] : {
        id: classId,
        name: payload.name || 'Updated Class',
        academicSession: '2025/2026',
        isActive: resolvedStatus ? resolvedStatus === 'Active' : true,
        createdAt: new Date().toISOString(),
      };
      const updated: FSClass = {
        ...existing,
        ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
        ...(payload.description !== undefined ? { description: payload.description ? payload.description.trim() : null } : {}),
        ...(payload.teacherCap !== undefined ? { teacherCap: payload.teacherCap === null ? null : Number(payload.teacherCap) } : {}),
        ...(resolvedStatus !== undefined ? { isActive: resolvedStatus === 'Active' } : {}),
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) {
        mockClassesStore[idx] = updated;
      }
      return updated;
    }

    const body: Record<string, any> = {};
    if (payload.name !== undefined) body.name = payload.name.trim();
    if (payload.description !== undefined) {
      body.description = payload.description ? payload.description.trim() : null;
    }
    if (payload.teacherCap !== undefined) {
      body.teacherCap = payload.teacherCap === null ? null : Number(payload.teacherCap);
    }
    if (resolvedStatus !== undefined) {
      body.status = resolvedStatus;
    }

    const res = await apiClient.put<any>(`/api/fs/classes/${encodeURIComponent(classId)}`, body);
    return normalizeFSClass(res.data?.class || res.data?.data || res.data);
  },

  /**
   * Finalize FS Class (Vice President)
   * POST /api/fs/classes/:id/finalize
   * Payload: { graduates: [{ studentId, subgroup }], confirmNoGraduates?: boolean }
   */
  async finalizeClass(classId: string, payload: FinalizeFSClassPayload): Promise<FinalizeFSClassResult> {
    if (APP_CONFIG.features.useMockServices) {
      return {
        classId,
        finalizedBy: 'vp-mock',
        finalizedAt: new Date().toISOString(),
        graduatedCount: payload.graduates.length,
        notCompletedCount: 0,
        graduates: payload.graduates.map(g => ({
          studentId: g.studentId,
          subgroup: g.subgroup,
        })),
        notCompleted: [],
      };
    }

    const body: FinalizeFSClassPayload = {
      graduates: payload.graduates,
    };
    if (payload.confirmNoGraduates !== undefined) {
      body.confirmNoGraduates = payload.confirmNoGraduates;
    }

    const res = await apiClient.post<FinalizeFSClassResult>(
      `/api/fs/classes/${encodeURIComponent(classId)}/finalize`,
      body
    );
    return res.data;
  },

  /**
   * List FS Teacher Assignments (Vice President)
   * GET /api/fs/teachers (optional ?classId=<uuid>)
   */
  async getTeacherAssignments(classId?: string): Promise<FSTeacherAssignment[]> {
    if (APP_CONFIG.features.useMockServices) {
      if (classId && classId.trim()) {
        return mockTeacherAssignmentsStore.filter(t => t.classId === classId.trim());
      }
      return [...mockTeacherAssignmentsStore];
    }

    let url = '/api/fs/teachers';
    if (classId && classId.trim()) {
      const params = new URLSearchParams({ classId: classId.trim() });
      url += `?${params.toString()}`;
    }

    const res = await apiClient.get<any>(url);
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray((res.data as any)?.teachers)
      ? (res.data as any).teachers
      : Array.isArray((res.data as any)?.data)
      ? (res.data as any).data
      : [];
    return rawList.map(normalizeFSTeacherAssignment);
  },

  /**
   * Get Eligible Teachers for FS Classes (Vice President)
   * GET /api/fs/teachers/eligible?page=1&limit=20
   * Paginated: page starts at 1, default limit 20, max limit 100
   * Meta: { total, page, limit }
   */
  async getEligibleTeachers(page: number = 1, limit: number = 20): Promise<PaginatedEligibleTeachers> {
    const validPage = Math.max(1, Math.floor(page || 1));
    const validLimit = Math.min(100, Math.max(1, Math.floor(limit || 20)));

    if (APP_CONFIG.features.useMockServices) {
      const mockList: EligibleFSTeacher[] = [
        { id: 'usr-teacher-1', name: 'Bro. David Adeleke', email: 'david.adeleke@futa.edu.ng', department: 'Computer Science', academicLevel: '400 Level', subgroup: 'Bible Study' },
        { id: 'usr-teacher-2', name: 'Sis. Mary Oladipo', email: 'mary.oladipo@futa.edu.ng', department: 'Biochemistry', academicLevel: '500 Level', subgroup: 'Prayer' },
      ];
      return {
        teachers: mockList,
        meta: {
          total: mockList.length,
          page: validPage,
          limit: validLimit,
        },
      };
    }

    const params = new URLSearchParams({
      page: String(validPage),
      limit: String(validLimit),
    });

    const res = await apiClient.get<any>(`/api/fs/teachers/eligible?${params.toString()}`);
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray((res.data as any)?.teachers)
      ? (res.data as any).teachers
      : Array.isArray((res.data as any)?.data)
      ? (res.data as any).data
      : [];

    const rawMeta = res.data?.meta || (res.data as any)?.pagination;
    const total = typeof rawMeta?.total === 'number' ? rawMeta.total : rawList.length;
    const meta: EligibleTeachersMeta = {
      total,
      page: typeof rawMeta?.page === 'number' ? rawMeta.page : validPage,
      limit: typeof rawMeta?.limit === 'number' ? rawMeta.limit : validLimit,
    };

    const teachers: EligibleFSTeacher[] = rawList.map((t: any) => ({
      id: String(t.id || t.userId || t.personId || ''),
      name: String(t.name || t.fullName || t.teacherName || ''),
      email: String(t.email || t.teacherEmail || ''),
      academicLevel: t.academicLevel || t.academic_level || undefined,
      department: t.department || undefined,
      subgroup: t.subgroup || undefined,
      phone: t.phone || t.contact || undefined,
    }));

    return { teachers, meta };
  },

  /**
   * Assign FS Teacher to Active Class (Vice President)
   * Contract: POST /api/fs/classes/:id/teachers
   * Body: { action: 'assign', teacherId: '<uuid>' }
   * Returns: HTTP 201 with teacher mapping inside response envelope
   */
  async assignTeacher(payload: { classId: string; teacherId: string } | AssignFSTeacherPayload): Promise<FSTeacherAssignment> {
    const classId = (payload.classId || '').trim();
    const teacherId = ((payload as any).teacherId || (payload as any).userId || '').trim();

    if (!classId) throw new Error('Class ID is required');
    if (!teacherId) throw new Error('Teacher ID is required');

    if (APP_CONFIG.features.useMockServices) {
      const cls = mockClassesStore.find(c => c.id === classId);
      const created: FSTeacherAssignment = {
        id: `ft-assign-${Date.now()}`,
        userId: teacherId,
        classId,
        className: cls?.name,
        academicSession: cls?.academicSession,
        assignedBy: 'vp-mock',
        createdAt: new Date().toISOString(),
      };
      mockTeacherAssignmentsStore = [created, ...mockTeacherAssignmentsStore];
      return created;
    }

    const res = await apiClient.post<any>(`/api/fs/classes/${encodeURIComponent(classId)}/teachers`, {
      action: 'assign',
      teacherId,
    });
    return normalizeFSTeacherAssignment(res.data?.assignment || res.data?.data || res.data);
  },

  /**
   * Remove FS Teacher Assignment from Class (Vice President)
   * Contract: POST /api/fs/classes/:id/teachers
   * Body: { action: 'remove', teacherId: '<uuid>' }
   * Returns: HTTP 201 with { removed: true } inside standard response envelope
   */
  async removeTeacherAssignment(
    classIdOrAssignmentId: string,
    teacherIdOrClassId?: string,
    legacyTeacherId?: string
  ): Promise<RemoveFSTeacherResult> {
    let classId = classIdOrAssignmentId;
    let targetTeacherId = teacherIdOrClassId || '';

    if (legacyTeacherId) {
      // Called with 3 arguments: (assignmentId, classId, teacherId)
      classId = teacherIdOrClassId || '';
      targetTeacherId = legacyTeacherId;
    }

    const trimmedClassId = (classId || '').trim();
    const trimmedTeacherId = (targetTeacherId || '').trim();

    if (!trimmedClassId) throw new Error('Class ID is required');
    if (!trimmedTeacherId) throw new Error('Teacher ID is required');

    if (APP_CONFIG.features.useMockServices) {
      mockTeacherAssignmentsStore = mockTeacherAssignmentsStore.filter(
        t => !(t.classId === trimmedClassId && (t.userId === trimmedTeacherId || t.id === trimmedTeacherId))
      );
      return { id: trimmedTeacherId, removed: true };
    }

    const res = await apiClient.post<any>(
      `/api/fs/classes/${encodeURIComponent(trimmedClassId)}/teachers`,
      {
        action: 'remove',
        teacherId: trimmedTeacherId,
      }
    );
    const resultData = res.data?.data || res.data;
    return {
      id: trimmedTeacherId,
      removed: Boolean(resultData?.removed ?? true),
      message: resultData?.message,
    };
  },

  /**
   * Get FS Manual Metadata (Vice President, Active FS Students, Assigned FS Teachers)
   * GET /api/fs/manual/info
   * Returns metadata or null when 404 MANUAL_NOT_FOUND (empty state)
   */
  async getManualInfo(): Promise<FSManualInfo | null> {
    if (APP_CONFIG.features.useMockServices) {
      return {
        id: 'manual-default',
        fileName: 'ASF-Foundational-School-Manual.pdf',
        fileSize: 8 * 1024 * 1024,
        uploadedBy: 'vp-mock',
        createdAt: '2025-10-15T12:00:00.000Z',
      };
    }

    try {
      const res = await apiClient.get<any>('/api/fs/manual/info');
      const info = res.data?.manual || res.data?.data || res.data;
      if (!info || !info.fileName) return null;
      return {
        id: info.id || undefined,
        fileName: String(info.fileName),
        fileSize: Number(info.fileSize || 0),
        uploadedBy: info.uploadedBy || undefined,
        createdAt: String(info.createdAt || new Date().toISOString()),
        updatedAt: info.updatedAt ? String(info.updatedAt) : undefined,
      };
    } catch (err: any) {
      if (err?.statusCode === 404 || err?.code === 'MANUAL_NOT_FOUND') {
        return null;
      }
      throw err;
    }
  },

  /**
   * Upload FS Manual (PDF)
   * POST /api/fs/manual (multipart/form-data: file = PDF, max 20 MiB)
   * Authorized: Vice President office only
   */
  async uploadManual(file: File): Promise<FSManualUploadResult> {
    if (file.size > MAX_FS_MANUAL_SIZE_BYTES) {
      throw new Error('File size exceeds the 20 MB maximum limit for the Fellowship School manual.');
    }

    if (APP_CONFIG.features.useMockServices) {
      return {
        id: `manual-${Date.now()}`,
        fileName: file.name,
        fileSize: file.size,
        uploadedBy: 'vp-mock',
        createdAt: new Date().toISOString(),
      };
    }

    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<FSManualUploadResult>('/api/fs/manual', formData);
    return res.data;
  },

  /**
   * Download / Stream FS Manual (PDF Binary Blob)
   * GET /api/fs/manual
   * Authorized: Vice President, Active FS Students, Assigned FS Teachers
   * Returns: raw PDF binary (Blob)
   * Errors: 403 MANUAL_ACCESS_DENIED, 404 MANUAL_NOT_FOUND
   */
  async getManualBlob(): Promise<Blob> {
    if (APP_CONFIG.features.useMockServices) {
      return new Blob(['%PDF-1.4 Mock Fellowship School Manual Content'], { type: 'application/pdf' });
    }

    return await apiClient.getBlob('/api/fs/manual');
  },

  /**
   * Retrieve Student Roster (Vice President)
   * GET /api/fs/students (optional ?classId=<uuid>)
   */
  async getStudentRoster(classId?: string): Promise<FSStudentRosterItem[]> {
    if (APP_CONFIG.features.useMockServices) {
      return initialFSStudents.map(s => ({
        id: s.id,
        userId: `usr-${s.id}`,
        studentName: s.name,
        studentEmail: s.email,
        classId: classId || 'class-2025-a',
        status: s.status === 'Completed' ? 'Graduated' : s.status,
        createdAt: s.enrollmentDate,
      }));
    }

    let url = '/api/fs/students';
    if (classId && classId.trim()) {
      const params = new URLSearchParams({ classId: classId.trim() });
      url += `?${params.toString()}`;
    }

    const res = await apiClient.get<FSStudentRosterItem[]>(url);
    return Array.isArray(res.data) ? res.data : [];
  },

  /**
   * Get Student by Record ID (Vice President)
   * GET /api/fs/students/:id
   */
  async getStudentById(studentId: string): Promise<FSStudentRosterItem> {
    if (APP_CONFIG.features.useMockServices) {
      const student = initialFSStudents.find(s => s.id === studentId);
      if (student) {
        return {
          id: student.id,
          userId: `usr-${student.id}`,
          studentName: student.name,
          studentEmail: student.email,
          classId: 'class-2025-a',
          status: student.status === 'Completed' ? 'Graduated' : student.status,
          createdAt: student.enrollmentDate,
        };
      }
      throw { statusCode: 404, code: 'STUDENT_NOT_FOUND', message: 'Student not found' };
    }

    const res = await apiClient.get<any>(`/api/fs/students/${encodeURIComponent(studentId)}`);
    return res.data?.student || res.data?.data || res.data;
  },

  /**
   * Export Student Roster CSV (Vice President)
   * GET /api/fs/students/export (optional ?classId=<uuid>)
   */
  async exportStudents(classId?: string): Promise<Blob> {
    if (APP_CONFIG.features.useMockServices) {
      return new Blob(['Student ID,Name,Email,Class,Status\nusr-1,Student Name,student@futa.edu.ng,class-1,Active'], { type: 'text/csv' });
    }

    let url = '/api/fs/students/export';
    if (classId && classId.trim()) {
      url += `?classId=${encodeURIComponent(classId.trim())}`;
    }

    return await apiClient.getBlob(url);
  },

  /**
   * Withdraw an Active FS Student (Vice President)
   * PATCH /api/fs/students/:id/withdraw
   * Error: 409 STUDENT_NOT_ACTIVE, 404 STUDENT_NOT_FOUND
   */
  async withdrawStudent(studentId: string): Promise<FSStudentWithdrawResult> {
    if (APP_CONFIG.features.useMockServices) {
      return {
        id: studentId,
        status: 'Withdrawn',
        withdrawnAt: new Date().toISOString(),
      };
    }

    const res = await apiClient.patch<FSStudentWithdrawResult>(
      `/api/fs/students/${encodeURIComponent(studentId)}/withdraw`
    );
    return res.data;
  },

  async getMaterials(): Promise<FSMaterial[]> {
    if (APP_CONFIG.features.useMockServices) {
      return mockFSMaterials;
    }
    const res = await apiClient.get<FSMaterial[]>('/api/fs/materials');
    return res.data;
  },

  async getMaterialById(id: string): Promise<FSMaterial | null> {
    if (APP_CONFIG.features.useMockServices) {
      return mockFSMaterials.find(m => m.id === id) || null;
    }
    const res = await apiClient.get<FSMaterial>(`/api/fs/materials/${id}`);
    return res.data;
  },
};


