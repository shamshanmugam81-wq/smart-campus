import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { CampusState, CampusUser, NavSection } from '../types/campus';

interface DashboardViewProps {
  user: CampusUser;
  state: CampusState;
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({ user, state, onNavigate }: DashboardViewProps) {
  const totalAttended = state.subjects.reduce((acc, s) => acc + s.attendedClasses, 0);
  const totalClasses = state.subjects.reduce((acc, s) => acc + s.totalClasses, 0);
  const overallAttendance = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 1000) / 10 : 0;

  const latestOutpass = state.outpasses[0];

  const mondaySlots = state.timetable.filter((t) => t.day === 'Monday');
  const recentNotifications = state.notifications.slice(0, 4);
  const upcomingEvents = state.events.slice(0, 2);
  const topPlacements = state.placements.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Welcome Banner (Single Focal Anchor) */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0A192F] via-[#0F274A] to-[#1D4ED8] text-white p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-2xl object-cover border-2 border-white/25 bg-slate-800 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-200">
                DEMO DATA · {user.role} Workspace
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5 text-balance">
                Welcome back, {user.name}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-blue-100/90 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-mono">{user.studentId}</span>
                <span aria-hidden="true">·</span>
                <span>{user.department}</span>
                <span aria-hidden="true">·</span>
                <span>{user.year}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('academics')}
              className="rounded-xl bg-white text-[#0A192F] hover:bg-blue-50 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              View Syllabus & Notes
            </button>
            <button
              type="button"
              onClick={() => onNavigate('hostel')}
              className="rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Apply Outpass
            </button>
          </div>
        </div>
      </section>

      {/* 3-Column KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('academics')}
          className="text-left rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors group"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Overall Attendance</span>
            <BookOpen className="h-4.5 w-4.5 text-blue-700" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {overallAttendance}%
          </p>
          <p className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>{totalAttended} / {totalClasses} sessions</span>
            <span className="font-medium text-blue-700 group-hover:underline inline-flex items-center gap-0.5">
              Details <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('academics')}
          className="text-left rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors group"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Upcoming Examinations</span>
            <Clock className="h-4.5 w-4.5 text-amber-600" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {state.exams.filter((e) => e.category !== 'Academic Notice').length} Scheduled
          </p>
          <p className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span className="truncate">Next: Dec 08 · CS102 IA-II</span>
            <span className="font-medium text-blue-700 group-hover:underline inline-flex items-center gap-0.5 shrink-0">
              Schedule <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('hostel')}
          className="text-left rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors group"
        >
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Hostel Outpass Status</span>
            <Building2 className="h-4.5 w-4.5 text-blue-700" />
          </div>
          <p className="mt-3 font-display text-2xl font-bold text-slate-900">
            {latestOutpass ? latestOutpass.status : 'No Active Pass'}
          </p>
          <p className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span className="font-mono truncate">{latestOutpass?.id || 'Apply anytime'}</span>
            <span className="font-medium text-blue-700 group-hover:underline inline-flex items-center gap-0.5 shrink-0">
              Hostel <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </p>
        </button>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Today's Timetable + Subject Attendance Chart */}
        <div className="lg:col-span-7 space-y-6">
          {/* Today's Timetable */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Today’s Timetable
                </h2>
                <p className="text-xs text-slate-500">
                  Monday Schedule · First Year CSE · Section A
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('academics')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Full Weekly View
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-5 font-semibold">Time</th>
                    <th className="py-2.5 px-4 font-semibold">Subject</th>
                    <th className="py-2.5 px-4 font-semibold">Room</th>
                    <th className="py-2.5 px-5 font-semibold text-right">Format</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mondaySlots.map((slot) => (
                    <tr key={slot.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {slot.startTime} – {slot.endTime}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 text-xs sm:text-sm">
                          {slot.subjectName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {slot.subjectCode} · {slot.faculty}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {slot.room}
                      </td>
                      <td className="py-3 px-5 text-right text-xs font-medium text-slate-700 whitespace-nowrap">
                        {slot.type}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Attendance Overview Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Subject Attendance Breakdown
                </h2>
                <p className="text-xs text-slate-500">
                  75% minimum required for semester hall ticket eligibility
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('academics')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Open Analytics
              </button>
            </div>

            <div className="space-y-3.5">
              {state.subjects.map((sub) => {
                const pct = Math.round((sub.attendedClasses / sub.totalClasses) * 100);
                const isWarning = pct < 75;
                return (
                  <div key={sub.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800 truncate pr-3">
                        <span className="font-mono text-slate-500 mr-1.5">{sub.code}</span>
                        {sub.name}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums shrink-0 inline-flex items-center gap-1 ${
                          isWarning ? 'text-amber-700' : 'text-slate-900'
                        }`}
                      >
                        {isWarning && <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
                        {pct}% ({sub.attendedClasses}/{sub.totalClasses})
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isWarning ? 'bg-amber-500' : 'bg-blue-700'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Events, Placements & Recent Notifications */}
        <div className="lg:col-span-5 space-y-6">
          {/* Recent Notifications */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4.5 w-4.5 text-blue-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Recent Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                View All
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {recentNotifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => onNavigate(notif.targetSection)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 transition-colors block"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                    <span className="font-semibold text-blue-700">
                      {notif.category} {!notif.read ? '· Unread' : ''}
                    </span>
                    <span>{notif.timestamp}</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900">{notif.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{notif.message}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Upcoming Campus Events */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4.5 w-4.5 text-blue-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Upcoming Campus Events
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('events')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Explore Portal
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingEvents.map((ev) => (
                <div key={ev.id} className="p-4 flex items-center gap-4">
                  {ev.imageUrl ? (
                    <img
                      src={ev.imageUrl}
                      alt={ev.title}
                      referrerPolicy="no-referrer"
                      className="h-16 w-20 rounded-xl object-cover shrink-0 bg-slate-100"
                    />
                  ) : (
                    <div className="h-16 w-20 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                      <CalendarDays className="h-6 w-6 text-slate-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-slate-500">
                      {ev.category} · {ev.displayDate}
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {ev.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <span>{ev.venue}</span>
                      {ev.registered && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Registered
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Placement Announcements */}
          <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4.5 w-4.5 text-blue-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Placement Announcements
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('placements')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                All Drives
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {topPlacements.map((drive) => (
                <div key={drive.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F274A] font-display text-xs font-bold text-white">
                      {drive.monogram}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        {drive.company}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {drive.role} · <span className="font-mono">{drive.packageCtc}</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
                    {drive.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
