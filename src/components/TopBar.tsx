import { useMemo, useRef, useState, useEffect } from 'react';
import { Bell, Menu, Search, X } from 'lucide-react';
import { CampusState, CampusUser, NavSection } from '../types/campus';

interface TopBarProps {
  activeSection: NavSection;
  user: CampusUser;
  state: CampusState;
  unreadCount: number;
  onOpenMobileMenu: () => void;
  onNavigate: (section: NavSection, searchHint?: string) => void;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard Overview',
  academics: 'Academic Management',
  hostel: 'Hostel Management',
  events: 'Campus Events',
  placements: 'Placement Management',
  notifications: 'Notifications Center',
  profile: 'My Profile',
  settings: 'Settings & Firebase',
};

interface SearchSuggestion {
  id: string;
  title: string;
  category: string;
  section: NavSection;
  queryValue: string;
}

export function TopBar({
  activeSection,
  user,
  state,
  unreadCount,
  onOpenMobileMenu,
  onNavigate,
}: TopBarProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const suggestions = useMemo<SearchSuggestion[]>(() => {
    const q = query.trim().toLowerCase();
    const all: SearchSuggestion[] = [
      ...state.subjects.map((s) => ({
        id: s.id,
        title: `${s.code} · ${s.name}`,
        category: 'Subject & Syllabus',
        section: 'academics' as NavSection,
        queryValue: s.code,
      })),
      ...state.faculty.map((f) => ({
        id: f.id,
        title: f.name,
        category: `Faculty · ${f.department}`,
        section: 'academics' as NavSection,
        queryValue: f.name,
      })),
      ...state.events.map((ev) => ({
        id: ev.id,
        title: ev.title,
        category: ev.category,
        section: 'events' as NavSection,
        queryValue: ev.title,
      })),
      ...state.placements.map((p) => ({
        id: p.id,
        title: `${p.company} — ${p.role}`,
        category: `Placement · ${p.packageCtc}`,
        section: 'placements' as NavSection,
        queryValue: p.company,
      })),
      ...state.outpasses.map((op) => ({
        id: op.id,
        title: `${op.id} · ${op.destination}`,
        category: `Hostel Outpass (${op.status})`,
        section: 'hostel' as NavSection,
        queryValue: op.id,
      })),
    ];

    if (!q) return all.slice(0, 6);
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [query, state]);

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between gap-4">
      {/* Zone 1: Breadcrumb / Mobile Trigger */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden sm:inline">Smart Campus</span>
            <span className="hidden sm:inline" aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900 truncate">
              {SECTION_TITLES[activeSection]}
            </span>
          </div>
        </div>
      </div>

      {/* Zone 2: Global Search with Suggestions */}
      <div ref={searchBoxRef} className="relative flex-1 max-w-md hidden sm:block">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocused(true);
            }}
            placeholder="Search subjects, events, placements..."
            aria-label="Global campus search"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-8 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {focused && (
          <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden z-40">
            <div className="border-b border-slate-100 px-3 py-2 text-[11px] font-semibold text-slate-500">
              {query.trim() ? 'Matching Campus Records' : 'Suggested Quick Links'}
            </div>
            {suggestions.length === 0 ? (
              <div className="px-4 py-4 text-xs text-slate-500">
                No matching campus records found for "{query}".
              </div>
            ) : (
              <ul className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {suggestions.map((item) => (
                  <li key={`${item.section}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setFocused(false);
                        setQuery('');
                        onNavigate(item.section, item.queryValue);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-blue-50/60 transition-colors"
                    >
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                        {item.category}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Zone 3: Notifications & Profile Action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('notifications')}
          aria-label="Open notifications"
          className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Bell className="h-4.5 w-4.5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-md bg-blue-700 px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <img
            src={user.avatarUrl}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-lg object-cover bg-slate-200"
          />
          <div className="hidden md:block text-left">
            <p className="text-xs font-semibold text-slate-900 leading-none">{user.name}</p>
            <p className="mt-0.5 text-[11px] text-slate-500 leading-none">{user.role}</p>
          </div>
        </button>
      </div>
    </header>
  );
}
