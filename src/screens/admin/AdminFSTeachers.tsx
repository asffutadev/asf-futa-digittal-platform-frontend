/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  UserCheck, 
  Users, 
  Plus,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  UserX,
  Search
} from 'lucide-react';
import { fsService } from '../../services/fs/fs.service';
import { FSTeacherAssignment, FSClass, EligibleFSTeacher } from '../../types';
import { DataTable, TableColumn } from '../../components/common/table';

export const AdminFSTeachers: React.FC = () => {
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState<FSTeacherAssignment[]>([]);
  const [classes, setClasses] = useState<FSClass[]>([]);
  const [eligibleTeachers, setEligibleTeachers] = useState<EligibleFSTeacher[]>([]);
  const [eligiblePage, setEligiblePage] = useState(1);
  const [eligibleLimit] = useState(20);
  const [eligibleMeta, setEligibleMeta] = useState<{ total: number; page: number; limit: number }>({ total: 0, page: 1, limit: 20 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOfficeForbidden, setIsOfficeForbidden] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [userIdInput, setUserIdInput] = useState('');
  const [classIdInput, setClassIdInput] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadTeachers = useCallback(async (filterClassId?: string, page: number = eligiblePage) => {
    setIsLoading(true);
    setError(null);
    setIsOfficeForbidden(false);
    try {
      const [list, classesList, eligibleRes] = await Promise.all([
        fsService.getTeacherAssignments(filterClassId || undefined),
        fsService.getClasses().catch(() => [] as FSClass[]),
        fsService.getEligibleTeachers(page, eligibleLimit).catch(() => ({
          teachers: [] as EligibleFSTeacher[],
          meta: { total: 0, page, limit: eligibleLimit },
        })),
      ]);
      setAssignments(Array.isArray(list) ? list : []);
      const validClasses = Array.isArray(classesList) ? classesList : [];
      setClasses(validClasses);
      setEligibleTeachers(Array.isArray(eligibleRes?.teachers) ? eligibleRes.teachers : []);
      setEligibleMeta(eligibleRes?.meta || { total: 0, page, limit: eligibleLimit });
      const firstActive = validClasses.find(c => c.isActive);
      if (firstActive && !classIdInput) {
        setClassIdInput(firstActive.id);
      }
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        setIsOfficeForbidden(true);
        setError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office has administrative access to Fellowship School teachers.');
      } else {
        setError(err?.message || 'Unable to load Fellowship School teachers from the server.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [classIdInput, eligiblePage, eligibleLimit]);

  useEffect(() => {
    loadTeachers(classFilter || undefined, eligiblePage);
  }, [loadTeachers, classFilter, eligiblePage]);

  const activeClasses = classes.filter(c => c.isActive);

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const trimmedUserId = userIdInput.trim();
    const trimmedClassId = classIdInput.trim();
    if (!trimmedUserId) {
      setAddError('Please enter a valid Member User ID.');
      return;
    }
    if (!trimmedClassId) {
      setAddError('Please select an active Fellowship School class.');
      return;
    }

    setIsAdding(true);
    try {
      const record = await fsService.assignTeacher({
        classId: trimmedClassId,
        teacherId: trimmedUserId,
      });
      setAssignments(prev => [record, ...prev]);
      setUserIdInput('');
      showToast(`Assigned ${record.teacherName || record.userId} to class.`);
    } catch (err: any) {
      const code = err?.code || err?.details?.error?.code;
      if (err?.status === 403 || code === 'OFFICE_REQUIRED') {
        setAddError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may assign Fellowship School teachers.');
      } else if (code === 'USER_NOT_FOUND') {
        setAddError('Member User ID was not found (USER_NOT_FOUND).');
      } else if (code === 'CLASS_NOT_FOUND') {
        setAddError('Selected Fellowship School class was not found (CLASS_NOT_FOUND).');
      } else if (code === 'CLASS_NOT_ACTIVE') {
        setAddError('Teachers can only be assigned to an active Fellowship School class (CLASS_NOT_ACTIVE).');
      } else if (code === 'TEACHER_ALREADY_ASSIGNED') {
        setAddError('This teacher is already assigned to the selected class (TEACHER_ALREADY_ASSIGNED).');
      } else if (code === 'TEACHER_CAP_EXCEEDED' || code === 'MAX_TEACHERS_REACHED') {
        setAddError('This class has reached its maximum teacher capacity (TEACHER_CAP_EXCEEDED).');
      } else {
        setAddError(err?.message || 'Failed to assign Fellowship School teacher.');
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveAssignment = async (assignment: FSTeacherAssignment) => {
    setRemovingId(assignment.id);
    try {
      await fsService.removeTeacherAssignment(assignment.classId, assignment.userId);
      setAssignments(prev => prev.filter(t => t.id !== assignment.id));
      showToast(
        `Removed teacher assignment for ${assignment.teacherName || assignment.userId}.`
      );
    } catch (err: any) {
      const code = err?.code || err?.details?.error?.code;
      if (err?.status === 403 || code === 'OFFICE_REQUIRED') {
        showToast('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may remove teacher assignments.', 'error');
      } else if (code === 'TEACHER_ASSIGNMENT_NOT_FOUND' || code === 'TEACHER_NOT_FOUND') {
        showToast('Teacher assignment was not found on the server.', 'error');
      } else {
        showToast(err?.message || 'Failed to remove teacher assignment.', 'error');
      }
    } finally {
      setRemovingId(null);
    }
  };

  const filteredAssignments = assignments.filter(t => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (t.teacherName || '').toLowerCase().includes(q) ||
      (t.teacherEmail || '').toLowerCase().includes(q) ||
      (t.className || '').toLowerCase().includes(q) ||
      t.userId.toLowerCase().includes(q) ||
      t.classId.toLowerCase().includes(q)
    );
  });

  const teacherColumns: TableColumn<FSTeacherAssignment>[] = [
    {
      id: 'teacher',
      header: 'Teacher',
      headerClassName: 'py-3 px-4',
      className: 'py-3.5 px-4',
      cell: (assignment) => (
        <div>
          <p className="font-bold text-[#18181B]">{assignment.teacherName || `Teacher (${assignment.userId})`}</p>
          {assignment.teacherEmail && <p className="text-[11px] text-[#52525B]">{assignment.teacherEmail}</p>}
        </div>
      ),
    },
    {
      id: 'assignedClass',
      header: 'Assigned Class',
      headerClassName: 'py-3 px-4',
      className: 'py-3.5 px-4',
      cell: (assignment) => {
        const classLabel =
          assignment.className ||
          classes.find(c => c.id === assignment.classId)?.name ||
          assignment.classId;
        return (
          <div>
            <span className="font-bold text-[#18181B]">{classLabel}</span>
            {assignment.academicSession && (
              <span className="ml-1.5 text-[11px] text-[#52525B]">({assignment.academicSession})</span>
            )}
          </div>
        );
      },
    },
    {
      id: 'userId',
      header: 'User ID',
      headerClassName: 'py-3 px-4',
      className: 'py-3.5 px-4 font-mono text-[11px] text-[#52525B] tabular-nums',
      cell: (assignment) => assignment.userId,
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'right',
      headerClassName: 'py-3 px-4 text-right',
      className: 'py-3.5 px-4 text-right',
      cell: (assignment) => {
        const isBusy = removingId === assignment.id;
        return (
          <button
            onClick={() => handleRemoveAssignment(assignment)}
            disabled={isBusy}
            className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-[11px] transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            data-testid={`remove-teacher-assignment-${assignment.id}`}
          >
            {isBusy ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <UserX className="w-3 h-3" />
            )}
            <span>Remove</span>
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 select-none relative" id="fs-teachers-screen">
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
            <span className="text-xs text-[#52525B] font-medium">• FS Teachers &amp; Class Assignments</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#18181B] tracking-tight">
            FS Teachers
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            Assign teachers to active Fellowship School classes and manage teacher assignments (`POST /api/fs/classes/:id/teachers`).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => loadTeachers(classFilter || undefined)}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-xs font-bold text-[#18181B] transition-all"
            id="fs-refresh-teachers-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => navigate('/admin/fs/classes')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all shadow-xs"
          >
            <Users className="w-4 h-4" />
            <span>View FS Classes</span>
          </button>
        </div>
      </div>

      {/* Assign Teacher to Active Class Card */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm sm:text-base font-serif font-bold text-[#18181B]">
            Assign Teacher to Active FS Class
          </h2>
          <p className="text-xs text-[#52525B]">
            Select an eligible teacher or enter a registered member&apos;s User ID and select an active Fellowship School class (`POST /api/fs/classes/:id/teachers`).
          </p>
        </div>

        {addError && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{addError}</span>
          </div>
        )}

        <form onSubmit={handleAssignTeacher} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {eligibleTeachers.length > 0 ? (
            <select
              value={userIdInput}
              onChange={(e) => setUserIdInput(e.target.value)}
              disabled={isAdding || isOfficeForbidden}
              aria-label="Select Eligible Teacher"
              className="sm:col-span-5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
              id="fs-add-teacher-userid-select"
            >
              <option value="">-- Select Eligible Teacher --</option>
              {eligibleTeachers.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.email})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={userIdInput}
              onChange={(e) => setUserIdInput(e.target.value)}
              placeholder="Enter Member User ID..."
              disabled={isAdding || isOfficeForbidden}
              className="sm:col-span-5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
              id="fs-add-teacher-userid-input"
            />
          )}
          {activeClasses.length > 0 ? (
            <select
              value={classIdInput}
              onChange={(e) => setClassIdInput(e.target.value)}
              disabled={isAdding || isOfficeForbidden}
              aria-label="Select Active FS Class"
              className="sm:col-span-4 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
              id="fs-add-teacher-classid-select"
            >
              <option value="">-- Select Active Class --</option>
              {activeClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.academicSession})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={classIdInput}
              onChange={(e) => setClassIdInput(e.target.value)}
              placeholder="Enter Active Class ID..."
              disabled={isAdding || isOfficeForbidden}
              className="sm:col-span-4 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
              id="fs-add-teacher-classid-input"
            />
          )}
          <button
            type="submit"
            disabled={isAdding || !userIdInput.trim() || !classIdInput.trim() || isOfficeForbidden}
            className="sm:col-span-3 px-4 py-2.5 rounded-xl bg-[#5B0617] hover:bg-[#7A1F2B] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
            id="fs-add-teacher-submit-btn"
          >
            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Assign Teacher</span>
          </button>
        </form>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teacher assignments by name, email, class, or User ID..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
            id="fs-teachers-search-input"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter teacher assignments by class"
            className="w-full px-3 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs font-bold text-[#18181B] focus:outline-hidden focus:border-[#5B0617]"
            id="fs-teachers-class-filter"
          >
            <option value="">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.academicSession})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Teachers Directory */}
      <div id="fs-teachers-list-section">
        {error ? (
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-8 text-center space-y-3" role="alert">
            {isOfficeForbidden ? (
              <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
            ) : (
              <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
            )}
            <p className="text-sm font-bold text-[#18181B]">
              {isOfficeForbidden ? 'Vice President Office Required' : 'Unable to Load Teacher Assignments'}
            </p>
            <p className="text-xs text-[#52525B] max-w-md mx-auto">{error}</p>
            {!isOfficeForbidden && (
              <button
                onClick={() => loadTeachers(classFilter || undefined)}
                className="px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] transition-colors cursor-pointer"
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <DataTable<FSTeacherAssignment>
            data={filteredAssignments}
            columns={teacherColumns}
            keyExtractor={(assignment) => assignment.id}
            isLoading={isLoading}
            loadingMessage="Loading Fellowship School teacher assignments..."
            ariaLabel="Fellowship School Teachers Directory"
            tableClassName="w-full text-left border-collapse"
            headerRowClassName="border-b border-[#E4E4E7] bg-[#FAF8F5] text-[10px] font-extrabold uppercase tracking-wider text-[#52525B]"
            rowClassName="hover:bg-[#FAF8F5]/60 transition-colors"
            emptyState={
              <div className="bg-white rounded-2xl border border-[#E4E4E7] p-10 text-center space-y-2">
                <UserCheck className="w-8 h-8 text-[#52525B] mx-auto opacity-50" />
                <h3 className="text-sm font-bold text-[#18181B]">No FS Teacher Assignments Found</h3>
                <p className="text-xs text-[#52525B]">
                  {assignments.length === 0
                    ? 'No Fellowship School teachers have been assigned yet.'
                    : 'No teacher assignments match your search query.'}
                </p>
              </div>
            }
            renderMobileCard={(assignment) => {
              const classLabel =
                assignment.className ||
                classes.find(c => c.id === assignment.classId)?.name ||
                assignment.classId;
              const teacherDisplayName =
                assignment.teacherName ||
                (assignment as any).name ||
                `Teacher #${assignment.userId.slice(0, 8)}`;
              const teacherEmail =
                assignment.teacherEmail ||
                (assignment as any).email ||
                assignment.userId;
              const initial = teacherDisplayName.trim().charAt(0).toUpperCase();
              const isBusy = removingId === assignment.id;
              const assignedDate =
                (assignment as any).assignedAt
                  ? new Date((assignment as any).assignedAt).toLocaleDateString()
                  : assignment.createdAt
                    ? new Date(assignment.createdAt).toLocaleDateString()
                    : 'Active';

              return (
                <div
                  key={assignment.id}
                  data-testid={`fs-teacher-card-${assignment.id}`}
                  className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#5B0617] text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-serif font-bold text-sm text-[#18181B] truncate">
                          {teacherDisplayName}
                        </h3>
                        <p className="text-xs text-[#52525B] truncate font-mono">
                          {teacherEmail}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2.5 border-t border-[#E4E4E7]">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#52525B] block">Assigned Class</span>
                      <p className="font-semibold text-[11px] text-[#18181B] truncate">
                        {classLabel}
                      </p>
                      {assignment.academicSession && (
                        <p className="text-[10px] text-[#52525B] font-mono">
                          {assignment.academicSession}
                        </p>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#52525B] block">User ID &amp; Assigned</span>
                      <p className="font-mono text-[11px] text-[#52525B] truncate">
                        {assignment.userId}
                      </p>
                      <p className="text-[10px] text-[#52525B]">
                        {assignedDate}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E4E4E7]">
                    <button
                      type="button"
                      onClick={() => handleRemoveAssignment(assignment)}
                      disabled={isBusy || isOfficeForbidden}
                      className="w-full py-2 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      title={isOfficeForbidden ? 'Vice President Office Required' : 'Remove teacher assignment'}
                      data-testid={`remove-teacher-btn-${assignment.id}`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UserX className="w-3.5 h-3.5" />
                      )}
                      <span>Remove Assignment</span>
                    </button>
                  </div>
                </div>
              );
            }}
          />
        )}
      </div>
    </div>
  );
};


