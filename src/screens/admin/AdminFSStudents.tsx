/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Users, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  RefreshCw, 
  Loader2, 
  Ban,
  Info,
  Download
} from 'lucide-react';
import { fsService } from '../../services/fs/fs.service';
import { FSStudentRosterItem } from '../../types';
import { DataTable, TableColumn } from '../../components/common/table';

export const AdminFSStudents: React.FC = () => {
  const [rosterItems, setRosterItems] = useState<FSStudentRosterItem[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(true);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [classIdFilter, setClassIdFilter] = useState('');

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Action / Mutation State
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [studentPendingWithdraw, setStudentPendingWithdraw] = useState<FSStudentRosterItem | null>(null);

  // Student Details Modal State
  const [selectedStudentDetails, setSelectedStudentDetails] = useState<FSStudentRosterItem | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleViewDetails = async (student: FSStudentRosterItem) => {
    setSelectedStudentDetails(student);
    setIsLoadingDetails(true);
    setDetailsError(null);
    try {
      const detailed = await fsService.getStudentById(student.id);
      setSelectedStudentDetails(detailed);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        setDetailsError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may view student details.');
      } else if (err?.status === 404 || err?.code === 'STUDENT_NOT_FOUND') {
        setDetailsError('Student record was not found on the server (STUDENT_NOT_FOUND).');
      } else {
        setDetailsError(err?.message || 'Failed to load student details.');
      }
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const fetchRoster = useCallback(async (classId?: string) => {
    setIsLoadingRoster(true);
    setRosterError(null);
    try {
      const data = await fsService.getStudentRoster(classId?.trim() || undefined);
      setRosterItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        setRosterError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office has administrative access to the Fellowship School student roster.');
      } else {
        setRosterError(err?.message || 'Unable to load student roster from server.');
      }
    } finally {
      setIsLoadingRoster(false);
    }
  }, []);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  // Withdraw Active Student (Confirmed via Modal)
  const handleConfirmWithdraw = async () => {
    if (!studentPendingWithdraw) return;
    const student = studentPendingWithdraw;
    setActionLoadingId(student.id);
    try {
      const res = await fsService.withdrawStudent(student.id);
      setRosterItems(prev => prev.map(item =>
        item.id === student.id ? { ...item, status: res.status || 'Withdrawn' } : item
      ));
      setStudentPendingWithdraw(null);
      showToast(`Student ${student.studentName || student.id} withdrawn from Fellowship School.`);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        showToast('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may withdraw Fellowship School students.', 'error');
      } else if (err?.status === 404 || err?.code === 'STUDENT_NOT_FOUND') {
        showToast('Student record was not found on the server (STUDENT_NOT_FOUND).', 'error');
      } else if (err?.status === 409 || err?.code === 'STUDENT_NOT_ACTIVE') {
        showToast('Conflict (409 STUDENT_NOT_ACTIVE): Only currently Active students can be withdrawn.', 'error');
      } else {
        showToast(err?.message || 'Failed to withdraw student.', 'error');
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  // Export Student Roster CSV
  const handleExportCSV = async () => {
    try {
      showToast('Exporting student roster CSV...');
      const blob = await fsService.exportStudents(classIdFilter);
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
      a.download = classIdFilter ? `fs-students-${classIdFilter.trim()}.csv` : 'fs-students-roster.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast('Student roster CSV downloaded successfully.');
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        showToast('Access denied (403 OFFICE_REQUIRED): Only the Vice President office may export students.', 'error');
      } else {
        showToast(err?.message || 'Failed to export student roster.', 'error');
      }
    }
  };

  // Filtered Roster Items
  const filteredRoster = rosterItems.filter(item => {
    if (statusFilter !== 'ALL' && item.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (item.studentName || '').toLowerCase().includes(q);
      const matchEmail = (item.studentEmail || '').toLowerCase().includes(q);
      const matchId = item.id.toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchId) return false;
    }
    return true;
  });

  const activeCount = rosterItems.filter(r => r.status.toLowerCase() === 'active').length;
  const graduatedCount = rosterItems.filter(r => {
    const s = r.status.toLowerCase();
    return s === 'graduated' || s === 'completed';
  }).length;
  const withdrawnCount = rosterItems.filter(r => r.status.toLowerCase() === 'withdrawn').length;

  const studentColumns: TableColumn<FSStudentRosterItem>[] = [
    {
      id: 'student',
      header: 'Student',
      headerClassName: 'py-3 px-4',
      className: 'py-3.5 px-4',
      cell: (item) => (
        <button
          type="button"
          onClick={() => handleViewDetails(item)}
          className="text-left group cursor-pointer"
          title="Click to view student details"
        >
          <p className="font-bold text-[#18181B] group-hover:text-[#5B0617] group-hover:underline transition-colors">
            {item.studentName || `Student #${item.id.slice(0, 8)}`}
          </p>
          <p className="text-[11px] text-[#52525B]">{item.studentEmail || item.userId || item.id}</p>
        </button>
      ),
    },
    {
      id: 'classId',
      header: 'Class ID',
      headerClassName: 'py-3 px-4',
      className: 'py-3.5 px-4 font-mono text-[11px] text-[#52525B] tabular-nums',
      cell: (item) => item.classId || 'Unassigned',
    },
    {
      id: 'status',
      header: 'Status',
      headerClassName: 'py-3 px-4',
      className: 'py-3.5 px-4',
      cell: (item) => {
        const isActive = item.status.toLowerCase() === 'active';
        return (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
              isActive
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : item.status.toLowerCase() === 'graduated' || item.status.toLowerCase() === 'completed'
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : item.status.toLowerCase() === 'not completed'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : item.status.toLowerCase() === 'withdrawn'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : 'bg-zinc-100 text-zinc-700 border-zinc-200'
            }`}
          >
            {item.status}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: 'Lifecycle Actions',
      align: 'right',
      headerClassName: 'py-3 px-4 text-right',
      className: 'py-3.5 px-4 text-right',
      cell: (item) => {
        const isActive = item.status.toLowerCase() === 'active';
        const isBusy = actionLoadingId === item.id;
        return (
          <div className="inline-flex items-center justify-end gap-2">
            <button
              onClick={() => handleViewDetails(item)}
              className="px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-[#18181B] font-bold text-[11px] transition-colors flex items-center gap-1 cursor-pointer"
              title="View student details (GET /api/fs/students/:id)"
              data-testid={`roster-details-btn-${item.id}`}
            >
              <Info className="w-3 h-3 text-[#5B0617]" />
              <span>Details</span>
            </button>
            <button
              onClick={() => setStudentPendingWithdraw(item)}
              disabled={!isActive || isBusy}
              className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-[11px] transition-colors flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title={isActive ? 'Withdraw student from Fellowship School' : 'Only Active students can be withdrawn'}
              data-testid={`roster-withdraw-btn-${item.id}`}
            >
              {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Ban className="w-3 h-3" />}
              <span>Withdraw</span>
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 select-none relative" id="fs-students-screen">
      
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

      {/* Top Header Banner */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest bg-[#5B0617] text-white rounded">
              FELLOWSHIP SCHOOL
            </span>
            <span className="text-xs text-[#52525B] font-medium">• Student Roster & Lifecycle</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#18181B] tracking-tight">
            FS Student Roster
          </h1>
          <p className="text-xs sm:text-sm text-[#52525B] mt-1">
            View enrolled Fellowship School students and manage active student withdrawals. Students are enrolled through the admission approval workflow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => fetchRoster(classIdFilter)}
            disabled={isLoadingRoster}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-xs font-bold text-[#18181B] transition-all"
            id="fs-refresh-roster-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRoster ? 'animate-spin' : ''}`} />
            <span>Refresh Roster</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={isLoadingRoster || rosterItems.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E4E4E7] bg-white hover:bg-[#FAF8F5] text-xs font-bold text-[#18181B] transition-all disabled:opacity-50"
            id="fs-export-roster-btn"
            title="Export students CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#5B0617]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Info Notice on Enrollment & Graduation Lifecycle */}
      <div className="bg-[#FAF8F5] border border-[#E4E4E7] rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-[#5B0617] shrink-0 mt-0.5" />
        <p className="text-xs text-[#52525B] leading-relaxed">
          <strong className="text-[#18181B]">Enrollment &amp; Class Finalization Lifecycle:</strong> Students are enrolled in Fellowship School when their admission application is approved in <strong className="text-[#18181B]">FS Admissions</strong>. Class finalization (<code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#E4E4E7]">POST /api/fs/classes/:id/finalize</code>) is the agreed workflow for selecting graduates, assigning their subgroups, and marking remaining Active students as <strong className="text-[#18181B]">Not Completed</strong>.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#52525B]">Total Roster</p>
          <p className="text-2xl font-bold text-[#18181B] mt-1 tabular-nums">{isLoadingRoster ? '-' : rosterItems.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Active</p>
          <p className="text-2xl font-bold text-[#18181B] mt-1 tabular-nums">{isLoadingRoster ? '-' : activeCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Graduated</p>
          <p className="text-2xl font-bold text-[#18181B] mt-1 tabular-nums">{isLoadingRoster ? '-' : graduatedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#E4E4E7] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Withdrawn</p>
          <p className="text-2xl font-bold text-[#18181B] mt-1 tabular-nums">{isLoadingRoster ? '-' : withdrawnCount}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-[#E4E4E7] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#52525B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student by name, email, or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white transition-all"
              id="fs-student-search-input"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by student status"
              className="w-full px-3 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Graduated">Graduated</option>
              <option value="Not Completed">Not Completed</option>
              <option value="Withdrawn">Withdrawn</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="text"
              placeholder="Filter by Class ID..."
              value={classIdFilter}
              onChange={(e) => setClassIdFilter(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] text-xs text-[#18181B] focus:outline-hidden focus:border-[#5B0617] focus:bg-white"
              id="fs-roster-class-filter"
            />
            <button
              onClick={() => fetchRoster(classIdFilter)}
              className="px-3 py-2.5 rounded-xl bg-[#18181B] text-white text-xs font-bold hover:bg-[#27272A] transition-colors shrink-0"
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      {/* Live Roster Table */}
      <div id="fs-live-roster-section">
        {rosterError ? (
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-8 text-center space-y-3" role="alert">
            <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
            <p className="text-sm font-bold text-[#18181B]">Unable to Load Student Roster</p>
            <p className="text-xs text-[#52525B] max-w-md mx-auto">{rosterError}</p>
            <button
              onClick={() => fetchRoster(classIdFilter)}
              className="px-4 py-2 rounded-xl bg-[#5B0617] text-white text-xs font-bold hover:bg-[#7A1F2B] transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <DataTable<FSStudentRosterItem>
            data={filteredRoster}
            columns={studentColumns}
            keyExtractor={(item) => item.id}
            isLoading={isLoadingRoster}
            loadingMessage="Loading student roster from server..."
            ariaLabel="Fellowship School Student Roster"
            tableClassName="w-full text-left border-collapse"
            headerRowClassName="border-b border-[#E4E4E7] bg-[#FAF8F5] text-[10px] font-extrabold uppercase tracking-wider text-[#52525B]"
            rowClassName="hover:bg-[#FAF8F5]/60 transition-colors"
            emptyState={
              <div className="bg-white rounded-2xl border border-[#E4E4E7] p-10 text-center space-y-2">
                <Users className="w-8 h-8 text-[#52525B] mx-auto opacity-50" />
                <h3 className="text-sm font-bold text-[#18181B]">No Matching Students Found</h3>
                <p className="text-xs text-[#52525B]">
                  {rosterItems.length === 0
                    ? 'No Fellowship School students are currently enrolled.'
                    : 'No students match your current search or status filter.'}
                </p>
              </div>
            }
            renderMobileCard={(item) => {
              const isActive = item.status.toLowerCase() === 'active';
              const isBusy = actionLoadingId === item.id;
              const initial = (item.studentName || 'S').trim().charAt(0).toUpperCase();

              return (
                <div
                  key={item.id}
                  data-testid={`fs-student-card-${item.id}`}
                  className="bg-white rounded-2xl border border-[#E4E4E7] p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#5B0617] text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-serif font-bold text-sm text-[#18181B] truncate">
                          {item.studentName || `Student #${item.id.slice(0, 8)}`}
                        </h3>
                        <p className="text-xs text-[#52525B] truncate font-mono">
                          {item.studentEmail || item.userId || item.id}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : item.status.toLowerCase() === 'graduated' || item.status.toLowerCase() === 'completed'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : item.status.toLowerCase() === 'not completed'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : item.status.toLowerCase() === 'withdrawn'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2.5 border-t border-[#E4E4E7]">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#52525B] block">Class ID &amp; Session</span>
                      <p className="font-mono text-[11px] font-semibold text-[#18181B] truncate">
                        {item.classId || 'Unassigned'} • {(item as any).academicSession || 'Current'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#52525B] block">Level &amp; Department</span>
                      <p className="font-semibold text-[11px] text-[#18181B] truncate">
                        {(item as any).academicLevel || 'N/A'} • {(item as any).department || 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#E4E4E7]">
                    <button
                      type="button"
                      onClick={() => handleViewDetails(item)}
                      className="flex-1 py-2 px-3 rounded-xl border border-[#E4E4E7] bg-[#FAF8F5] hover:bg-white text-[#18181B] font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      title="View student details (GET /api/fs/students/:id)"
                      data-testid={`roster-details-btn-${item.id}`}
                    >
                      <Info className="w-3.5 h-3.5 text-[#5B0617]" />
                      <span>Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudentPendingWithdraw(item)}
                      disabled={!isActive || isBusy}
                      className="flex-1 py-2 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      title={isActive ? 'Withdraw student from Fellowship School' : 'Only Active students can be withdrawn'}
                      data-testid={`roster-withdraw-btn-${item.id}`}
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" />}
                      <span>Withdraw</span>
                    </button>
                  </div>
                </div>
              );
            }}
          />
        )}
      </div>

      {/* Confirmation Modal for Student Withdrawal */}
      {studentPendingWithdraw && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="withdraw-confirm-title"
          id="fs-withdraw-confirm-modal"
        >
          <div className="bg-white rounded-2xl border border-[#E4E4E7] max-w-md w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="withdraw-confirm-title" className="text-base font-serif font-bold text-[#18181B]">
                    Confirm Student Withdrawal
                  </h2>
                  <p className="text-xs text-[#52525B]">
                    Destructive Fellowship School Roster Action
                  </p>
                </div>
              </div>
              <button
                onClick={() => setStudentPendingWithdraw(null)}
                disabled={Boolean(actionLoadingId)}
                aria-label="Close withdrawal confirmation dialog"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1.5 text-xs">
              <p className="text-[#18181B]">
                Are you sure you want to withdraw{' '}
                <strong className="font-bold">
                  {studentPendingWithdraw.studentName || studentPendingWithdraw.id}
                </strong>{' '}
                from Fellowship School?
              </p>
              <p className="text-rose-800 text-[11px]">
                This action updates the student&apos;s status to <strong>Withdrawn</strong> via <code>PATCH /api/fs/students/:id/withdraw</code> and revokes active student manual access.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStudentPendingWithdraw(null)}
                disabled={Boolean(actionLoadingId)}
                className="px-4 py-2 rounded-xl border border-[#E4E4E7] text-xs font-bold text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]"
                id="cancel-withdraw-student-btn"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmWithdraw}
                disabled={Boolean(actionLoadingId)}
                className="px-5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
                id="confirm-withdraw-student-btn"
              >
                {actionLoadingId === studentPendingWithdraw.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Withdrawing...</span>
                  </>
                ) : (
                  <>
                    <Ban className="w-3.5 h-3.5" />
                    <span>Confirm Withdraw</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Details Modal (GET /api/fs/students/:id) */}
      {selectedStudentDetails && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-details-title"
          id="fs-student-details-modal"
        >
          <div className="bg-white rounded-2xl border border-[#E4E4E7] max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#5B0617]/10 border border-[#5B0617]/20 text-[#5B0617] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="student-details-title" className="text-base font-serif font-bold text-[#18181B]">
                    Fellowship School Student Details
                  </h2>
                  <p className="text-xs text-[#52525B]">
                    Authoritative Student Record (GET /api/fs/students/:id)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudentDetails(null)}
                aria-label="Close student details dialog"
                className="p-1.5 rounded-lg text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF8F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isLoadingDetails ? (
              <div className="p-8 text-center space-y-2">
                <Loader2 className="w-6 h-6 text-[#5B0617] animate-spin mx-auto" />
                <p className="text-xs font-bold text-[#52525B]">Loading student details from server...</p>
              </div>
            ) : detailsError ? (
              <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{detailsError}</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] space-y-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#52525B] block">Full Name</span>
                    <span className="text-sm font-bold text-[#18181B]">{selectedStudentDetails.studentName || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#52525B] block">Email Address</span>
                    <span className="text-xs text-[#18181B] font-mono">{selectedStudentDetails.studentEmail || '-'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#E4E4E7]">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#52525B] block">Student Record ID</span>
                      <span className="text-xs font-mono text-[#52525B] break-all">{selectedStudentDetails.id}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#52525B] block">User ID</span>
                      <span className="text-xs font-mono text-[#52525B] break-all">{selectedStudentDetails.userId || '-'}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#E4E4E7]">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#52525B] block">Class ID</span>
                      <span className="text-xs font-mono text-[#18181B]">{selectedStudentDetails.classId || 'Unassigned'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#52525B] block">Current Status</span>
                      <span className={`inline-flex items-center gap-1 mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        selectedStudentDetails.status.toLowerCase() === 'active'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : selectedStudentDetails.status.toLowerCase() === 'graduated' || selectedStudentDetails.status.toLowerCase() === 'completed'
                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                            : selectedStudentDetails.status.toLowerCase() === 'not completed'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}>
                        {selectedStudentDetails.status}
                      </span>
                    </div>
                  </div>
                  {selectedStudentDetails.createdAt && (
                    <div className="pt-1 border-t border-[#E4E4E7]">
                      <span className="text-[10px] font-bold uppercase text-[#52525B] block">Enrolled At</span>
                      <span className="text-xs text-[#52525B]">{new Date(selectedStudentDetails.createdAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  {selectedStudentDetails.status.toLowerCase() === 'active' ? (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedStudentDetails;
                        setSelectedStudentDetails(null);
                        setStudentPendingWithdraw(target);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition-colors flex items-center gap-1.5"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>Withdraw Student</span>
                    </button>
                  ) : <div />}

                  <button
                    type="button"
                    onClick={() => setSelectedStudentDetails(null)}
                    className="px-4 py-2 rounded-xl bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-bold transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
