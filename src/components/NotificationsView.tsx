import { useMemo, useState } from 'react';
import { ArrowUpRight, Bell, CheckCheck, Trash2 } from 'lucide-react';
import { CampusNotification, NavSection, NotificationCategory } from '../types/campus';

interface NotificationsViewProps {
  notifications: CampusNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onNavigate: (section: NavSection) => void;
}

const CATEGORIES: Array<'All' | NotificationCategory> = [
  'All',
  'Academic',
  'Hostel',
  'Events',
  'Placement',
];

export function NotificationsView({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onNavigate,
}: NotificationsViewProps) {
  const [filterCat, setFilterCat] = useState<'All' | NotificationCategory>('All');

  const filtered = useMemo(() => {
    if (filterCat === 'All') return notifications;
    return notifications.filter((n) => n.category === filterCat);
  }, [notifications, filterCat]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Notifications Center
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {unreadCount} unread updates across Academic, Hostel, Events, and Placement modules
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors"
          >
            <CheckCheck className="h-4 w-4 text-blue-700" />
            <span>Mark All Read</span>
          </button>
          <button
            type="button"
            onClick={onClearAll}
            disabled={notifications.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All</span>
          </button>
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              filterCat === cat
                ? 'bg-[#0F274A] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Bell className="mx-auto h-8 w-8 text-slate-300 mb-3" />
          <p className="text-sm font-semibold text-slate-900">All caught up</p>
          <p className="text-xs text-slate-500 mt-1">
            No notifications in this category right now.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
          {filtered.map((notif) => (
            <div
              key={notif.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                !notif.read ? 'bg-blue-50/40' : 'bg-white'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-blue-700">{notif.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{notif.timestamp}</span>
                  {!notif.read && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-900">Unread</span>
                    </>
                  )}
                </div>
                <p className="font-display text-sm sm:text-base font-bold text-slate-900">
                  {notif.title}
                </p>
                <p className="text-xs sm:text-sm text-slate-600">{notif.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!notif.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(notif.id)}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onMarkRead(notif.id);
                    onNavigate(notif.targetSection);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0F274A] hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
                >
                  <span>Open</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
