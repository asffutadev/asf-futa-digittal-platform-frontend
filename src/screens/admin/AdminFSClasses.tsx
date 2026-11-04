/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Layers, 
  Users, 
  CheckCircle2, 
  AlertCircle,
  ShieldAlert,
  Plus,
  Edit2,
  RefreshCw,
  Loader2,
  X,
  GraduationCap,
  Calendar,
  UserCheck,
  Download
} from 'lucide-react';
import { fsService } from '../../services/fs/fs.service';
import { 
  FSClass, 
  FSTeacherAssignment, 
  FSStudentRosterItem,
  FinalizeFSClassGraduateInput,
  FSAcademicSession,
  CANONICAL_FELLOWSHIP_SUBGROUPS,
  FSSemester
} from '../../types';

const FELLOWSHIP_SUBGROUPS = CANONICAL_FELLOWSHIP_SUBGROUPS;

export const AdminFSClasses: React.FC = () => {
  const navigate = useNavigate();

  const [classes, setClasses] = useState<FSClass[]>([]);
  const [sessions, setSessions] = useState<FSAcademicSession[]>([]);
  const [teacherAssignments, setTeacherAssignments] = useState<FSTeacherAssignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOfficeForbidden, setIsOfficeForbidden] = useState(false);

  // Filter state
  const [sessionFilter, setSessionFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Create / Edit Class Modal State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<FSClass | null>(null);
  const [classNameInput, setClassNameInput] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [sessionInput, setSessionInput] = useState('');
  const [semesterInput, setSemesterInput] = useState<FSSemester>('First');
  const [teacherCapInput, setTeacherCapInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [isActiveInput, setIsActiveInput] = useState(true);
  const [isSavingClass, setIsSavingClass] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Finalize Class Modal State
  const [finalizingClass, setFinalizingClass] = useState<FSClass | null>(null);
  const [classStudents, setClassStudents] = useState<FSStudentRosterItem[]>([]);
  const [isLoadingClassStudents, setIsLoadingClassStudents] = useState(false);
  const [selectedGraduates, setSelectedGraduates] = useState<Record<string, string>>({});
  const [confirmNoGraduates, setConfirmNoGraduates] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setIsOfficeForbidden(false);
    try {
      const [classesList, sessionsList, assignmentsList] = await Promise.all([
        fsService.getClasses(),
        fsService.getAcademicSessions().catch((err: any) => {
          if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
            setIsOfficeForbidden(true);
            setError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office has administrative access to Fellowship School classes.');
          }
          return [] as FSAcademicSession[];
        }),
        fsService.getTeacherAssignments().catch(() => [] as FSTeacherAssignment[]),
      ]);
      setClasses(Array.isArray(classesList) ? classesList : []);
      setSessions(Array.isArray(sessionsList) ? sessionsList : []);
      setTeacherAssignments(Array.isArray(assignmentsList) ? assignmentsList : []);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        setIsOfficeForbidden(true);
        setError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office has administrative access to Fellowship School classes.');
      } else {
        setError(err?.message || 'Unable to load Fellowship School classes from the server.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingClass(null);
    setClassNameInput('');
    // Leave session unselected by default - require VP to explicitly choose
    setSelectedSessionId('');
    setSessionInput('');
    setSemesterInput('First');
    setTeacherCapInput('');
    setDescriptionInput('');
    setIsActiveInput(true);
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const openEditModal = (cls: FSClass) => {
    setEditingClass(cls);
    setClassNameInput(cls.name);
    setSelectedSessionId(cls.academicSessionId || '');
    setSessionInput(cls.academicSession || '');
    setSemesterInput((cls.semester as any) === 'Second' ? 'Second' : 'First');
    setTeacherCapInput(cls.teacherCap !== undefined && cls.teacherCap !== null ? String(cls.teacherCap) : '');
    setDescriptionInput(cls.description || '');
    setIsActiveInput(cls.isActive);
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleExportRoster = async (cls: FSClass) => {
    try {
      showToast(`Exporting roster for ${cls.name}...`);
      const blob = await fsService.exportClassRoster(cls.id);
      if (blob.type && blob.type.includes('application/json')) {
        const text = await blob.text();
        try {
          const parsed = JSON.parse(text);
          if (parsed?.error || parsed?.success === false) {
            throw new Error(parsed?.error?.message || 'Export failed');
          }
        } catch (e: any) {
          if (e.message && !e.message.includes('JSON')) throw e;
        }
      }
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${cls.name.toLowerCase().replace(/\s+/g, '-')}-roster.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast(`Roster export downloaded for ${cls.name}.`);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        showToast('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may export class rosters.', 'error');
      } else {
        showToast(err?.message || 'Failed to export class roster.', 'error');
      }
    }
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = classNameInput.trim();
    if (trimmedName.length < 2 || trimmedName.length > 255) {
      setFormError('Class name must be between 2 and 255 characters.');
      return;
    }

    if (descriptionInput.trim().length > 1000) {
      setFormError('Class description must not exceed 1000 characters.');
      return;
    }

    let parsedCap: number | null | undefined = undefined;
    if (teacherCapInput.trim()) {
      const capNum = Number(teacherCapInput.trim());
      if (!Number.isInteger(capNum) || capNum <= 0) {
        setFormError('Teacher cap must be a positive integer.');
        return;
      }
      parsedCap = capNum;
    } else if (editingClass) {
      // Empty input on edit clears the teacher cap (teacherCap: null)
      parsedCap = null;
    }

    setIsSavingClass(true);
    try {
      if (editingClass) {
        const updated = await fsService.updateClass(editingClass.id, {
          name: trimmedName,
          description: descriptionInput.trim() || undefined,
          teacherCap: parsedCap,
          status: isActiveInput ? 'Active' : 'Archived',
        });
        setClasses(prev => prev.map(c => (c.id === editingClass.id ? updated : c)));
        showToast(`Updated FS Class "${updated.name}".`);
      } else {
        const sessId = selectedSessionId.trim();
        if (!sessId) {
          setFormError('Please select an academic session.');
          setIsSavingClass(false);
          return;
        }

        const created = await fsService.createClass({
          name: trimmedName,
          academicSessionId: sessId,
          semester: semesterInput,
          teacherCap: parsedCap || undefined,
          description: descriptionInput.trim() || undefined,
        });
        setClasses(prev => [created, ...prev]);
        showToast(`Created FS Class "${created.name}".`);
      }
      setIsFormModalOpen(false);
    } catch (err: any) {
      const code = err?.code || err?.details?.error?.code;
      if (err?.status === 403 || code === 'OFFICE_REQUIRED') {
        setFormError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may create or update Fellowship School classes.');
      } else if (code === 'INVALID_ACADEMIC_SESSION') {
        setFormError('The selected academic session is invalid or does not exist (INVALID_ACADEMIC_SESSION).');
      } else if (code === 'VALIDATION_ERROR') {
        setFormError(err?.message || 'Validation error: please verify class parameters.');
      } else if (code === 'CLASS_ALREADY_FINALIZED') {
        setFormError('Conflict: This class has already been finalized and cannot be modified.');
      } else if (code === 'CLASS_NAME_EXISTS') {
        setFormError('A class with this name already exists in the selected academic session (CLASS_NAME_EXISTS).');
      } else if (code === 'CLASS_NOT_FOUND') {
        setFormError('Class record could not be found on the server (CLASS_NOT_FOUND).');
      } else {
        setFormError(err?.message || 'Failed to save Fellowship School class.');
      }
    } finally {
      setIsSavingClass(false);
    }
  };

  const openFinalizeModal = async (cls: FSClass) => {
    setFinalizingClass(cls);
    setSelectedGraduates({});
    setConfirmNoGraduates(false);
    setFinalizeError(null);
    setIsLoadingClassStudents(true);
    try {
      const roster = await fsService.getStudentRoster(cls.id);
      const activeInClass = (Array.isArray(roster) ? roster : []).filter(
        s => s.status.toLowerCase() === 'active'
      );
      setClassStudents(activeInClass);
    } catch (err: any) {
      setFinalizeError(err?.message || 'Unable to load active students for this class.');
      setClassStudents([]);
    } finally {
      setIsLoadingClassStudents(false);
    }
  };

  const toggleGraduateStudent = (studentId: string) => {
    setSelectedGraduates(prev => {
      const next = { ...prev };
      if (studentId in next) {
        delete next[studentId];
      } else {
        next[studentId] = FELLOWSHIP_SUBGROUPS[0];
      }
      return next;
    });
    setConfirmNoGraduates(false);
    setFinalizeError(null);
  };

  const updateGraduateSubgroup = (studentId: string, subgroup: string) => {
    setSelectedGraduates(prev => ({
      ...prev,
      [studentId]: subgroup,
    }));
  };

  const handleConfirmFinalize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalizingClass) return;
    setFinalizeError(null);

    const graduates: FinalizeFSClassGraduateInput[] = Object.entries(selectedGraduates).map(
      ([studentId, subgroup]) => ({
        studentId,
        subgroup: subgroup.trim(),
      })
    );

    // Prevent duplicate student IDs
    const studentIds = graduates.map(g => g.studentId);
    if (new Set(studentIds).size !== studentIds.length) {
      setFinalizeError('Duplicate student record ID detected in graduates selection (DUPLICATE_STUDENT).');
      return;
    }

    if (graduates.some(g => !g.subgroup)) {
      setFinalizeError('Every selected graduate must be assigned a target canonical subgroup.');
      return;
    }

    if (graduates.length === 0 && !confirmNoGraduates) {
      setFinalizeError('No graduates are selected. You must check "Confirm finalizing with zero graduates" to mark all remaining Active students as Not Completed.');
      return;
    }

    setIsFinalizing(true);
    try {
      const result = await fsService.finalizeClass(finalizingClass.id, {
        graduates,
        confirmNoGraduates: graduates.length === 0 ? true : confirmNoGraduates,
      });
      setClasses(prev =>
        prev.map(c =>
          c.id === finalizingClass.id
            ? { ...c, isActive: false }
            : c
        )
      );
      setFinalizingClass(null);
      showToast(
        `Class "${finalizingClass.name}" finalized (${result.graduatedCount} Graduated, ${result.notCompletedCount} Not Completed).`
      );
    } catch (err: any) {
      const code = err?.code || err?.details?.error?.code;
      if (err?.status === 403 || code === 'OFFICE_REQUIRED') {
        setFinalizeError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may finalize Fellowship School classes.');
      } else if (code === 'DUPLICATE_STUDENT') {
        setFinalizeError('Duplicate student ID detected in the submitted graduates list (DUPLICATE_STUDENT).');
      } else if (code === 'EMPTY_GRADUATES' || code === 'CONFIRM_NO_GRADUATES_REQUIRED') {
        setFinalizeError('Finalizing with zero graduates requires explicit confirmation (EMPTY_GRADUATES).');
      } else if (code === 'NO_ACTIVE_STUDENTS') {
        setFinalizeError('This class has no active students to finalize (NO_ACTIVE_STUDENTS).');
      } else if (code === 'FINALIZE_CONFLICT') {
        setFinalizeError('Finalization conflict: Class status or student records have changed concurrently (FINALIZE_CONFLICT).');
      } else if (code === 'FINALIZE_INVALID_STUDENTS') {
        const details = err?.details || err?.error?.details;
        if (Array.isArray(details) && details.length > 0) {
          const detailMsgs = details.map((d: any) => `${d.studentId || d.name || 'Student'}: ${d.reason || d.message}`).join('; ');
          setFinalizeError(`Invalid students detected for finalization: ${detailMsgs}`);
        } else if (typeof details === 'object' && details !== null) {
          setFinalizeError(`Invalid students detected: ${JSON.stringify(details)}`);
        } else {
          setFinalizeError('One or more selected students cannot be finalized (FINALIZE_INVALID_STUDENTS).');
        }
      } else if (code === 'CLASS_ALREADY_FINALIZED' || code === 'CLASS_NOT_ACTIVE') {
        setFinalizeError('This class has already been finalized or is not active.');
      } else if (code === 'INVALID_CLASS_STUDENT' || code === 'STUDENT_NOT_IN_CLASS' || code === 'STUDENT_NOT_ACTIVE') {
        setFinalizeError('One or more selected students do not belong to this class or are not currently Active.');
      } else if (code === 'SUBGROUP_REQUIRED') {
        setFinalizeError('Every selected graduate requires a canonical fellowship subgroup (SUBGROUP_REQUIRED).');
      } else if (code === 'CLASS_NOT_FOUND') {
        setFinalizeError('Class was not found on the server (CLASS_NOT_FOUND).');
      } else {
        setFinalizeError(err?.message || 'Failed to finalize Fellowship School class.');
      }
    } finally {
      setIsFinalizing(false);
    }
  };

  const filteredClasses = classes.filter(cls => {
    if (sessionFilter && cls.academicSession !== sessionFilter) {
      return false;
    }
    if (statusFilter === 'Active' && !cls.isActive) {
      return false;
    }
    if (statusFilter === 'Finalized' && cls.isActive) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 select-none relative" id="fs-classes-screen">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role={toastMessage.type === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold animate-in fade-in slide-in-from-bottom-4 ${
            toastMessage.type === 'error'
              ? 'bg-rose-950 text-white border-rose-800'
              : 'bg-[#18181B] text-white border-white/10'
          }`}
        >
          {toastMessage.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-[#5B0617] text-white rounded">
              FELLOWSHIP SCHOOL
            </span>
            <span className="text-xs text-[#52525B] font-medium">• Class Management &amp; Finalization</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B] tracking-tight">
            FS Classes
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            Manage Fellowship School classes, assign active teachers, and execute class finalization workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => loadData()}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-xs font-bold text-[#18181B] transition-all"
            id="fs-refresh-classes-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => navigate('/admin/fs/students')}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#18181B] transition-all"
          >
            <Users className="w-4 h-4 text-[#5B0617]" />
            <span>Student Roster</span>
          </button>
          <button
            onClick={openCreateModal}
            disabled={isOfficeForbidden}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
            id="fs-create-class-btn"
          >
            <Plus className="w-4 h-4" />
            <span>Create Class</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#5B0617]" />
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              aria-label="Filter classes by Academic Session"
              className="px-3 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs font-bold text-[#18181B] focus:outline-hidden focus:border-[#5B0617]"
              id="fs-classes-session-filter"
            >
              <option value="">All Academic Sessions</option>
              {sessions.map((sess) => (
                <option key={sess.id} value={sess.name}>
                  {sess.name} {sess.isActive ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter classes by status"
            className="px-3 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs font-bold text-[#18181B] focus:outline-hidden focus:border-[#5B0617]"
            id="fs-classes-status-filter"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Finalized">Finalized / Inactive</option>
          </select>
        </div>

        <div className="text-xs text-[#52525B] font-medium">
          Showing <strong className="text-[#18181B]">{filteredClasses.length}</strong> class{filteredClasses.length === 1 ? '' : 'es'}
        </div>
      </div>

      {/* Classes Directory */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-12 text-center shadow-xs space-y-2">
          <Loader2 className="w-8 h-8 text-[#5B0617] animate-spin mx-auto" />
          <h3 className="text-sm font-bold text-[#18181B]">Loading Fellowship School Classes</h3>
          <p className="text-xs text-[#52525B]">Fetching live class cohorts from GET /api/fs/classes...</p>
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-xs space-y-3" role="alert">
          {isOfficeForbidden ? (
            <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
          ) : (
            <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          )}
          <h3 className="text-sm font-bold text-[#18181B]">
            {isOfficeForbidden ? 'Vice President Office Required' : 'Unable to Load Classes'}
          </h3>
          <p className="text-xs text-[#52525B] max-w-md mx-auto">{error}</p>
          {!isOfficeForbidden && (
            <button
              onClick={() => loadData()}
              className="px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] transition-colors"
            >
              Retry
            </button>
          )}
        </div>
      ) : filteredClasses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E4E4E7] p-12 text-center shadow-xs space-y-3">
          <Layers className="w-8 h-8 text-[#52525B] mx-auto opacity-50" />
          <h3 className="text-base font-serif font-bold text-[#18181B]">No Fellowship School Classes Found</h3>
          <p className="text-xs text-[#52525B] max-w-md mx-auto">
            Create an active Fellowship School class for the current academic session to enroll approved applicants and assign teachers.
          </p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Class</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="fs-classes-list">
          {filteredClasses.map((cls) => {
            const isActive = cls.isActive;
            const assignedTeachers = teacherAssignments.filter(t => t.classId === cls.id);

            return (
              <div
                key={cls.id}
                className="bg-white rounded-2xl border border-[#E4E4E7] p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#5B0617]/40 transition-all"
                data-testid={`fs-class-card-${cls.id}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-serif font-bold text-[#18181B]">
                          {cls.name}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          }`}
                        >
                          {isActive ? 'Active' : 'Finalized'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52525B] mt-0.5">
                        Session: <strong className="text-[#18181B]">{cls.academicSession}</strong> • Semester: <strong className="text-[#18181B]">{cls.semester || 'First'}</strong>
                        {cls.teacherCap !== undefined && cls.teacherCap !== null && (
                          <> • Cap: <strong className="text-[#18181B]">{cls.teacherCap}</strong></>
                        )}
                        {' '}• ID: <code className="font-mono text-[10px]">{cls.id}</code>
                      </p>
                    </div>
                  </div>

                  {/* Assigned Teachers */}
                  <div className="bg-[#FAF8F5] rounded-xl border border-[#E4E4E7] p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-[#52525B]">
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#5B0617]" />
                        <span>Assigned Teachers ({assignedTeachers.length})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/admin/fs/teachers')}
                        className="text-[10px] text-[#5B0617] hover:underline"
                      >
                        Manage
                      </button>
                    </div>
                    {assignedTeachers.length === 0 ? (
                      <p className="text-[11px] text-[#52525B] italic">No teachers assigned yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {assignedTeachers.map(t => (
                          <span
                            key={t.id}
                            className="px-2 py-0.5 rounded-md bg-white border border-[#E4E4E7] text-[11px] font-medium text-[#18181B]"
                          >
                            {t.teacherName || t.userId}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E4E7] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => navigate(`/admin/fs/students?classId=${encodeURIComponent(cls.id)}`)}
                      className="text-xs font-bold text-[#52525B] hover:text-[#18181B] flex items-center gap-1"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Class Roster</span>
                    </button>
                    <button
                      onClick={() => handleExportRoster(cls)}
                      className="text-xs font-bold text-[#52525B] hover:text-[#18181B] flex items-center gap-1"
                      title="Download CSV roster"
                      data-testid={`export-roster-btn-${cls.id}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export CSV</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(cls)}
                      disabled={!isActive}
                      className="px-3 py-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-[#18181B] text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                      data-testid={`edit-class-btn-${cls.id}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Class</span>
                    </button>
                    <button
                      onClick={() => openFinalizeModal(cls)}
                      disabled={!isActive}
                      className="px-3.5 py-1.5 rounded-lg bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                      data-testid={`finalize-class-btn-${cls.id}`}
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>{isActive ? 'Finalize Class' : 'Finalized'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Class Modal */}
      {isFormModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="fs-class-modal-title"
          id="fs-class-form-modal"
        >
          <div className="bg-white rounded-2xl border border-[#E4E4E7] max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="fs-class-modal-title" className="text-lg font-serif font-bold text-[#18181B]">
                  {editingClass ? `Edit Class: ${editingClass.name}` : 'Create Fellowship School Class'}
                </h2>
                <p className="text-xs text-[#52525B]">
                  {editingClass
                    ? 'Update class name, description, teacher cap, or active status (PUT /api/fs/classes/:id).'
                    : 'Create a new class cohort for an academic session (POST /api/fs/classes).'}
                </p>
              </div>
              <button
                onClick={() => setIsFormModalOpen(false)}
                disabled={isSavingClass}
                aria-label="Close class form dialog"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveClass} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="fs-class-name-input" className="block text-xs font-bold text-[#18181B]">
                  Class Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="fs-class-name-input"
                  type="text"
                  value={classNameInput}
                  onChange={(e) => setClassNameInput(e.target.value)}
                  placeholder="e.g., Batch A - Harmattan Cohort"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
                />
              </div>

              {editingClass ? (
                /* Edit mode: Session & Semester are immutable */
                <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7]">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#52525B] block">Academic Session</span>
                    <span className="text-xs font-bold text-[#18181B]">{sessionInput}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#52525B] block">Semester</span>
                    <span className="text-xs font-bold text-[#18181B]">{semesterInput} Semester</span>
                  </div>
                  <p className="col-span-2 text-[10px] text-[#52525B] italic">
                    Academic session and semester cannot be changed after creation.
                  </p>
                </div>
              ) : (
                /* Create mode: Session & Semester selection */
                <>
                  <div className="space-y-1.5">
                    <label htmlFor="fs-class-session-select" className="block text-xs font-bold text-[#18181B]">
                      Academic Session <span className="text-rose-600">*</span>
                    </label>
                    {sessions.length > 0 ? (
                      <select
                        id="fs-class-session-select"
                        value={selectedSessionId}
                        onChange={(e) => {
                          const sess = sessions.find(s => s.id === e.target.value);
                          setSelectedSessionId(e.target.value);
                          if (sess) setSessionInput(sess.name);
                        }}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
                      >
                        <option value="">-- Select Academic Session (Required) --</option>
                        {sessions.map((sess) => (
                          <option key={sess.id} value={sess.id}>
                            {sess.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="fs-class-session-select"
                        type="text"
                        value={sessionInput}
                        onChange={(e) => {
                          setSessionInput(e.target.value);
                          setSelectedSessionId(e.target.value);
                        }}
                        placeholder="e.g., 2025/2026"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="fs-class-semester-select" className="block text-xs font-bold text-[#18181B]">
                      Semester <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="fs-class-semester-select"
                      value={semesterInput}
                      onChange={(e) => setSemesterInput(e.target.value as FSSemester)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
                    >
                      <option value="First">First Semester</option>
                      <option value="Second">Second Semester</option>
                    </select>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label htmlFor="fs-class-teacher-cap-input" className="block text-xs font-bold text-[#18181B]">
                  Teacher Cap {editingClass ? '(leave blank to remove cap)' : '(optional)'}
                </label>
                <input
                  id="fs-class-teacher-cap-input"
                  type="number"
                  min="1"
                  step="1"
                  value={teacherCapInput}
                  onChange={(e) => setTeacherCapInput(e.target.value)}
                  placeholder="e.g., 4"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
                />
                <p className="text-[10px] text-[#52525B]">
                  {editingClass ? 'Clear input and save to remove the teacher cap (sets teacherCap: null).' : 'Maximum number of teachers allowed in this cohort.'}
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="fs-class-description-input" className="block text-xs font-bold text-[#18181B]">
                  Description (optional)
                </label>
                <textarea
                  id="fs-class-description-input"
                  value={descriptionInput}
                  onChange={(e) => setDescriptionInput(e.target.value)}
                  placeholder="Optional cohort description or schedule notes..."
                  rows={2}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white resize-none"
                />
              </div>

              {editingClass && (
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={isActiveInput}
                    onChange={(e) => setIsActiveInput(e.target.checked)}
                    className="rounded border-[#E4E4E7] text-[#5B0617] focus:ring-[#5B0617]"
                  />
                  <span className="font-bold text-[#18181B]">Class is Active</span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  disabled={isSavingClass}
                  className="px-4 py-2 rounded-xl border border-[#E4E4E7] text-xs font-bold text-[#52525B] hover:text-[#18181B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingClass}
                  className="px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                  id="fs-save-class-submit-btn"
                >
                  {isSavingClass && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingClass ? 'Save Changes' : 'Create Class'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Finalize Class Modal */}
      {finalizingClass && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finalize-class-modal-title"
          id="fs-finalize-class-modal"
        >
          <div className="bg-white rounded-2xl border border-[#E4E4E7] max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="finalize-class-modal-title" className="text-lg font-serif font-bold text-[#18181B]">
                  Finalize Class: {finalizingClass.name}
                </h2>
                <p className="text-xs text-[#52525B]">
                  Select Active students who graduated and assign their target subgroup. Unselected Active students in this class will be marked <strong>Not Completed</strong>.
                </p>
              </div>
              <button
                onClick={() => setFinalizingClass(null)}
                disabled={isFinalizing}
                aria-label="Close finalization dialog"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {finalizeError && (
              <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{finalizeError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmFinalize} className="space-y-4">
              {/* Outcome summary */}
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-xs space-y-1.5">
                <p className="font-bold text-[#18181B]">Finalization Outcome Summary:</p>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-[#52525B]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                    <span><strong className="text-emerald-700 font-bold">{Object.keys(selectedGraduates).length}</strong> graduating to subgroups</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-600 inline-block" />
                    <span><strong className="text-amber-700 font-bold">{Math.max(0, classStudents.length - Object.keys(selectedGraduates).length)}</strong> becoming Not Completed</span>
                  </span>
                </div>
              </div>

              {isLoadingClassStudents ? (
                <div className="p-8 text-center space-y-2">
                  <Loader2 className="w-6 h-6 text-[#5B0617] animate-spin mx-auto" />
                  <p className="text-xs text-[#52525B]">Loading active students in {finalizingClass.name}...</p>
                </div>
              ) : classStudents.length === 0 ? (
                <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-center space-y-1">
                  <p className="text-xs font-bold text-[#18181B]">No Active Students in This Class</p>
                  <p className="text-[11px] text-[#52525B]">
                    You can still finalize this class by confirming zero graduates below.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {classStudents.map((student) => {
                    const isSelected = student.id in selectedGraduates;
                    const existingSubgroup = (student as any).subgroup;
                    return (
                      <div
                        key={student.id}
                        className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-emerald-50/40 border-emerald-200'
                            : 'bg-[#FAF8F5] border-[#E4E4E7]'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleGraduateStudent(student.id)}
                            className="rounded border-[#E4E4E7] text-[#5B0617] focus:ring-[#5B0617]"
                            data-testid={`select-graduate-${student.id}`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#18181B] truncate">
                              {student.studentName || student.id}
                            </p>
                            <p className="text-[11px] text-[#52525B] truncate">
                              {student.studentEmail || student.userId}
                            </p>
                          </div>
                        </label>

                        {isSelected ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] font-bold text-emerald-800">Subgroup:</span>
                            {existingSubgroup ? (
                              <span className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-900" title="Existing subgroup is preserved and cannot be overwritten">
                                {existingSubgroup} (Existing)
                              </span>
                            ) : (
                              <select
                                value={selectedGraduates[student.id] || ''}
                                onChange={(e) => updateGraduateSubgroup(student.id, e.target.value)}
                                aria-label={`Subgroup for ${student.studentName || student.id}`}
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-bold text-[#18181B]"
                                data-testid={`graduate-subgroup-${student.id}`}
                              >
                                {FELLOWSHIP_SUBGROUPS.map((sg) => (
                                  <option key={sg} value={sg}>
                                    {sg}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 shrink-0">
                            Will mark Not Completed
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {Object.keys(selectedGraduates).length === 0 && (
                <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer text-xs text-amber-900">
                  <input
                    type="checkbox"
                    checked={confirmNoGraduates}
                    onChange={(e) => setConfirmNoGraduates(e.target.checked)}
                    className="mt-0.5 rounded border-amber-300 text-[#5B0617] focus:ring-[#5B0617]"
                    id="confirm-no-graduates-checkbox"
                  />
                  <span>
                    <strong>Confirm finalizing with zero graduates:</strong> No students are selected to graduate. Proceeding will finalize the class and mark any remaining Active students as <strong>Not Completed</strong>.
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E4E4E7]">
                <button
                  type="button"
                  onClick={() => setFinalizingClass(null)}
                  disabled={isFinalizing}
                  className="px-4 py-2 rounded-xl border border-[#E4E4E7] text-xs font-bold text-[#52525B] hover:text-[#18181B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isFinalizing}
                  className="px-5 py-2 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                  id="confirm-finalize-class-btn"
                >
                  {isFinalizing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Finalizing...</span>
                    </>
                  ) : (
                    <>
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Finalize Class ({Object.keys(selectedGraduates).length} Graduates)</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

