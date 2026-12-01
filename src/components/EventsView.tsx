import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { triggerSampleMaterialDownload } from '../services/storageService';
import { CampusEvent, CampusState, EventCategory } from '../types/campus';

interface EventsViewProps {
  state: CampusState;
  initialQuery?: string;
  onRegisterEvent: (eventId: string, teamName: string) => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, description?: string) => void;
}

const CATEGORIES: Array<'All' | EventCategory> = [
  'All',
  'Hackathons',
  'Technical Symposiums',
  'Workshops',
  'Cultural Events',
  'College Celebrations',
];

export function EventsView({
  state,
  initialQuery = '',
  onRegisterEvent,
  onNotify,
}: EventsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | EventCategory>('All');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [modalEvent, setModalEvent] = useState<CampusEvent | null>(null);
  const [teamName, setTeamName] = useState('Solo Participant');
  const [participantNotes, setParticipantNotes] = useState('');

  // Live countdown to the next flagship event (HackCampus 2026)
  const featuredEvent = state.events[0];
  const [countdown, setCountdown] = useState({ days: 11, hours: 7, minutes: 58, seconds: 40 });

  useEffect(() => {
    if (initialQuery) setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!featuredEvent) return;
    const updateCountdown = () => {
      const target = new Date(featuredEvent.dateISO).getTime();
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setCountdown({ days, hours, minutes, seconds });
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [featuredEvent]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.events.filter((ev) => {
      const matchCat = selectedCategory === 'All' || ev.category === selectedCategory;
      const matchQuery =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [state.events, selectedCategory, searchQuery]);

  const handleRegistrationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEvent) return;
    if (!teamName.trim()) {
      onNotify('error', 'Team or Track Required', 'Please specify a team name or Solo Participant.');
      return;
    }
    onRegisterEvent(modalEvent.id, teamName.trim());
    setModalEvent(null);
    setTeamName('Solo Participant');
    setParticipantNotes('');
  };

  const handleAddCalendarIcs = (ev: CampusEvent) => {
    const startCompact = ev.dateISO.replace(/[-:]/g, '').slice(0, 15);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Smart Campus Management System//EN',
      'BEGIN:VEVENT',
      `UID:${ev.id}@smartcampus.edu`,
      `DTSTART:${startCompact}`,
      `SUMMARY:${ev.title}`,
      `LOCATION:${ev.venue}`,
      `DESCRIPTION:${ev.description}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    triggerSampleMaterialDownload(`${ev.id}.ics`, ics, 'text/calendar;charset=utf-8');
    onNotify('info', 'Calendar Event Exported', `${ev.title} (.ics) downloaded.`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Campus Events Portal</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Hackathons · Technical Symposiums · Workshops · Cultural Festivals & Celebrations (DEMO DATA)
          </p>
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events or venues..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {/* Upcoming Event Countdown Banner */}
      {featuredEvent && (
        <section className="rounded-2xl bg-[#0A192F] text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-blue-300">
              Next Flagship Event Countdown · {featuredEvent.category}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white text-balance">
              {featuredEvent.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              {featuredEvent.displayDate} · {featuredEvent.time} · {featuredEvent.venue}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'Days', value: countdown.days },
                { label: 'Hours', value: countdown.hours },
                { label: 'Mins', value: countdown.minutes },
                { label: 'Secs', value: countdown.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 min-w-[58px]"
                >
                  <p className="font-mono text-lg sm:text-xl font-bold tabular-nums text-white">
                    {String(unit.value).padStart(2, '0')}
                  </p>
                  <p className="text-[10px] text-blue-200">{unit.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-[#0F274A] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-900">No campus events match your filter.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="mt-3 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            Show All Events
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredEvents.map((ev) => (
            <article
              key={ev.id}
              className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Media Banner or Custom Architectural Vector Header */}
                {ev.imageUrl ? (
                  <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                    <img
                      src={ev.imageUrl}
                      alt={ev.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-44 w-full bg-gradient-to-br from-[#0F274A] to-[#1D4ED8] p-5 flex flex-col justify-between text-white">
                    <div className="flex items-center justify-between text-xs text-blue-200">
                      <span className="font-semibold">{ev.category}</span>
                      <Sparkles className="h-4 w-4 text-blue-200" />
                    </div>
                    <div>
                      <p className="font-mono text-xs text-blue-200">{ev.displayDate}</p>
                      <p className="font-display text-lg font-bold leading-snug mt-1">
                        {ev.organizer}
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-5 space-y-2.5">
                  <p className="text-xs font-semibold text-blue-700">
                    {ev.category} · {ev.displayDate}
                  </p>
                  <h3 className="font-display text-base font-bold text-slate-900 leading-snug">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>

                  <div className="pt-2 space-y-1 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>{ev.time}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span>{ev.venue}</span>
                    </p>
                    <p className="flex items-center gap-1.5 font-mono tabular-nums">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {ev.seatsTaken} / {ev.seatsTotal} seats registered
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 px-5 py-3.5 flex items-center justify-between gap-2 bg-slate-50/60">
                {ev.registered ? (
                  <div className="flex items-center justify-between w-full gap-2">
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Registered</span>
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 truncate">
                        {ev.registrationId} · {ev.teamName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddCalendarIcs(ev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shrink-0"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-blue-700" />
                      <span>Add .ICS</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between w-full gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddCalendarIcs(ev)}
                      title="Download calendar invite"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Remind</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalEvent(ev)}
                      className="flex-1 rounded-xl bg-blue-700 hover:bg-blue-800 text-white py-2 px-4 text-xs font-semibold transition-colors"
                    >
                      Register Now
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Event Registration Modal */}
      {modalEvent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-semibold text-blue-700">{modalEvent.category}</p>
                <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  Register for {modalEvent.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalEvent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRegistrationSubmit} className="space-y-4">
              <div>
                <label htmlFor="ev-team" className="block text-xs font-semibold text-slate-700 mb-1">
                  Participation Mode / Team Name
                </label>
                <input
                  id="ev-team"
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. Solo Participant or Team Quantum"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ev-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                  Track / Hardware / Dietary Notes (Optional)
                </label>
                <textarea
                  id="ev-notes"
                  rows={2}
                  value={participantNotes}
                  onChange={(e) => setParticipantNotes(e.target.value)}
                  placeholder="e.g. AI Track · Vegetarian lunch preference"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalEvent(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-2 text-xs font-semibold text-white"
                >
                  Confirm Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
