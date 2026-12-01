import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldAlert,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  AttendanceRecordItem,
  markAttendance,
  subscribeStudentAttendanceToday,
  subscribeSubjectAttendanceToday,
} from '../services/academicService';
import { CampusUser, Subject } from '../types/campus';

interface QrAttendancePanelProps {
  user: CampusUser;
  subjects: Subject[];
  onRecordVerifiedAttendance: (subjectId: string) => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, description?: string) => void;
}

interface QrAttendancePayload {
  v: number;
  type: 'SMART_CAMPUS_ATTENDANCE';
  studentUid: string;
  registerNumber: string;
  studentName: string;
  subjectId: string;
  subjectCode: string;
  date: string;
  period: string;
  issuedAt: number;
  expiresAt: number;
  nonce: string;
}

interface VerifiedRosterEntry {
  id: string;
  studentUid: string;
  registerNumber: string;
  studentName: string;
  subjectId: string;
  period: string;
  verifiedAt: string;
  status: 'Present';
  source: 'firebase' | 'demo';
}

const PERIODS = ['Period 1', 'Period 2', 'Period 3', 'Period 4', 'Period 5', 'Period 6'] as const;
const QR_TTL_MS = 60_000; // 60 seconds sliding token

export function QrAttendancePanel({
  user,
  subjects,
  onRecordVerifiedAttendance,
  onNotify,
}: QrAttendancePanelProps) {
  const isStaffDefault = user.role === 'Faculty' || user.role === 'Admin';
  const [panelMode, setPanelMode] = useState<'student' | 'faculty'>(
    isStaffDefault ? 'faculty' : 'student'
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(subjects[0]?.id || 'sub_cs102');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('Period 1');
  const todayDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Student QR Generator State
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrPayloadText, setQrPayloadText] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<number>(() => Date.now() + QR_TTL_MS);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [studentTodayRecords, setStudentTodayRecords] = useState<AttendanceRecordItem[]>([]);

  // Faculty Scanner State
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const [manualTokenInput, setManualTokenInput] = useState<string>('');
  const [lastScanResult, setLastScanResult] = useState<{
    status: 'success' | 'error' | 'warning';
    title: string;
    detail: string;
  } | null>(null);
  const [verifiedRoster, setVerifiedRoster] = useState<VerifiedRosterEntry[]>([]);
  const [firestoreSubjectRecords, setFirestoreSubjectRecords] = useState<AttendanceRecordItem[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastDecodedRef = useRef<{ raw: string; ts: number }>({ raw: '', ts: 0 });

  const selectedSubject =
    subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  // Generate fresh time-bound Student Attendance QR Code
  const generateStudentQr = useCallback(async () => {
    if (!selectedSubject) return;
    const now = Date.now();
    const exp = now + QR_TTL_MS;
    const nonce = Math.random().toString(36).slice(2, 10).toUpperCase();

    const payload: QrAttendancePayload = {
      v: 1,
      type: 'SMART_CAMPUS_ATTENDANCE',
      studentUid: user.id,
      registerNumber: user.studentId,
      studentName: user.name,
      subjectId: selectedSubject.id,
      subjectCode: selectedSubject.code,
      date: todayDate,
      period: selectedPeriod,
      issuedAt: now,
      expiresAt: exp,
      nonce,
    };

    const jsonString = JSON.stringify(payload);
    setQrPayloadText(jsonString);
    setExpiresAt(exp);
    setSecondsLeft(60);

    try {
      const url = await QRCode.toDataURL(jsonString, {
        width: 260,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0A192F',
          light: '#FFFFFF',
        },
      });
      setQrDataUrl(url);
    } catch {
      onNotify('error', 'QR Generation Failed', 'Unable to render attendance QR matrix.');
    }
  }, [selectedSubject, selectedPeriod, todayDate, user.id, user.name, user.studentId, onNotify]);

  useEffect(() => {
    void generateStudentQr();
  }, [generateStudentQr]);

  // Countdown & auto-rotate expired QR pass
  useEffect(() => {
    if (panelMode !== 'student') return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        void generateStudentQr();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [panelMode, expiresAt, generateStudentQr]);

  // Real-time Firestore listener for Student's own verified status today
  useEffect(() => {
    if (user.authSource !== 'firebase') return;
    const unsub = subscribeStudentAttendanceToday(user.id, todayDate, (records) => {
      setStudentTodayRecords(records);
    });
    return () => unsub();
  }, [user.id, user.authSource, todayDate]);

  // Real-time Firestore listener for Faculty's active subject roster today
  useEffect(() => {
    if (user.authSource !== 'firebase' || (user.role !== 'Faculty' && user.role !== 'Admin')) {
      return;
    }
    const unsub = subscribeSubjectAttendanceToday(selectedSubjectId, todayDate, (records) => {
      setFirestoreSubjectRecords(records);
    });
    return () => unsub();
  }, [user.authSource, user.role, selectedSubjectId, todayDate]);

  // Verify decoded QR payload in real-time
  const verifyAndRecordQrPayload = useCallback(
    async (rawText: string) => {
      let parsed: Partial<QrAttendancePayload>;
      try {
        parsed = JSON.parse(rawText) as Partial<QrAttendancePayload>;
      } catch {
        setLastScanResult({
          status: 'error',
          title: 'Invalid QR Format',
          detail: 'The scanned QR code is not a Smart Campus attendance pass.',
        });
        onNotify('error', 'Invalid QR Code', 'Unrecognized attendance QR payload.');
        return;
      }

      if (
        parsed.type !== 'SMART_CAMPUS_ATTENDANCE' ||
        !parsed.studentUid ||
        !parsed.subjectId ||
        !parsed.period ||
        !parsed.expiresAt
      ) {
        setLastScanResult({
          status: 'error',
          title: 'Malformed Attendance Pass',
          detail: 'Required student, subject, or expiry fields are missing.',
        });
        return;
      }

      if (Date.now() > parsed.expiresAt) {
        setLastScanResult({
          status: 'warning',
          title: 'Expired QR Code',
          detail: `Pass for ${parsed.studentName || parsed.registerNumber} expired. Ask student to refresh QR.`,
        });
        onNotify('warning', 'QR Pass Expired', 'Ask the student to refresh their QR pass.');
        return;
      }

      if (parsed.subjectId !== selectedSubjectId) {
        setLastScanResult({
          status: 'warning',
          title: 'Subject Mismatch',
          detail: `QR is for ${parsed.subjectCode}, but scanner is set to ${selectedSubject?.code}.`,
        });
        onNotify('warning', 'Wrong Lecture Subject', `Expected ${selectedSubject?.code}, got ${parsed.subjectCode}.`);
        return;
      }

      // Check local duplicate first
      const alreadyInLocal = verifiedRoster.some(
        (r) =>
          r.studentUid === parsed.studentUid &&
          r.subjectId === parsed.subjectId &&
          r.period === parsed.period
      );
      if (alreadyInLocal) {
        setLastScanResult({
          status: 'warning',
          title: 'Already Verified',
          detail: `${parsed.studentName} (${parsed.registerNumber}) is already marked Present for ${parsed.period}.`,
        });
        return;
      }

      // Write to Firestore if authenticated as Faculty/Admin via Firebase
      if (
        user.authSource === 'firebase' &&
        (user.role === 'Faculty' || user.role === 'Admin')
      ) {
        try {
          const res = await markAttendance({
            studentUid: parsed.studentUid,
            subjectId: parsed.subjectId,
            facultyUid: user.id,
            date: parsed.date || todayDate,
            status: 'Present',
            period: parsed.period,
            deterministic: true,
          });
          if (res.alreadyMarked) {
            setLastScanResult({
              status: 'warning',
              title: 'Duplicate Scan Blocked',
              detail: `${parsed.studentName} was already recorded in Firestore for ${parsed.period}.`,
            });
            return;
          }
        } catch (error) {
          const msg = error instanceof Error ? error.message : 'Permission denied writing attendance.';
          setLastScanResult({
            status: 'error',
            title: 'Firestore Write Error',
            detail: msg,
          });
          onNotify('error', 'Verification Failed', msg);
          return;
        }
      }

      const entry: VerifiedRosterEntry = {
        id: `${parsed.studentUid}_${Date.now()}`,
        studentUid: parsed.studentUid,
        registerNumber: parsed.registerNumber || parsed.studentUid,
        studentName: parsed.studentName || 'Student',
        subjectId: parsed.subjectId,
        period: parsed.period,
        verifiedAt: new Date().toLocaleTimeString(),
        status: 'Present',
        source: user.authSource === 'firebase' ? 'firebase' : 'demo',
      };

      setVerifiedRoster((prev) => [entry, ...prev]);
      onRecordVerifiedAttendance(parsed.subjectId);
      setLastScanResult({
        status: 'success',
        title: 'Verified & Marked Present',
        detail: `${entry.studentName} (${entry.registerNumber}) · ${selectedSubject?.code} · ${entry.period}`,
      });
      onNotify(
        'success',
        'Attendance Verified',
        `${entry.studentName} marked Present for ${selectedSubject?.code}.`
      );
    },
    [
      selectedSubjectId,
      selectedSubject?.code,
      verifiedRoster,
      user.authSource,
      user.role,
      user.id,
      todayDate,
      onRecordVerifiedAttendance,
      onNotify,
    ]
  );

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is unavailable in this browser context. Use QR image upload or token paste below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Camera permission denied or no camera device detected.';
      setCameraError(
        `${msg} You can still verify QR codes by uploading a QR image, pasting a token, or simulating a scan below.`
      );
    }
  };

  // Continuous jsQR frame scanning loop while camera is active
  useEffect(() => {
    if (!cameraActive) return;

    const scanFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });
          if (code && code.data) {
            const now = Date.now();
            if (
              code.data !== lastDecodedRef.current.raw ||
              now - lastDecodedRef.current.ts > 3500
            ) {
              lastDecodedRef.current = { raw: code.data, ts: now };
              void verifyAndRecordQrPayload(code.data);
            }
          }
        }
      }
      rafRef.current = requestAnimationFrame(scanFrame);
    };

    rafRef.current = requestAnimationFrame(scanFrame);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [cameraActive, verifyAndRecordQrPayload]);

  // Cleanup camera on unmount or mode switch
  useEffect(() => {
    if (panelMode !== 'faculty') {
      stopCamera();
    }
    return () => stopCamera();
  }, [panelMode, stopCamera]);

  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code && code.data) {
          void verifyAndRecordQrPayload(code.data);
        } else {
          setLastScanResult({
            status: 'error',
            title: 'No QR Detected in Image',
            detail: 'Could not decode a valid QR code from the selected image.',
          });
        }
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTokenInput.trim()) return;
    void verifyAndRecordQrPayload(manualTokenInput.trim());
    setManualTokenInput('');
  };

  const handleSimulateStudentScan = () => {
    const now = Date.now();
    const simPayload: QrAttendancePayload = {
      v: 1,
      type: 'SMART_CAMPUS_ATTENDANCE',
      studentUid: user.id,
      registerNumber: user.studentId,
      studentName: user.name,
      subjectId: selectedSubjectId,
      subjectCode: selectedSubject?.code || 'CS102',
      date: todayDate,
      period: selectedPeriod,
      issuedAt: now,
      expiresAt: now + QR_TTL_MS,
      nonce: `SIM${Math.floor(1000 + Math.random() * 9000)}`,
    };
    void verifyAndRecordQrPayload(JSON.stringify(simPayload));
  };

  const handleCopyToken = async () => {
    try {
      await navigator.clipboard.writeText(qrPayloadText);
      onNotify('info', 'QR Payload Copied', 'You can paste it into the Faculty Scanner to test verification.');
    } catch {
      onNotify('info', 'Token Ready', 'Use the Download PNG or Simulate Scan controls.');
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrDataUrl || !selectedSubject) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `Attendance_QR_${user.studentId}_${selectedSubject.code}_${selectedPeriod.replace(/\s+/g, '')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('success', 'QR Pass Downloaded', 'Saved PNG attendance pass.');
  };

  const isStudentVerifiedNow =
    studentTodayRecords.some(
      (r) => r.subjectId === selectedSubjectId && r.period === selectedPeriod
    ) ||
    verifiedRoster.some(
      (r) =>
        r.studentUid === user.id &&
        r.subjectId === selectedSubjectId &&
        r.period === selectedPeriod
    );

  // Merge Firestore real-time records + local session roster for Faculty view
  const combinedRoster: VerifiedRosterEntry[] = useMemo(() => {
    const seen = new Set(verifiedRoster.map((v) => `${v.studentUid}_${v.period}`));
    const fromFirestore: VerifiedRosterEntry[] = firestoreSubjectRecords
      .filter((r) => !seen.has(`${r.studentUid}_${r.period}`))
      .map((r) => ({
        id: r.id,
        studentUid: r.studentUid,
        registerNumber: r.studentUid.slice(0, 12).toUpperCase(),
        studentName: r.studentUid === user.id ? user.name : `Student (${r.studentUid.slice(0, 6)})`,
        subjectId: r.subjectId,
        period: r.period,
        verifiedAt: r.createdAtText || 'Today',
        status: 'Present',
        source: 'firebase',
      }));
    return [...verifiedRoster, ...fromFirestore];
  }, [verifiedRoster, firestoreSubjectRecords, user.id, user.name]);

  return (
    <div className="space-y-6">
      {/* Mode & Lecture Context Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 w-fit">
          <button
            type="button"
            onClick={() => setPanelMode('student')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              panelMode === 'student'
                ? 'bg-[#0F274A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="h-4 w-4" />
            <span>Student QR Pass</span>
          </button>
          <button
            type="button"
            onClick={() => setPanelMode('faculty')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              panelMode === 'faculty'
                ? 'bg-[#0F274A] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ScanLine className="h-4 w-4" />
            <span>Faculty Live Scanner</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Lecture subject"
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Lecture period"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* STUDENT MODE: QR Code Generator */}
      {panelMode === 'student' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col items-center text-center">
            <p className="text-xs font-semibold text-blue-700">
              {selectedSubject?.code} · {selectedPeriod} · {todayDate}
            </p>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-1">
              Lecture Attendance QR Pass
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 max-w-xs">
              Present this dynamic QR code to your faculty member’s scanner for real-time verification.
            </p>

            <div className="my-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Attendance QR Pass for ${user.name}`}
                  className="h-56 w-56 rounded-xl bg-white p-2 border border-slate-100"
                />
              ) : (
                <div className="h-56 w-56 flex items-center justify-center text-xs text-slate-500">
                  Generating QR...
                </div>
              )}
            </div>

            {/* 60s Expiry Progress */}
            <div className="w-full max-w-xs space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-blue-700" /> Auto-refreshes in
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {secondsLeft}s
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-700 transition-all duration-500"
                  style={{ width: `${(secondsLeft / 60) * 100}%` }}
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={() => void generateStudentQr()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F274A] hover:bg-blue-800 text-white px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh QR</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadQrPng}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Save PNG</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyToken()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Token</span>
              </button>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Real-Time Verification Status
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically updates when faculty verifies your QR pass for {selectedSubject?.code}.
              </p>
            </div>

            <div
              className={`rounded-2xl border p-5 flex items-center justify-between gap-4 ${
                isStudentVerifiedNow
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3.5">
                {isStudentVerifiedNow ? (
                  <CheckCircle2 className="h-7 w-7 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="h-7 w-7 text-amber-600 shrink-0" />
                )}
                <div>
                  <p className="font-display text-base font-bold text-slate-900">
                    {isStudentVerifiedNow
                      ? 'Verified & Marked Present'
                      : 'Awaiting Faculty QR Scan'}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {user.name} (<span className="font-mono">{user.studentId}</span>) · {selectedSubject?.name} ({selectedPeriod})
                  </p>
                </div>
              </div>
              <span
                className={`font-mono text-xs font-bold whitespace-nowrap ${
                  isStudentVerifiedNow ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {isStudentVerifiedNow ? 'PRESENT' : 'PENDING'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs text-slate-600">
              <p className="font-semibold text-slate-900">Pass Security Properties</p>
              <p>· Encodes verified student UID, register number, subject ID, lecture period, and 60-second expiry timestamp.</p>
              <p>· Deterministic Firestore document key prevents duplicate check-ins within the same lecture period.</p>
              <p>· Only authorized Faculty or Admin accounts can write verified attendance records to Cloud Firestore.</p>
            </div>
          </section>
        </div>
      )}

      {/* FACULTY MODE: Real-Time QR Scanner & Verification Console */}
      {panelMode === 'faculty' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Scanner Viewport & Controls */}
          <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Faculty QR Scanner ({selectedSubject?.code})
                </h2>
                <p className="text-xs text-slate-500">
                  Verify student passes via webcam, uploaded QR screenshot, or pasted token.
                </p>
              </div>
              <button
                type="button"
                onClick={cameraActive ? stopCamera : () => void startCamera()}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  cameraActive
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-blue-700 hover:bg-blue-800 text-white'
                }`}
              >
                {cameraActive ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                <span>{cameraActive ? 'Stop Camera' : 'Start Camera Scanner'}</span>
              </button>
            </div>

            {/* Camera Preview Box */}
            <div className="relative rounded-2xl border border-slate-200 bg-slate-950 overflow-hidden aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                muted
                playsInline
                className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {!cameraActive ? (
                <div className="p-6 text-center text-slate-300 space-y-2 max-w-sm">
                  <ScanLine className="mx-auto h-10 w-10 text-blue-400" />
                  <p className="text-xs font-semibold text-white">Camera Scanner Idle</p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Click &ldquo;Start Camera Scanner&rdquo; to decode live student QR codes, or use the upload / simulation tools below.
                  </p>
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <div className="h-44 w-44 rounded-2xl border-2 border-blue-400/90 shadow-[0_0_0_9999px_rgba(10,25,47,0.45)]" />
                </div>
              )}
            </div>

            {cameraError && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                {cameraError}
              </p>
            )}

            {/* Verification Feedback Banner */}
            {lastScanResult && (
              <div
                role="status"
                className={`rounded-xl border px-4 py-3 flex items-start gap-3 text-xs ${
                  lastScanResult.status === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : lastScanResult.status === 'warning'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                {lastScanResult.status === 'success' && (
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                )}
                {lastScanResult.status === 'warning' && (
                  <ShieldAlert className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
                )}
                {lastScanResult.status === 'error' && (
                  <XCircle className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold">{lastScanResult.title}</p>
                  <p className="mt-0.5">{lastScanResult.detail}</p>
                </div>
              </div>
            )}

            {/* Upload QR Image + Simulate Scan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-800 cursor-pointer transition-colors">
                <Upload className="h-4 w-4 text-blue-700" />
                <span>Scan QR from Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQrImageUpload}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={handleSimulateStudentScan}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F274A] hover:bg-blue-800 text-white px-3.5 py-2.5 text-xs font-semibold transition-colors"
              >
                <UserCheck className="h-4 w-4" />
                <span>Simulate Instant Scan</span>
              </button>
            </div>

            {/* Paste QR Token Form */}
            <form onSubmit={handleManualVerify} className="flex items-center gap-2">
              <input
                type="text"
                value={manualTokenInput}
                onChange={(e) => setManualTokenInput(e.target.value)}
                placeholder="Paste copied student QR JSON token to verify..."
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap"
              >
                Verify Token
              </button>
            </form>
          </section>

          {/* Real-Time Checked-In Roster */}
          <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
            <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Real-Time Verified Lecture Roster
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedSubject?.code} · {selectedSubject?.name} · {todayDate}
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                {combinedRoster.length} Verified
              </span>
            </div>

            {combinedRoster.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                <QrCode className="h-9 w-9 text-slate-300 mb-2.5" />
                <p className="text-sm font-semibold text-slate-900">No scans verified yet</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Scan a student’s QR pass, upload a QR image, or click &ldquo;Simulate Instant Scan&rdquo; to verify real-time check-in.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-5 font-semibold">Student</th>
                      <th className="py-2.5 px-4 font-semibold">Period</th>
                      <th className="py-2.5 px-4 font-semibold">Verified At</th>
                      <th className="py-2.5 px-5 font-semibold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {combinedRoster.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-5">
                          <p className="text-xs font-semibold text-slate-900">{entry.studentName}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {entry.registerNumber}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">{entry.period}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                          {entry.verifiedAt}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {entry.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
