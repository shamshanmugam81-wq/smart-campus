import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  MapPin,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { CampusState, CampusUser, PlacementOpportunity } from '../types/campus';

interface PlacementsViewProps {
  user: CampusUser;
  state: CampusState;
  initialQuery?: string;
  onApplyPlacement: (placementId: string) => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, description?: string) => void;
}

export function PlacementsView({
  user,
  state,
  initialQuery = '',
  onApplyPlacement,
  onNotify,
}: PlacementsViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPLIED' | 'OPEN'>('ALL');
  const [applyModalDrive, setApplyModalDrive] = useState<PlacementOpportunity | null>(null);
  const [resumeUrl, setResumeUrl] = useState('https://portfolio.smartcampus.edu/aarav-resume.pdf');

  const studentCgpa = user.cgpa > 0 ? user.cgpa : 8.92;

  useEffect(() => {
    if (initialQuery) setSearchQuery(initialQuery);
  }, [initialQuery]);

  const filteredDrives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.placements.filter((drive) => {
      const isEligible = studentCgpa >= drive.minCgpa;
      if (eligibleOnly && !isEligible) return false;
      if (statusFilter === 'APPLIED' && drive.status === 'Not Applied') return false;
      if (statusFilter === 'OPEN' && drive.status !== 'Not Applied') return false;
      if (!q) return true;
      return (
        drive.company.toLowerCase().includes(q) ||
        drive.role.toLowerCase().includes(q) ||
        drive.requiredSkills.some((sk) => sk.toLowerCase().includes(q))
      );
    });
  }, [state.placements, searchQuery, eligibleOnly, statusFilter, studentCgpa]);

  const handleConfirmApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyModalDrive) return;
    if (!resumeUrl.trim()) {
      onNotify('error', 'Resume Link Required', 'Provide a resume link or portfolio URL.');
      return;
    }
    onApplyPlacement(applyModalDrive.id);
    setApplyModalDrive(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Placement Management & Career Cell
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Company Visits · Eligibility Check (Your CGPA:{' '}
            <span className="font-mono font-semibold text-slate-900">{studentCgpa.toFixed(2)}</span>) · Training Schedule (DEMO DATA)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, role, skill..."
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setEligibleOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              eligibleOnly
                ? 'border-blue-700 bg-blue-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Eligible Only</span>
          </button>
        </div>
      </div>

      {/* Status Filter Segmented Bar */}
      <div className="flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 w-fit">
        {(
          [
            { id: 'ALL', label: 'All Drives' },
            { id: 'OPEN', label: 'Open to Apply' },
            { id: 'APPLIED', label: 'My Applications' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Company Drive Cards */}
      {filteredDrives.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-900">
            No placement drives match your search or eligibility filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setEligibleOnly(false);
              setStatusFilter('ALL');
            }}
            className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredDrives.map((drive) => {
            const isEligible = studentCgpa >= drive.minCgpa;
            const isApplied = drive.status !== 'Not Applied';

            return (
              <article
                key={drive.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0A192F] font-display text-sm font-bold text-white">
                        {drive.monogram}
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-bold text-slate-900 truncate">
                          {drive.company}
                        </h2>
                        <p className="text-xs font-medium text-blue-700 truncate">{drive.role}</p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-900 whitespace-nowrap shrink-0">
                      {drive.packageCtc}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <div>
                      <span className="text-slate-500">Min CGPA:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {drive.minCgpa.toFixed(1)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Location:</span>{' '}
                      <span className="font-medium text-slate-900">{drive.location}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-500">Branches:</span>{' '}
                      <span className="text-slate-800">{drive.eligibilityBranch}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-slate-800">Required Skills:</span>{' '}
                    {drive.requiredSkills.join(' · ')}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Interview: {drive.interviewDate} · {drive.interviewTime}
                    </span>
                    <span className="font-mono">Apply by {drive.deadline}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div>
                    {isEligible ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Eligible (CGPA {studentCgpa.toFixed(2)})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <ShieldAlert className="h-4 w-4" />
                        Requires {drive.minCgpa.toFixed(1)} CGPA
                      </span>
                    )}
                  </div>

                  {isApplied ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {drive.status}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!isEligible}
                      onClick={() => setApplyModalDrive(drive)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                        isEligible
                          ? 'bg-blue-700 hover:bg-blue-800 text-white'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Apply Now
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Placement Training Schedule */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Placement Training & Readiness Schedule
            </h2>
            <p className="text-xs text-slate-500">
              Mandatory pre-placement bootcamps organized by Career Development Cell
            </p>
          </div>
          <Briefcase className="h-4.5 w-4.5 text-blue-700" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-3 px-5 font-semibold">Session Topic</th>
                <th className="py-3 px-4 font-semibold">Track</th>
                <th className="py-3 px-4 font-semibold">Date & Time</th>
                <th className="py-3 px-4 font-semibold">Venue</th>
                <th className="py-3 px-5 font-semibold text-right">Trainer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.trainingSchedule.map((trn) => (
                <tr key={trn.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-medium text-slate-900">{trn.title}</td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-blue-700">{trn.track}</td>
                  <td className="py-3.5 px-4 text-xs text-slate-700 font-mono tabular-nums">
                    {trn.date} · {trn.time}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" /> {trn.venue}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-xs text-slate-600 text-right">{trn.trainer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Apply Confirmation Modal */}
      {applyModalDrive && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-semibold text-blue-700">{applyModalDrive.company}</p>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Submit Placement Application
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApplyModalDrive(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmApply} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-slate-900">{applyModalDrive.role}</p>
                <p className="text-slate-600">
                  Applicant: {user.name} (<span className="font-mono">{user.studentId}</span>) · CGPA{' '}
                  <span className="font-mono font-semibold">{studentCgpa.toFixed(2)}</span>
                </p>
              </div>

              <div>
                <label htmlFor="plc-resume" className="block text-xs font-semibold text-slate-700 mb-1">
                  Resume / Portfolio URL (Firebase Storage Ready)
                </label>
                <input
                  id="plc-resume"
                  type="url"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyModalDrive(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-2 text-xs font-semibold text-white"
                >
                  Confirm & Apply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
