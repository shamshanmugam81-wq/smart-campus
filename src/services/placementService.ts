import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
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
import { PlacementApplicationStatus, PlacementOpportunity } from '../types/campus';

export async function getPlacementDrives(): Promise<PlacementOpportunity[]> {
  const path = FIRESTORE_COLLECTIONS.placementDrives;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({
      ...(d.data() as PlacementOpportunity),
      id: d.id,
      status: 'Not Applied',
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitPlacementApplication(params: {
  driveId: string;
  studentUid: string;
  studentName: string;
  cgpa: number;
  resumeUrl: string;
  resumeFile?: File;
}): Promise<string> {
  const appId = `${params.driveId}_${params.studentUid}`;
  const path = `${FIRESTORE_COLLECTIONS.placementApplications}/${appId}`;

  let finalResumeUrl = params.resumeUrl;
  if (params.resumeFile) {
    const safeName = params.resumeFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(
      storage,
      `${STORAGE_PATHS.placementResumes}/${params.studentUid}/${Date.now()}_${safeName}`
    );
    await uploadBytes(storageRef, params.resumeFile);
    finalResumeUrl = await getDownloadURL(storageRef);
  }

  try {
    const existing = await getDoc(doc(db, FIRESTORE_COLLECTIONS.placementApplications, appId));
    if (existing.exists()) {
      throw new Error('ALREADY_APPLIED');
    }

    await setDoc(doc(db, FIRESTORE_COLLECTIONS.placementApplications, appId), {
      id: appId,
      driveId: params.driveId,
      studentUid: params.studentUid,
      studentName: params.studentName.slice(0, 120),
      cgpa: params.cgpa,
      resumeUrl: finalResumeUrl.slice(0, 600),
      status: 'Applied',
      appliedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return appId;
  } catch (error) {
    if (error instanceof Error && error.message === 'ALREADY_APPLIED') {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlacementApplicationStatus(
  applicationId: string,
  status: 'Shortlisted' | 'Assessment' | 'Interview' | 'Selected' | 'Rejected'
): Promise<void> {
  const path = `${FIRESTORE_COLLECTIONS.placementApplications}/${applicationId}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.placementApplications, applicationId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeStudentPlacementApplications(
  studentUid: string,
  onData: (statusMap: Record<string, { status: PlacementApplicationStatus; appliedAt: string }>) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.placementApplications;
  const q = query(collection(db, path), where('studentUid', '==', studentUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, { status: PlacementApplicationStatus; appliedAt: string }> = {};
      snapshot.docs.forEach((d) => {
        const data = d.data();
        map[String(data.driveId)] = {
          status: (data.status as PlacementApplicationStatus) || 'Applied',
          appliedAt: data.appliedAt?.toDate ? data.appliedAt.toDate().toLocaleDateString() : 'Just now',
        };
      });
      onData(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
