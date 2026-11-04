/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ApplyFSAdmissionPayload {
  testimony?: string;
}

/**
 * Authoritative Student FS Admission response shape from POST /api/fs/admissions
 */
export interface FSAdmission {
  id: string;
  userId: string;
  testimony: string | null;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  assignedClassId: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Authoritative Coordinator FS Admission response shape from GET /api/fs/admissions/admin
 * Backend already joins applicantName, applicantEmail, and applicantLevel.
 */
export interface FSAdmissionAdminView {
  id: string;
  userId: string;
  applicantName: string;
  applicantEmail: string;
  applicantLevel: string;
  testimony: string | null;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  assignedClassId: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  createdAt: string;
}

export type FSAdmissionStatusFilter = 'ALL' | 'Pending' | 'Approved' | 'Rejected';

/**
 * Review FS Admission payload for PATCH /api/fs/admissions/admin/:id/review
 * Supports { status: 'Approved' | 'Rejected', classId?: string, reviewNotes?: string }
 */
export interface ReviewFSAdmissionPayload {
  status: 'Approved' | 'Rejected';
  classId?: string;
  reviewNotes?: string;
}

export interface FSManualUploadResult {
  id: string;
  fileName: string;
  fileSize?: number;
  uploadedBy?: string;
  createdAt?: string;
}

export interface FSManualInfo {
  id?: string;
  fileName: string;
  fileSize: number;
  uploadedBy?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FSAcademicSession {
  id: string;
  name: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FSStudentRosterItem {
  id: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  classId: string;
  status: 'Active' | 'Graduated' | 'Not Completed' | 'Withdrawn' | string;
  createdAt: string;
}

export interface FSStudentWithdrawResult {
  id: string;
  status: 'Withdrawn' | string;
  withdrawnBy?: string;
  withdrawnAt?: string;
}

export type FSSemester = 'First' | 'Second';

export type FellowshipSubgroup =
  | 'Bible Study'
  | 'Prayer'
  | 'Drama'
  | 'Organizing'
  | 'Choir'
  | 'Church Mission'
  | 'Academic'
  | 'Evangelism/Follow-up'
  | 'Publicity';

export const CANONICAL_FELLOWSHIP_SUBGROUPS: FellowshipSubgroup[] = [
  'Bible Study',
  'Prayer',
  'Drama',
  'Organizing',
  'Choir',
  'Church Mission',
  'Academic',
  'Evangelism/Follow-up',
  'Publicity',
];

/**
 * Fellowship School Class item from GET /api/fs/classes, POST /api/fs/classes, PUT /api/fs/classes/:id
 */
export interface FSClass {
  id: string;
  name: string;
  academicSessionId?: string;
  academicSession: string;
  semester?: FSSemester | string;
  teacherCap?: number | null;
  description?: string | null;
  isActive: boolean;
  createdBy?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateFSClassPayload {
  name: string;
  academicSessionId: string;
  semester: FSSemester;
  teacherCap?: number;
  description?: string;
  academicSession?: string;
}

export interface UpdateFSClassPayload {
  name?: string;
  description?: string;
  teacherCap?: number | null;
  status?: 'Active' | 'Archived';
  isActive?: boolean;
}

export interface FinalizeFSClassGraduateInput {
  studentId: string;
  subgroup: string;
}

export interface FinalizeFSClassPayload {
  graduates: FinalizeFSClassGraduateInput[];
  confirmNoGraduates?: boolean;
}

export interface FinalizeFSClassGraduateOutcome {
  studentId: string;
  userId?: string;
  subgroup: string;
}

export interface FinalizeFSClassNotCompletedOutcome {
  studentId: string;
  userId?: string;
}

export interface FinalizeFSClassResult {
  classId: string;
  finalizedBy?: string;
  finalizedAt?: string;
  graduatedCount: number;
  notCompletedCount: number;
  graduates?: FinalizeFSClassGraduateOutcome[];
  notCompleted?: FinalizeFSClassNotCompletedOutcome[];
}

/**
 * Fellowship School Teacher Assignment item from GET /api/fs/teachers and POST /api/fs/classes/:id/teachers
 */
export interface FSTeacherAssignment {
  id: string;
  userId: string;
  classId: string;
  teacherName?: string;
  teacherEmail?: string;
  className?: string;
  academicSession?: string;
  assignedBy?: string | null;
  createdAt: string;
}

export interface EligibleFSTeacher {
  id: string;
  name: string;
  email: string;
  academicLevel?: string;
  department?: string;
  subgroup?: string;
  phone?: string;
}

export interface EligibleTeachersMeta {
  total: number;
  page: number;
  limit: number;
}

export interface PaginatedEligibleTeachers {
  teachers: EligibleFSTeacher[];
  meta: EligibleTeachersMeta;
}

export interface AssignFSTeacherPayload {
  classId: string;
  teacherId?: string;
  userId?: string;
}

export interface RemoveFSTeacherResult {
  id?: string;
  removed?: boolean;
  message?: string;
}



