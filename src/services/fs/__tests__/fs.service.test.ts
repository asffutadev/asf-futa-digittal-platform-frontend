/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fsService, normalizeFSClass } from '../fs.service';
import { apiClient } from '../../api/client';
import { APP_CONFIG } from '../../../config/app.config';
import { ApiError } from '../../api/types';

describe('Foundational School (FS) Service', () => {
  const originalUseMock = APP_CONFIG.features.useMockServices;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    APP_CONFIG.features.useMockServices = originalUseMock;
  });

  describe('Student FS Application (POST /api/fs/admissions)', () => {
    it('submits a successful FS application with testimony in real API mode', async () => {
      APP_CONFIG.features.useMockServices = false;

      const mockResponse = {
        success: true,
        data: {
          id: 'adm-uuid-1234',
          userId: 'user-uuid-5678',
          testimony: 'I surrendered my life to Christ in 2024.',
          status: 'Pending',
          assignedClassId: null,
          reviewedBy: null,
          reviewedAt: null,
          reviewNotes: null,
          createdAt: '2026-03-01T10:00:00.000Z',
          updatedAt: '2026-03-01T10:00:00.000Z',
        },
        message: 'Application submitted',
      };

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue(mockResponse as any);

      const result = await fsService.applyForAdmission({
        testimony: 'I surrendered my life to Christ in 2024.',
      });

      expect(postSpy).toHaveBeenCalledWith('/api/fs/admissions', {
        testimony: 'I surrendered my life to Christ in 2024.',
      });
      expect(result.id).toBe('adm-uuid-1234');
      expect(result.status).toBe('Pending');
      expect(result.testimony).toBe('I surrendered my life to Christ in 2024.');
    });

    it('submits application without testimony and omits empty/whitespace field in payload', async () => {
      APP_CONFIG.features.useMockServices = false;

      const mockResponse = {
        success: true,
        data: {
          id: 'adm-uuid-no-testimony',
          userId: 'user-uuid-999',
          testimony: null,
          status: 'Pending',
          assignedClassId: null,
          reviewedBy: null,
          reviewedAt: null,
          reviewNotes: null,
          createdAt: '2026-03-01T10:00:00.000Z',
          updatedAt: '2026-03-01T10:00:00.000Z',
        },
        message: 'Application submitted',
      };

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue(mockResponse as any);

      // Omitting testimony
      const result1 = await fsService.applyForAdmission({});
      expect(postSpy).toHaveBeenCalledWith('/api/fs/admissions', {});
      expect(result1.status).toBe('Pending');

      // Whitespace testimony
      await fsService.applyForAdmission({ testimony: '   ' });
      expect(postSpy).toHaveBeenLastCalledWith('/api/fs/admissions', {});
    });

    it('handles ALREADY_IN_SUBGROUP (403) error and propagates error code', async () => {
      APP_CONFIG.features.useMockServices = false;

      const subgroupError: ApiError = {
        message: 'Member already assigned to subgroup',
        statusCode: 403,
        code: 'ALREADY_IN_SUBGROUP',
      };

      vi.spyOn(apiClient, 'post').mockRejectedValue(subgroupError);

      try {
        await fsService.applyForAdmission({ testimony: 'Test' });
        expect.unreachable('Should have thrown error');
      } catch (err: any) {
        expect(err.code).toBe('ALREADY_IN_SUBGROUP');
        expect(err.statusCode).toBe(403);
      }
    });

    it('handles ADMISSION_ALREADY_PENDING (409) error and propagates error code', async () => {
      APP_CONFIG.features.useMockServices = false;

      const pendingError: ApiError = {
        message: 'Admission application already pending',
        statusCode: 409,
        code: 'ADMISSION_ALREADY_PENDING',
      };

      vi.spyOn(apiClient, 'post').mockRejectedValue(pendingError);

      try {
        await fsService.applyForAdmission({ testimony: 'Second attempt' });
        expect.unreachable('Should have thrown error');
      } catch (err: any) {
        expect(err.code).toBe('ADMISSION_ALREADY_PENDING');
        expect(err.statusCode).toBe(409);
      }
    });

    it('handles VALIDATION_ERROR (400) error and propagates error code', async () => {
      APP_CONFIG.features.useMockServices = false;

      const validationError: ApiError = {
        message: 'Invalid testimony format or length',
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      };

      vi.spyOn(apiClient, 'post').mockRejectedValue(validationError);

      try {
        await fsService.applyForAdmission({ testimony: 'x'.repeat(2500) });
        expect.unreachable('Should have thrown error');
      } catch (err: any) {
        expect(err.code).toBe('VALIDATION_ERROR');
        expect(err.statusCode).toBe(400);
      }
    });
  });

  describe('Coordinator FS Application List (GET /api/fs/admissions/admin)', () => {
    it('retrieves all FS admission applications in real API mode', async () => {
      APP_CONFIG.features.useMockServices = false;

      const mockAdminAdmissions = [
        {
          id: 'adm-01',
          userId: 'usr-01',
          applicantName: 'Gbenga Daniel Alabi',
          applicantEmail: 'gbenga.alabi@futa.edu.ng',
          applicantLevel: '100 Level',
          testimony: 'Born again believer.',
          status: 'Pending',
          assignedClassId: null,
          reviewedBy: null,
          reviewedAt: null,
          reviewNotes: null,
          createdAt: '2026-01-10T08:00:00.000Z',
        },
      ];

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
        success: true,
        data: mockAdminAdmissions,
        message: 'Operation completed successfully',
      } as any);

      const result = await fsService.getAdminAdmissions();

      expect(getSpy).toHaveBeenCalledWith('/api/fs/admissions/admin');
      expect(result).toHaveLength(1);
      expect(result[0].applicantName).toBe('Gbenga Daniel Alabi');
      expect(result[0].applicantEmail).toBe('gbenga.alabi@futa.edu.ng');
      expect(result[0].applicantLevel).toBe('100 Level');
      expect(result[0].status).toBe('Pending');
    });

    it('passes status query filter when status is specified (Pending/Approved/Rejected)', async () => {
      APP_CONFIG.features.useMockServices = false;

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
        success: true,
        data: [],
        message: 'Operation completed successfully',
      } as any);

      await fsService.getAdminAdmissions('Pending');
      expect(getSpy).toHaveBeenCalledWith('/api/fs/admissions/admin?status=Pending');

      await fsService.getAdminAdmissions('Approved');
      expect(getSpy).toHaveBeenCalledWith('/api/fs/admissions/admin?status=Approved');

      await fsService.getAdminAdmissions('Rejected');
      expect(getSpy).toHaveBeenCalledWith('/api/fs/admissions/admin?status=Rejected');

      // 'ALL' should not append a status query param
      await fsService.getAdminAdmissions('ALL');
      expect(getSpy).toHaveBeenCalledWith('/api/fs/admissions/admin');
    });

    it('propagates 403 PERMISSION_DENIED without falling back to mock data', async () => {
      APP_CONFIG.features.useMockServices = false;

      const permissionError: ApiError = {
        message: 'User lacks permission: fs.admissions.review',
        statusCode: 403,
        code: 'PERMISSION_DENIED',
      };

      vi.spyOn(apiClient, 'get').mockRejectedValue(permissionError);

      try {
        await fsService.getAdminAdmissions();
        expect.unreachable('Should have thrown error');
      } catch (err: any) {
        expect(err.code).toBe('PERMISSION_DENIED');
        expect(err.statusCode).toBe(403);
      }
    });

    it('strictly enforces no silent fallback to mock data when useMockServices is false', async () => {
      APP_CONFIG.features.useMockServices = false;

      const networkError = new Error('Network error');
      vi.spyOn(apiClient, 'get').mockRejectedValue(networkError);

      await expect(fsService.getAdminAdmissions()).rejects.toThrow('Network error');
    });
  });

  describe('Coordinator FS Admission Review (PATCH /api/fs/admissions/admin/:id/review)', () => {
    it('sends action: "approve" with classId and reviewNotes without legacy status field', async () => {
      APP_CONFIG.features.useMockServices = false;

      const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
        success: true,
        data: {
          id: 'adm-01',
          userId: 'usr-01',
          testimony: null,
          status: 'Approved',
          assignedClassId: 'cls-alpha',
          reviewedBy: 'vp-1',
          reviewedAt: '2026-04-01T10:00:00.000Z',
          reviewNotes: 'Approved for Cohort Alpha',
          createdAt: '2026-03-01T10:00:00.000Z',
          updatedAt: '2026-04-01T10:00:00.000Z',
        },
      } as any);

      const res = await fsService.reviewAdmission('adm-01', {
        action: 'approve',
        classId: ' cls-alpha ',
        reviewNotes: ' Approved for Cohort Alpha ',
      });

      expect(patchSpy).toHaveBeenCalledWith('/api/fs/admissions/admin/adm-01/review', {
        action: 'approve',
        classId: 'cls-alpha',
        reviewNotes: 'Approved for Cohort Alpha',
      });
      const sentBody = patchSpy.mock.calls[0][1];
      expect(sentBody).not.toHaveProperty('status');
      expect(res.status).toBe('Approved');
      expect(res.assignedClassId).toBe('cls-alpha');
    });

    it('sends action: "reject" without classId or legacy status field', async () => {
      APP_CONFIG.features.useMockServices = false;

      const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
        success: true,
        data: {
          id: 'adm-02',
          userId: 'usr-02',
          testimony: null,
          status: 'Rejected',
          assignedClassId: null,
          reviewedBy: 'vp-1',
          reviewedAt: '2026-04-01T10:05:00.000Z',
          reviewNotes: 'Incomplete interview',
          createdAt: '2026-03-01T10:00:00.000Z',
          updatedAt: '2026-04-01T10:05:00.000Z',
        },
      } as any);

      const res = await fsService.reviewAdmission('adm-02', {
        action: 'reject',
        classId: 'cls-should-omit',
        reviewNotes: 'Incomplete interview',
      });

      expect(patchSpy).toHaveBeenCalledWith('/api/fs/admissions/admin/adm-02/review', {
        action: 'reject',
        reviewNotes: 'Incomplete interview',
      });
      const sentBody = patchSpy.mock.calls[0][1];
      expect(sentBody).not.toHaveProperty('classId');
      expect(sentBody).not.toHaveProperty('status');
      expect(res.status).toBe('Rejected');
    });
  });

  describe('Mock Mode Compatibility', () => {
    it('returns structured mock admission for apply in mock mode', async () => {
      APP_CONFIG.features.useMockServices = true;

      const result = await fsService.applyForAdmission({
        testimony: 'Offline mock testimony',
      });

      expect(result.id).toBeDefined();
      expect(result.status).toBe('Pending');
      expect(result.testimony).toBe('Offline mock testimony');
    });

    it('returns filtered mock admissions in mock mode', async () => {
      APP_CONFIG.features.useMockServices = true;

      const all = await fsService.getAdminAdmissions('ALL');
      expect(all.length).toBeGreaterThan(0);

      const pending = await fsService.getAdminAdmissions('Pending');
      expect(pending.every(a => a.status === 'Pending')).toBe(true);
    });
  });

  describe('Global Manual & Student Roster Lifecycle', () => {
    it('uploads a PDF manual up to 20 MiB (including > 5 MiB) via POST /api/fs/manual and rejects files exceeding 20 MiB', async () => {
      APP_CONFIG.features.useMockServices = false;

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
        success: true,
        data: { id: 'manual-uuid-1', fileName: 'fs-manual-20mb.pdf' },
      } as any);

      // 1. Simulate a 20 MiB PDF file (exact upper boundary)
      const exact20MbPdf = new File(['%PDF-1.4'], 'fs-manual-20mb.pdf', { type: 'application/pdf' });
      Object.defineProperty(exact20MbPdf, 'size', { value: 20 * 1024 * 1024 });

      const result = await fsService.uploadManual(exact20MbPdf);

      expect(postSpy).toHaveBeenCalledTimes(1);
      expect(postSpy.mock.calls[0][0]).toBe('/api/fs/manual');
      expect(postSpy.mock.calls[0][1]).toBeInstanceOf(FormData);
      expect(result.fileName).toBe('fs-manual-20mb.pdf');

      // 2. Simulate > 20 MiB PDF file (20 MiB + 1 byte) -> rejected before network request
      const over20MbPdf = new File(['%PDF-1.4'], 'fs-manual-over20mb.pdf', { type: 'application/pdf' });
      Object.defineProperty(over20MbPdf, 'size', { value: 20 * 1024 * 1024 + 1 });

      await expect(fsService.uploadManual(over20MbPdf)).rejects.toThrow(/20 MB maximum limit/i);
      expect(postSpy).toHaveBeenCalledTimes(1);
    });

    it('withdraws an active student via PATCH /api/fs/students/:id/withdraw', async () => {
      APP_CONFIG.features.useMockServices = false;

      const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({
        success: true,
        data: {
          id: 'stud-01',
          status: 'Withdrawn',
          withdrawnAt: '2026-04-01T12:00:00.000Z',
        },
      } as any);

      const result = await fsService.withdrawStudent('stud-01');
      expect(patchSpy).toHaveBeenCalledWith('/api/fs/students/stud-01/withdraw');
      expect(result.status).toBe('Withdrawn');
    });

    it('does not expose obsolete recordStudentCompletion or bulkGraduate methods', () => {
      expect('recordStudentCompletion' in fsService).toBe(false);
      expect('bulkGraduate' in fsService).toBe(false);
    });
  });

  describe('Classes Lifecycle Contract (GET, POST, PUT, Roster Export)', () => {
    it('creates a class with academicSessionId, semester, and optional teacherCap/description without sending legacy academicSession', async () => {
      APP_CONFIG.features.useMockServices = false;

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
        success: true,
        data: {
          id: 'class-new-1',
          name: '2026 Cohort Alpha',
          academicSessionId: 'session-2025-2026',
          academicSession: '2025/2026',
          semester: 'First',
          teacherCap: 4,
          description: 'Harmattan semester discipleship class',
          isActive: true,
          createdAt: '2026-03-01T10:00:00.000Z',
        },
      } as any);

      const result = await fsService.createClass({
        name: '2026 Cohort Alpha',
        academicSessionId: 'session-2025-2026',
        semester: 'First',
        teacherCap: 4,
        description: 'Harmattan semester discipleship class',
      });

      expect(postSpy).toHaveBeenCalledWith('/api/fs/classes', {
        name: '2026 Cohort Alpha',
        academicSessionId: 'session-2025-2026',
        semester: 'First',
        teacherCap: 4,
        description: 'Harmattan semester discipleship class',
      });
      expect(result.id).toBe('class-new-1');
      expect(result.teacherCap).toBe(4);
    });

    it('rejects non-positive integer teacherCap on class creation', async () => {
      await expect(fsService.createClass({
        name: 'Invalid Cap Class',
        academicSessionId: 'sess-1',
        semester: 'First',
        teacherCap: -1,
      })).rejects.toThrow(/positive integer/i);

      await expect(fsService.createClass({
        name: 'Invalid Cap Class',
        academicSessionId: 'sess-1',
        semester: 'First',
        teacherCap: 0,
      })).rejects.toThrow(/positive integer/i);
    });

    it('updates class with teacherCap: null to clear cap and never submits academic session or semester', async () => {
      APP_CONFIG.features.useMockServices = false;

      const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValue({
        success: true,
        data: {
          id: 'class-existing-1',
          name: 'Renamed Cohort',
          teacherCap: null,
          isActive: true,
        },
      } as any);

      await fsService.updateClass('class-existing-1', {
        name: 'Renamed Cohort',
        teacherCap: null,
        status: 'Active',
      });

      expect(putSpy).toHaveBeenCalledWith('/api/fs/classes/class-existing-1', {
        name: 'Renamed Cohort',
        teacherCap: null,
        status: 'Active',
      });
      // Assert academicSession was NOT included in body
      const calledBody = putSpy.mock.calls[0][1];
      expect(calledBody).not.toHaveProperty('academicSession');
      expect(calledBody).not.toHaveProperty('academicSessionId');
      expect(calledBody).not.toHaveProperty('semester');
    });

    it('fetches class detail via GET /api/fs/classes/:id', async () => {
      APP_CONFIG.features.useMockServices = false;

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
        success: true,
        data: {
          id: 'class-1',
          name: 'Cohort Alpha',
          isActive: true,
        },
      } as any);

      const cls = await fsService.getClassById('class-1');
      expect(getSpy).toHaveBeenCalledWith('/api/fs/classes/class-1');
      expect(cls.name).toBe('Cohort Alpha');
    });

    it('exports class roster CSV via GET /api/fs/classes/:id/roster-export', async () => {
      APP_CONFIG.features.useMockServices = false;

      const mockBlob = new Blob(['Student ID,Name\nusr-1,Student One'], { type: 'text/csv' });
      const getBlobSpy = vi.spyOn(apiClient, 'getBlob').mockResolvedValue(mockBlob);

      const result = await fsService.exportClassRoster('class-1');
      expect(getBlobSpy).toHaveBeenCalledWith('/api/fs/classes/class-1/roster-export');
      expect(result).toBe(mockBlob);
    });
  });

  describe('Teachers Contract (Eligible Teachers, Class-Scoped Assignment & Removal)', () => {
    it('fetches eligible teachers via GET /api/fs/teachers/eligible with pagination params', async () => {
      APP_CONFIG.features.useMockServices = false;

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
        success: true,
        data: [
          { id: 'usr-teach-1', name: 'Bro. David Adeleke', email: 'david@futa.edu.ng' },
        ],
        meta: { total: 1, page: 1, limit: 20 },
      } as any);

      const res = await fsService.getEligibleTeachers(1, 20);
      expect(getSpy).toHaveBeenCalledWith('/api/fs/teachers/eligible?page=1&limit=20');
      expect(res.teachers).toHaveLength(1);
      expect(res.teachers[0].name).toBe('Bro. David Adeleke');
      expect(res.meta.total).toBe(1);
    });

    it('assigns teacher via POST /api/fs/classes/:id/teachers with action assign', async () => {
      APP_CONFIG.features.useMockServices = false;

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
        success: true,
        data: {
          id: 'ft-assign-new',
          userId: 'usr-teacher-99',
          classId: 'class-alpha',
          teacherName: 'Bro. Joshua',
        },
      } as any);

      const result = await fsService.assignTeacher({
        teacherId: 'usr-teacher-99',
        classId: 'class-alpha',
      });

      expect(postSpy).toHaveBeenCalledWith('/api/fs/classes/class-alpha/teachers', {
        action: 'assign',
        teacherId: 'usr-teacher-99',
      });
      expect(result.id).toBe('ft-assign-new');
    });

    it('removes teacher assignment via POST /api/fs/classes/:id/teachers with action remove', async () => {
      APP_CONFIG.features.useMockServices = false;

      const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({
        success: true,
        data: { id: 'usr-teacher-99', removed: true },
      } as any);

      const result = await fsService.removeTeacherAssignment('class-alpha', 'usr-teacher-99');
      expect(postSpy).toHaveBeenCalledWith('/api/fs/classes/class-alpha/teachers', {
        action: 'remove',
        teacherId: 'usr-teacher-99',
      });
      expect(result.removed).toBe(true);
    });
  });

  describe('Students Contract (Export CSV & Student Detail)', () => {
    it('exports students CSV via GET /api/fs/students/export with optional classId filter', async () => {
      APP_CONFIG.features.useMockServices = false;

      const mockBlob = new Blob(['Student ID,Name,Status\nusr-1,Student,Active'], { type: 'text/csv' });
      const getBlobSpy = vi.spyOn(apiClient, 'getBlob').mockResolvedValue(mockBlob);

      await fsService.exportStudents('class-alpha');
      expect(getBlobSpy).toHaveBeenCalledWith('/api/fs/students/export?classId=class-alpha');

      await fsService.exportStudents();
      expect(getBlobSpy).toHaveBeenCalledWith('/api/fs/students/export');
    });

    it('fetches single student by record ID via GET /api/fs/students/:id', async () => {
      APP_CONFIG.features.useMockServices = false;

      const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
        success: true,
        data: {
          id: 'student-rec-1',
          userId: 'usr-rec-1',
          studentName: 'Faithful Student',
          status: 'Active',
        },
      } as any);

      const student = await fsService.getStudentById('student-rec-1');
      expect(getSpy).toHaveBeenCalledWith('/api/fs/students/student-rec-1');
      expect(student.studentName).toBe('Faithful Student');
    });
  });

  describe('FS Class Active-Status Normalization Precedence (Fix 2)', () => {
    it.each([
      { label: 'status Active with missing isActive', raw: { id: 'c1', name: 'C1', status: 'Active' }, expected: true },
      { label: 'status Archived with missing isActive', raw: { id: 'c2', name: 'C2', status: 'Archived' }, expected: false },
      { label: 'status Active with explicit isActive true', raw: { id: 'c3', name: 'C3', status: 'Active', isActive: true }, expected: true },
      { label: 'status Archived with explicit isActive false', raw: { id: 'c4', name: 'C4', status: 'Archived', isActive: false }, expected: false },
      { label: 'status Archived overridden by explicit isActive true', raw: { id: 'c5', name: 'C5', status: 'Archived', isActive: true }, expected: true },
      { label: 'status Unknown with missing isActive', raw: { id: 'c6', name: 'C6', status: 'Unknown' }, expected: false },
      { label: 'missing status and missing isActive', raw: { id: 'c7', name: 'C7' }, expected: false },
      { label: 'case-insensitive active status', raw: { id: 'c8', name: 'C8', status: '  active  ' }, expected: true },
      { label: 'case-insensitive archived status', raw: { id: 'c9', name: 'C9', status: 'ARCHIVED' }, expected: false },
    ])('resolves isActive=$expected for $label', ({ raw, expected }) => {
      const normalized = normalizeFSClass(raw);
      expect(normalized.isActive).toBe(expected);
    });

    it('marks Teachers Class 1794817645826 with backend status Archived and omitted isActive as inactive via getClasses()', async () => {
      APP_CONFIG.features.useMockServices = false;

      vi.spyOn(apiClient, 'get').mockResolvedValue({
        success: true,
        data: [
          {
            id: 'cls-archived-teachers',
            name: 'Teachers Class 1794817645826',
            academicSession: '2025/2026',
            status: 'Archived',
          },
          {
            id: 'cls-active-cohort',
            name: '2025/2026 Cohort Alpha',
            academicSession: '2025/2026',
            status: 'Active',
          },
        ],
      } as any);

      const classes = await fsService.getClasses();
      expect(classes).toHaveLength(2);
      expect(classes.find((c) => c.name === 'Teachers Class 1794817645826')?.isActive).toBe(false);
      expect(classes.find((c) => c.name === '2025/2026 Cohort Alpha')?.isActive).toBe(true);
    });
  });
});
