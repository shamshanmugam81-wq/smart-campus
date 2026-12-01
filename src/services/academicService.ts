import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  FIRESTORE_COLLECTIONS,
  OperationType,
  STORAGE_PATHS,
  db,
  handleFirestoreError,
  storage,
} from '../firebase-config';
import { ExamNotice, StudyMaterial, Subject } from '../types/campus';

export interface AttendanceRecordItem {
  id: string;
  studentUid: string;
  subjectId: string;
  facultyUid: string;
  date: string;
  status: 'Present' | 'Absent' | 'OnDuty';
  period: string;
  createdAtText?: string;
}

export async function getAcademicDashboard(): Promise<{
  subjects: Partial<Subject>[];
  announcements: ExamNotice[];
}> {
  const subjPath = FIRESTORE_COLLECTIONS.subjects;
  const annPath = FIRESTORE_COLLECTIONS.academicAnnouncements;
  try {
    const [subjSnap, annSnap] = await Promise.all([
      getDocs(collection(db, subjPath)),
      getDocs(collection(db, annPath)),
    ]);
    return {
      subjects: subjSnap.docs.map((d) => d.data() as Partial<Subject>),
      announcements: annSnap.docs.map((d) => d.data() as ExamNotice),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, subjPath);
  }
}

export async function getStudentAttendance(studentUid: string): Promise<AttendanceRecordItem[]> {
  const path = FIRESTORE_COLLECTIONS.attendance;
  try {
    const q = query(collection(db, path), where('studentUid', '==', studentUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AttendanceRecordItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeStudentAttendanceToday(
  studentUid: string,
  date: string,
  onData: (records: AttendanceRecordItem[]) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.attendance;
  const q = query(
    collection(db, path),
    where('studentUid', '==', studentUid),
    where('date', '==', date)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records: AttendanceRecordItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          studentUid: String(data.studentUid || ''),
          subjectId: String(data.subjectId || ''),
          facultyUid: String(data.facultyUid || ''),
          date: String(data.date || ''),
          status: (data.status as AttendanceRecordItem['status']) || 'Present',
          period: String(data.period || ''),
          createdAtText: data.createdAt?.toDate
            ? data.createdAt.toDate().toLocaleTimeString()
            : 'Just now',
        };
      });
      onData(records);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeSubjectAttendanceToday(
  subjectId: string,
  date: string,
  onData: (records: AttendanceRecordItem[]) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.attendance;
  const q = query(
    collection(db, path),
    where('subjectId', '==', subjectId),
    where('date', '==', date)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records: AttendanceRecordItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          studentUid: String(data.studentUid || ''),
          subjectId: String(data.subjectId || ''),
          facultyUid: String(data.facultyUid || ''),
          date: String(data.date || ''),
          status: (data.status as AttendanceRecordItem['status']) || 'Present',
          period: String(data.period || ''),
          createdAtText: data.createdAt?.toDate
            ? data.createdAt.toDate().toLocaleTimeString()
            : 'Just now',
        };
      });
      onData(records);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function markAttendance(params: {
  studentUid: string;
  subjectId: string;
  facultyUid: string;
  date: string;
  status: 'Present' | 'Absent' | 'OnDuty';
  period: string;
  deterministic?: boolean;
}): Promise<{ id: string; alreadyMarked: boolean }> {
  const safePeriod = params.period.replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeDate = params.date.replace(/[^a-zA-Z0-9_-]/g, '-');
  const id = params.deterministic
    ? `att_${params.subjectId}_${params.studentUid}_${safeDate}_${safePeriod}`
    : `att_${params.subjectId}_${params.studentUid}_${Date.now()}`;
  const path = `${FIRESTORE_COLLECTIONS.attendance}/${id}`;

  try {
    if (params.deterministic) {
      const existing = await getDoc(doc(db, FIRESTORE_COLLECTIONS.attendance, id));
      if (existing.exists()) {
        return { id, alreadyMarked: true };
      }
    }

    await setDoc(doc(db, FIRESTORE_COLLECTIONS.attendance, id), {
      id,
      studentUid: params.studentUid,
      subjectId: params.subjectId,
      facultyUid: params.facultyUid,
      date: params.date,
      status: params.status,
      period: params.period.slice(0, 32),
      createdAt: serverTimestamp(),
    });
    return { id, alreadyMarked: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function uploadStudyMaterial(params: {
  subjectId: string;
  title: string;
  type: 'PDF' | 'PPT' | 'DOC';
  uploadedByUid: string;
  uploadedByName: string;
  summary: string;
  file?: File;
}): Promise<StudyMaterial & { fileUrl?: string }> {
  let fileUrl = '';
  let sizeLabel = '1.2 MB';

  if (params.file) {
    const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(
      storage,
      `${STORAGE_PATHS.academicMaterials}/${params.subjectId}/${Date.now()}_${safeName}`
    );
    await uploadBytes(storageRef, params.file);
    fileUrl = await getDownloadURL(storageRef);
    sizeLabel = `${(params.file.size / (1024 * 1024)).toFixed(2)} MB`;
  }

  const id = `mat_${Date.now()}`;
  const path = `${FIRESTORE_COLLECTIONS.materials}/${id}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.materials, id), {
      id,
      subjectId: params.subjectId,
      title: params.title.slice(0, 180),
      type: params.type,
      fileUrl,
      size: sizeLabel,
      uploadedByUid: params.uploadedByUid,
      uploadedByName: params.uploadedByName.slice(0, 120),
      summary: params.summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
    return {
      id,
      title: params.title,
      type: params.type,
      size: sizeLabel,
      uploadedBy: params.uploadedByName,
      updatedAt: 'Just now',
      summary: params.summary,
      fileUrl,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function publishAcademicAnnouncement(params: {
  title: string;
  category: 'Internal Exam' | 'Semester Exam' | 'Academic Notice';
  date: string;
  time: string;
  venue: string;
  description: string;
  authorUid: string;
}): Promise<string> {
  const id = `ann_${Date.now()}`;
  const path = `${FIRESTORE_COLLECTIONS.academicAnnouncements}/${id}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.academicAnnouncements, id), {
      id,
      title: params.title.slice(0, 180),
      category: params.category,
      date: params.date.slice(0, 60),
      time: params.time.slice(0, 60),
      venue: params.venue.slice(0, 120),
      description: params.description.slice(0, 1000),
      authorUid: params.authorUid,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
