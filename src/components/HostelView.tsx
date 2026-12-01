import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  ImagePlus,
  Phone,
  ShieldCheck,
  User,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  CampusState,
  CampusUser,
  ComplaintCategory,
  ComplaintStatus,
  HostelComplaint,
  OutpassRequest,
} from '../types/campus';

interface HostelViewProps {
  user: CampusUser;
  state: CampusState;
  onSubmitOutpass: (req: Omit<OutpassRequest, 'id' | 'status' | 'submittedAt'>) => void;
  onReviewOutpass: (id: string, decision: 'Approved' | 'Rejected', remark: string) => void;
  onSubmitComplaint: (
    comp: Omit<HostelComplaint, 'id' | 'status' | 'createdAt'>,
    imageFile?: File
  ) => void;
  onUpdateComplaintStatus: (id: string, status: ComplaintStatus) => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, description?: string) => void;
}

const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Food',
  'Water',
  'Electricity',
  'Room Maintenance',
];

export function HostelView({
  user,
  state,
  onSubmitOutpass,
  onReviewOutpass,
  onSubmitComplaint,
  onUpdateComplaintStatus,
  onNotify,
}: HostelViewProps) {
  const [activeTab, setActiveTab] = useState<'outpass' | 'warden' | 'complaints'>(
    user.role === 'Warden' || user.role === 'Admin' ? 'warden' : 'outpass'
  );

  // Outpass Form State
  const [reason, setReason] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDateTime, setDepartureDateTime] = useState('2026-12-06T16:00');
  const [returnDateTime, setReturnDateTime] = useState('2026-12-07T20:00');
  const [guardianContact, setGuardianContact] = useState('+91 98450 77812');

  // Warden Remark State keyed by outpass id
  const [remarksById, setRemarksById] = useState<Record<string, string>>({});

  // Complaint Form State
  const [compCategory, setCompCategory] = useState<ComplaintCategory>('Electricity');
  const [compRoom, setCompRoom] = useState(user.hostelRoom || 'B-214');
  const [compDesc, setCompDesc] = useState('');
  const [compImage, setCompImage] = useState<string | undefined>(undefined);
  const [compImageFile, setCompImageFile] = useState<File | undefined>(undefined);

  const handleOutpassFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || !destination.trim() || !departureDateTime || !returnDateTime || !guardianContact.trim()) {
      onNotify('error', 'Missing Outpass Details', 'Please complete all required outpass fields.');
      return;
    }
    if (new Date(returnDateTime) <= new Date(departureDateTime)) {
      onNotify('error', 'Invalid Dates', 'Return date and time must be after departure.');
      return;
    }

    onSubmitOutpass({
      studentId: user.studentId,
      studentName: user.name,
      roomNumber: user.hostelRoom,
      reason: reason.trim(),
      destination: destination.trim(),
      departureDateTime,
      returnDateTime,
      guardianContact: guardianContact.trim(),
    });
    setReason('');
    setDestination('');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('error', 'Invalid File Type', 'Please upload a PNG, JPG, or WEBP image.');
      return;
    }
    setCompImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCompImage(reader.result);
        onNotify('info', 'Photo Attached', `${file.name} ready for upload.`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compRoom.trim() || !compDesc.trim()) {
      onNotify('error', 'Incomplete Complaint', 'Enter your room number and issue description.');
      return;
    }
    onSubmitComplaint(
      {
        studentId: user.studentId,
        studentName: user.name,
        roomNumber: compRoom.trim(),
        category: compCategory,
        description: compDesc.trim(),
        imageDataUrl: compImage,
      },
      compImageFile
    );
    setCompDesc('');
    setCompImage(undefined);
    setCompImageFile(undefined);
  };

  const pendingCount = state.outpasses.filter((o) => o.status === 'Pending').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Hostel Management
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Residential Profile · Digital Outpass Workflow · Warden Console · Maintenance Complaints
          </p>
        </div>

        {/* Sub-module Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('outpass')}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'outpass' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Digital Outpass
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('warden')}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeTab === 'warden' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Warden Console</span>
            {pendingCount > 0 && (
              <span className="font-mono text-[11px] rounded-md bg-blue-700 text-white px-1.5 py-0.5 tabular-nums">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('complaints')}
            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'complaints' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Complaints ({state.complaints.length})
          </button>
        </div>
      </div>

      {/* Hostel Student Profile Summary Strip */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Hostel Block & Room</p>
            <p className="text-sm font-bold text-slate-900">
              {user.hostelBlock} · <span className="font-mono">{user.hostelRoom}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 shrink-0">
            <User className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Resident & Mess Plan</p>
            <p className="text-sm font-bold text-slate-900 truncate">{user.messPlan}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Assigned Warden</p>
            <p className="text-sm font-bold text-slate-900">{user.wardenName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
            <Phone className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Warden Helpline</p>
            <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {user.wardenContact}
            </p>
          </div>
        </div>
      </section>

      {/* TAB 1: Digital Outpass Form + Status Timeline */}
      {activeTab === 'outpass' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Application Form */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900">
              Apply for Digital Outpass
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              Requests are queued for instant Warden verification and parent SMS log (Simulated).
            </p>

            <form onSubmit={handleOutpassFormSubmit} className="space-y-4">
              <div>
                <label htmlFor="op-reason" className="block text-xs font-semibold text-slate-700 mb-1">
                  Outpass Reason
                </label>
                <input
                  id="op-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Weekend Home Visit / Technical Fest"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="op-dest" className="block text-xs font-semibold text-slate-700 mb-1">
                  Destination Address
                </label>
                <input
                  id="op-dest"
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Indiranagar, Bengaluru"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="op-dep" className="block text-xs font-semibold text-slate-700 mb-1">
                    Departure Date & Time
                  </label>
                  <input
                    id="op-dep"
                    type="datetime-local"
                    value={departureDateTime}
                    onChange={(e) => setDepartureDateTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="op-ret" className="block text-xs font-semibold text-slate-700 mb-1">
                    Return Date & Time
                  </label>
                  <input
                    id="op-ret"
                    type="datetime-local"
                    value={returnDateTime}
                    onChange={(e) => setReturnDateTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="op-guard" className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent / Guardian Contact Number
                </label>
                <input
                  id="op-guard"
                  type="tel"
                  value={guardianContact}
                  onChange={(e) => setGuardianContact(e.target.value)}
                  placeholder="+91 98450 77812"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-700 hover:bg-blue-800 text-white py-2.5 px-4 text-sm font-semibold transition-colors"
              >
                Submit Digital Outpass
              </button>
            </form>
          </section>

          {/* Outpass History & Status Timeline */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Outpass Requests & Status Timeline
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('warden')}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Switch to Warden Review
              </button>
            </div>

            {state.outpasses.map((op) => {
              const statusStyle =
                op.status === 'Approved'
                  ? 'text-emerald-700'
                  : op.status === 'Rejected'
                  ? 'text-red-700'
                  : 'text-amber-700';

              return (
                <article
                  key={op.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-800">{op.id}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{op.studentName} ({op.roomNumber})</span>
                      </p>
                      <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">
                        {op.reason}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Destination: {op.destination} · Guardian: <span className="font-mono">{op.guardianContact}</span>
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${statusStyle}`}>
                      {op.status === 'Approved' && <CheckCircle2 className="h-4 w-4" />}
                      {op.status === 'Rejected' && <XCircle className="h-4 w-4" />}
                      {op.status === 'Pending' && <Clock className="h-4 w-4" />}
                      {op.status}
                    </span>
                  </div>

                  {/* Departure / Return Dates */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <div>
                      <span className="text-slate-500">Departure:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {op.departureDateTime.replace('T', ' ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Return:</span>{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {op.returnDateTime.replace('T', ' ')}
                      </span>
                    </div>
                  </div>

                  {/* 3-Step Timeline */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="space-y-1">
                      <div className="h-1.5 rounded-full bg-blue-700" />
                      <p className="text-[11px] font-semibold text-slate-800">1. Submitted</p>
                      <p className="text-[10px] text-slate-500">{op.submittedAt}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="h-1.5 rounded-full bg-blue-700" />
                      <p className="text-[11px] font-semibold text-slate-800">2. Parent Notified</p>
                      <p className="text-[10px] text-slate-500">SMS Log Dispatched</p>
                    </div>
                    <div className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full ${
                          op.status === 'Approved'
                            ? 'bg-emerald-600'
                            : op.status === 'Rejected'
                            ? 'bg-red-600'
                            : 'bg-amber-400'
                        }`}
                      />
                      <p className="text-[11px] font-semibold text-slate-800">
                        3. Warden {op.status}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {op.reviewedAt || 'Awaiting review'}
                      </p>
                    </div>
                  </div>

                  {op.wardenRemark && (
                    <p className="text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                      <span className="font-semibold text-slate-800">Warden Remark:</span> {op.wardenRemark}
                    </p>
                  )}
                </article>
              );
            })}
          </section>
        </div>
      )}

      {/* TAB 2: Warden Approval & Rejection Interface */}
      {activeTab === 'warden' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 px-5 py-3.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-slate-900">Warden Approval & Rejection Queue:</span>{' '}
              Review pending student outpasses below. Decisions immediately update the student’s timeline.
            </div>
            <span className="font-mono font-semibold text-blue-800">
              Active Reviewer: {user.role === 'Warden' || user.role === 'Admin' ? user.name : `${user.wardenName} (Demo Preview)`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.outpasses.map((op) => (
              <article
                key={op.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-blue-700">{op.id}</span>
                    <span
                      className={`font-semibold ${
                        op.status === 'Approved'
                          ? 'text-emerald-700'
                          : op.status === 'Rejected'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {op.status}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {op.studentName} · Room {op.roomNumber}
                  </h3>
                  <p className="text-xs text-slate-700">
                    <span className="font-semibold">Reason:</span> {op.reason}
                  </p>
                  <p className="text-xs text-slate-600">
                    <span className="font-semibold">Destination:</span> {op.destination} ·{' '}
                    <span className="font-mono">{op.departureDateTime.replace('T', ' ')}</span> to{' '}
                    <span className="font-mono">{op.returnDateTime.replace('T', ' ')}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    Guardian Contact: <span className="font-mono">{op.guardianContact}</span>
                  </p>
                </div>

                {op.status === 'Pending' ? (
                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    <input
                      type="text"
                      value={remarksById[op.id] || ''}
                      onChange={(e) =>
                        setRemarksById((prev) => ({ ...prev, [op.id]: e.target.value }))
                      }
                      placeholder="Optional warden remark (e.g. Return by 8 PM)"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onReviewOutpass(
                            op.id,
                            'Approved',
                            remarksById[op.id]?.trim() || 'Approved by Hostel Warden.'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-xs font-semibold transition-colors"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onReviewOutpass(
                            op.id,
                            'Rejected',
                            remarksById[op.id]?.trim() || 'Rejected — please meet warden in person.'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 py-2 px-3 text-xs font-semibold transition-colors"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <p>
                      <span className="font-semibold text-slate-800">Reviewed:</span>{' '}
                      {op.reviewedBy || 'Warden'} · {op.reviewedAt}
                    </p>
                    {op.wardenRemark && <p className="mt-1">Note: {op.wardenRemark}</p>}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Hostel Complaints (Food, Water, Electricity, Room Maintenance) */}
      {activeTab === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Log Complaint Form */}
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900">
              Raise Hostel Maintenance Complaint
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-5">
              Attach an optional photo for faster hostel engineering resolution.
            </p>

            <form onSubmit={handleComplaintSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Complaint Category
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCompCategory(cat)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        compCategory === cat
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="cmp-room" className="block text-xs font-semibold text-slate-700 mb-1">
                  Room / Location Number
                </label>
                <input
                  id="cmp-room"
                  type="text"
                  value={compRoom}
                  onChange={(e) => setCompRoom(e.target.value)}
                  placeholder="e.g. B-214"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cmp-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                  Issue Description
                </label>
                <textarea
                  id="cmp-desc"
                  rows={3}
                  value={compDesc}
                  onChange={(e) => setCompDesc(e.target.value)}
                  placeholder="Describe the maintenance, food, water, or electrical issue..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Attach Photo Evidence (Optional)
                </label>
                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100/80 px-4 py-3 text-xs font-semibold text-slate-700 cursor-pointer transition-colors">
                  <ImagePlus className="h-4 w-4 text-blue-700" />
                  <span>{compImage ? 'Change Attached Photo' : 'Upload Photo (JPG / PNG)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="sr-only"
                  />
                </label>
                {compImage && (
                  <div className="mt-2 relative rounded-xl overflow-hidden border border-slate-200">
                    <img
                      src={compImage}
                      alt="Uploaded complaint preview"
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCompImage(undefined)}
                      className="absolute top-2 right-2 rounded-lg bg-slate-900/75 text-white px-2 py-1 text-[11px] font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-blue-700 hover:bg-blue-800 text-white py-2.5 px-4 text-sm font-semibold transition-colors"
              >
                Submit Complaint Ticket
              </button>
            </form>
          </section>

          {/* Complaint Status Tracker */}
          <section className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Active & Resolved Complaints
            </h2>

            {state.complaints.map((cmp) => (
              <article
                key={cmp.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono font-semibold text-blue-700">{cmp.id}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-semibold text-slate-800">{cmp.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>Room {cmp.roomNumber}</span>
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-900">{cmp.description}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold shrink-0 ${
                      cmp.status === 'Resolved'
                        ? 'text-emerald-700'
                        : cmp.status === 'In Progress'
                        ? 'text-blue-700'
                        : 'text-amber-700'
                    }`}
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    {cmp.status}
                  </span>
                </div>

                {cmp.imageDataUrl && (
                  <img
                    src={cmp.imageDataUrl}
                    alt={`Attachment for ${cmp.id}`}
                    className="h-36 w-full max-w-xs rounded-xl object-cover border border-slate-200"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>Logged: {cmp.createdAt}</span>
                  <div className="flex items-center gap-1.5">
                    {(['Open', 'In Progress', 'Resolved'] as ComplaintStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateComplaintStatus(cmp.id, st)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          cmp.status === st
                            ? 'bg-[#0F274A] text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                {cmp.resolutionNote && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                    {cmp.resolutionNote}
                  </p>
                )}
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
