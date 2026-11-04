/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  GraduationCap, 
  Users, 
  UserPlus, 
  BookMarked, 
  ChevronRight, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  RefreshCw,
  FileText
} from 'lucide-react';
import { fsService } from '../../services/fs/fs.service';
import { FSStudentRosterItem, FSAdmissionAdminView } from '../../types';

export const AdminFSCoordinatorDashboard: React.FC = () => {
  const navigate = useNavigate();

  const [students, setStudents] = useState<FSStudentRosterItem[]>([]);
  const [admissions, setAdmissions] = useState<FSAdmissionAdminView[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rosterData, admissionsData] = await Promise.all([
        fsService.getStudentRoster(),
        fsService.getAdminAdmissions(),
      ]);
      setStudents(Array.isArray(rosterData) ? rosterData : []);
      setAdmissions(Array.isArray(admissionsData) ? admissionsData : []);
    } catch (err: any) {
      if (err?.status === 403 || err?.code === 'OFFICE_REQUIRED') {
        setError('Access denied (403 OFFICE_REQUIRED): Only the Vice President office has administrative access to Fellowship School endpoints.');
      } else {
        setError(err?.message || 'Unable to load Fellowship School records from the server.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Derived Summary Metrics from Live Backend Endpoints
  const totalEnrolled = students.length;
  const activeStudentsCount = students.filter(s => s.status.toLowerCase() === 'active').length;
  const completedStudentsCount = students.filter(s => {
    const st = s.status.toLowerCase();
    return st === 'graduated' || st === 'completed';
  }).length;
  const withdrawnStudentsCount = students.filter(s => s.status.toLowerCase() === 'withdrawn').length;
  const pendingAdmissionsCount = admissions.filter(a => a.status.toLowerCase() === 'pending').length;
  const approvedAdmissionsCount = admissions.filter(a => a.status.toLowerCase() === 'approved').length;

  const pendingApplicationsPreview = admissions
    .filter(a => a.status.toLowerCase() === 'pending')
    .slice(0, 5);

  const recentStudentsPreview = students.slice(0, 5);

  return (
    <div className="space-y-6 select-none" id="fs-coordinator-dashboard">
      
      {/* Top Executive Identity & Authority Banner */}
      <div className="bg-gradient-to-r from-[#5B0617] via-[#7A1F2B] to-[#4A0412] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 text-[11px] font-bold uppercase tracking-wider text-[#FEBE56]">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>VP & Fellowship School Oversight</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight">
              Fellowship School Command Center
            </h1>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              Coordinate student admission applications, active student roster management, and the global Fellowship School manual.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={loadDashboardData}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs transition-all flex items-center gap-2 disabled:opacity-50"
              id="fs-dash-refresh-btn"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={() => navigate('/admin/fs/admissions')}
              className="px-4 py-2.5 rounded-xl bg-[#FEBE56] hover:bg-[#eab04d] text-[#18181B] font-bold text-xs transition-all shadow-sm flex items-center gap-2"
              id="fs-dash-review-admissions-btn"
            >
              <UserPlus className="w-4 h-4" />
              <span>Review Applications ({pendingAdmissionsCount})</span>
            </button>
            <button
              onClick={() => navigate('/admin/fs/students')}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs transition-all flex items-center gap-2"
              id="fs-dash-manage-students-btn"
            >
              <Users className="w-4 h-4" />
              <span>Student Roster</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Backend Error Banner */}
      {error && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-rose-900"
          id="fs-dashboard-error-banner"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs sm:text-sm font-bold">Unable to Load Live Fellowship School Data</h2>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={loadDashboardData}
            className="px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold transition-colors shrink-0 self-start sm:self-auto"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Total Enrolled Students */}
        <div 
          onClick={() => navigate('/admin/fs/students')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E4E4E7] shadow-xs hover:border-[#5B0617]/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              {isLoading ? '...' : `${activeStudentsCount} Active`}
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#18181B]">
            {isLoading ? '—' : totalEnrolled}
          </p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-[#52525B] font-medium">Enrolled FS Students</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#52525B] group-hover:text-[#5B0617] transition-colors" />
          </div>
        </div>

        {/* Pending Admission Applications */}
        <div 
          onClick={() => navigate('/admin/fs/admissions')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E4E4E7] shadow-xs hover:border-[#5B0617]/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              {isLoading ? '...' : `${approvedAdmissionsCount} Approved`}
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#18181B]">
            {isLoading ? '—' : pendingAdmissionsCount}
          </p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-[#52525B] font-medium">Pending Admissions</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#52525B] group-hover:text-[#5B0617] transition-colors" />
          </div>
        </div>

        {/* Completed / Graduated */}
        <div 
          onClick={() => navigate('/admin/fs/students')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E4E4E7] shadow-xs hover:border-[#5B0617]/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-[#52525B] bg-[#FAF8F5] px-2 py-0.5 rounded-full border border-[#E4E4E7]">
              {isLoading ? '...' : `${withdrawnStudentsCount} Withdrawn`}
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#18181B]">
            {isLoading ? '—' : completedStudentsCount}
          </p>
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-[#52525B] font-medium">Graduated Students</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#52525B] group-hover:text-[#5B0617] transition-colors" />
          </div>
        </div>

        {/* Global FS Manual Management */}
        <div 
          onClick={() => navigate('/admin/fs/materials')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E4E4E7] shadow-xs hover:border-[#5B0617]/40 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <BookMarked className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
              Global PDF
            </span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-[#18181B] mt-1">
            FS Manual
          </p>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-[#52525B] font-medium">Upload & Stream PDF</p>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#52525B] group-hover:text-[#5B0617] transition-colors" />
          </div>
        </div>

      </div>

      {/* Main Content Split: Pending Applications & Student Roster Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Pending Admission Applications */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-serif font-bold text-[#18181B]">
                  Pending Admission Applications
                </h2>
                <p className="text-xs text-[#52525B]">
                  Live applications awaiting coordinator review (`GET /api/fs/admissions/admin`)
                </p>
              </div>
              <button
                onClick={() => navigate('/admin/fs/admissions')}
                className="text-xs font-bold text-[#5B0617] hover:underline flex items-center gap-1"
              >
                <span>Open Queue</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-[#52525B]">
                Loading live admission applications...
              </div>
            ) : pendingApplicationsPreview.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-center space-y-1">
                <Clock className="w-6 h-6 text-[#52525B] mx-auto mb-1 opacity-60" />
                <p className="text-xs font-bold text-[#18181B]">No Pending Applications</p>
                <p className="text-[11px] text-[#52525B]">
                  All submitted Fellowship School applications have been reviewed.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingApplicationsPreview.map((app) => (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-[#18181B] truncate">
                          {app.applicantName || `Applicant #${app.id.slice(0, 8)}`}
                        </p>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          {app.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#52525B] truncate">
                        {app.applicantEmail || app.userId} {app.applicantLevel ? `• ${app.applicantLevel}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate('/admin/fs/admissions')}
                      className="px-3 py-1.5 rounded-lg bg-[#5B0617] text-white text-[11px] font-bold hover:bg-[#7A1F2B] transition-colors shrink-0 self-start sm:self-auto"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Student Roster Preview & Manual Management */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Student Roster Summary */}
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-serif font-bold text-[#18181B]">
                  Recent Enrolled Students
                </h2>
                <p className="text-xs text-[#52525B]">
                  Live roster (`GET /api/fs/students`)
                </p>
              </div>
              <button
                onClick={() => navigate('/admin/fs/students')}
                className="text-xs font-bold text-[#5B0617] hover:underline flex items-center gap-1"
              >
                <span>Full Roster</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-xs text-[#52525B]">
                Loading live student roster...
              </div>
            ) : recentStudentsPreview.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] text-center space-y-1">
                <Users className="w-6 h-6 text-[#52525B] mx-auto mb-1 opacity-60" />
                <p className="text-xs font-bold text-[#18181B]">No Students Enrolled Yet</p>
                <p className="text-[11px] text-[#52525B]">
                  Students are enrolled automatically when their admission application is approved.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentStudentsPreview.map((student) => (
                  <div
                    key={student.id}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E4E4E7] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#18181B] truncate">
                        {student.studentName || `Student #${student.id.slice(0, 8)}`}
                      </p>
                      <p className="text-[11px] text-[#52525B] truncate">
                        {student.studentEmail || student.userId}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      student.status.toLowerCase() === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : student.status.toLowerCase() === 'withdrawn'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {student.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Global Manual Card */}
          <div className="bg-white rounded-2xl border border-[#E4E4E7] p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#5B0617]/10 text-[#5B0617] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-serif font-bold text-[#18181B]">
                  Global FS Study Manual
                </h2>
                <p className="text-[11px] text-[#52525B]">
                  Single global PDF manual (`POST /api/fs/manual` & `GET /api/fs/manual`)
                </p>
              </div>
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Upload or replace the authoritative Fellowship School PDF manual, or stream the currently active manual directly from the backend.
            </p>
            <button
              onClick={() => navigate('/admin/fs/materials')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FAF8F5] hover:bg-[#5B0617] hover:text-white text-[#18181B] border border-[#E4E4E7] text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <BookMarked className="w-4 h-4" />
              <span>Manage Global FS Manual</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
