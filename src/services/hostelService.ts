import {
  collection,
  doc,
  onSnapshot,
  orderBy,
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
import {
  ComplaintCategory,
  ComplaintStatus,
  HostelComplaint,
  OutpassRequest,
  UserRole,
} from '../types/campus';

export async function submitOutpassRequest(params: {
  studentUid: string;
  studentName: string;
  registerNumber: string;
  hostelId: string;
  roomNumber: string;
  reason: string;
  destination: string;
  departureDateTime: string;
  returnDateTime: string;
  guardianContact: string;
}): Promise<string> {
  const id = `OP_2026_${Date.now()}`;
  const path = `${FIRESTORE_COLLECTIONS.outpasses}/${id}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.outpasses, id), {
      id,
      studentUid: params.studentUid,
      studentName: params.studentName.slice(0, 120),
      registerNumber: params.registerNumber.slice(0, 40),
      hostelId: params.hostelId.slice(0, 64),
      roomNumber: params.roomNumber.slice(0, 30),
      reason: params.reason.slice(0, 300),
      destination: params.destination.slice(0, 200),
      departureDateTime: params.departureDateTime.slice(0, 40),
      returnDateTime: params.returnDateTime.slice(0, 40),
      guardianContact: params.guardianContact.slice(0, 30),
      status: 'Pending',
      submittedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reviewOutpassRequest(params: {
  outpassId: string;
  decision: 'Approved' | 'Rejected';
  wardenUid: string;
  remark: string;
}): Promise<void> {
  const path = `${FIRESTORE_COLLECTIONS.outpasses}/${params.outpassId}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.outpasses, params.outpassId), {
      status: params.decision,
      wardenUid: params.wardenUid,
      wardenRemark: params.remark.slice(0, 300),
      reviewedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeOutpasses(
  uid: string,
  role: UserRole,
  onData: (items: OutpassRequest[]) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.outpasses;
  const colRef = collection(db, path);
  const q =
    role === 'Warden' || role === 'Admin'
      ? query(colRef, orderBy('submittedAt', 'desc'))
      : query(colRef, where('studentUid', '==', uid), orderBy('submittedAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: OutpassRequest[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          studentId: String(data.registerNumber || ''),
          studentName: String(data.studentName || ''),
          roomNumber: String(data.roomNumber || ''),
          reason: String(data.reason || ''),
          destination: String(data.destination || ''),
          departureDateTime: String(data.departureDateTime || ''),
          returnDateTime: String(data.returnDateTime || ''),
          guardianContact: String(data.guardianContact || ''),
          status: (data.status as OutpassRequest['status']) || 'Pending',
          submittedAt: data.submittedAt?.toDate ? data.submittedAt.toDate().toLocaleString() : 'Just now',
          wardenRemark: data.wardenRemark ? String(data.wardenRemark) : undefined,
          reviewedBy: data.wardenUid ? 'Hostel Warden' : undefined,
          reviewedAt: data.reviewedAt?.toDate ? data.reviewedAt.toDate().toLocaleString() : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function submitHostelComplaint(params: {
  studentUid: string;
  studentName: string;
  hostelId: string;
  roomNumber: string;
  category: ComplaintCategory;
  description: string;
  imageFile?: File;
}): Promise<string> {
  let imageUrl = '';
  if (params.imageFile) {
    const safeName = params.imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(
      storage,
      `${STORAGE_PATHS.complaintImages}/${params.studentUid}/${Date.now()}_${safeName}`
    );
    await uploadBytes(storageRef, params.imageFile);
    imageUrl = await getDownloadURL(storageRef);
  }

  const id = `CMP_${Date.now()}`;
  const path = `${FIRESTORE_COLLECTIONS.hostelComplaints}/${id}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.hostelComplaints, id), {
      id,
      studentUid: params.studentUid,
      studentName: params.studentName.slice(0, 120),
      hostelId: params.hostelId.slice(0, 64),
      roomNumber: params.roomNumber.slice(0, 30),
      category: params.category,
      description: params.description.slice(0, 600),
      ...(imageUrl ? { imageUrl } : {}),
      status: 'Submitted',
      resolutionNote: 'Logged with Hostel Maintenance Desk.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateComplaintStatus(params: {
  complaintId: string;
  status: 'Submitted' | 'In Progress' | 'Resolved' | 'Rejected';
  resolutionNote: string;
}): Promise<void> {
  const path = `${FIRESTORE_COLLECTIONS.hostelComplaints}/${params.complaintId}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.hostelComplaints, params.complaintId), {
      status: params.status,
      resolutionNote: params.resolutionNote.slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeComplaints(
  uid: string,
  role: UserRole,
  onData: (items: HostelComplaint[]) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.hostelComplaints;
  const colRef = collection(db, path);
  const q =
    role === 'Warden' || role === 'Admin'
      ? query(colRef, orderBy('createdAt', 'desc'))
      : query(colRef, where('studentUid', '==', uid), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: HostelComplaint[] = snapshot.docs.map((d) => {
        const data = d.data();
        const rawStatus = String(data.status || 'Submitted');
        const uiStatus: ComplaintStatus =
          rawStatus === 'Submitted' ? 'Open' : (rawStatus as ComplaintStatus);
        return {
          id: d.id,
          studentId: String(data.studentUid || ''),
          studentName: String(data.studentName || ''),
          roomNumber: String(data.roomNumber || ''),
          category: (data.category as ComplaintCategory) || 'Room Maintenance',
          description: String(data.description || ''),
          imageDataUrl: data.imageUrl ? String(data.imageUrl) : undefined,
          status: uiStatus,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : 'Just now',
          resolutionNote: data.resolutionNote ? String(data.resolutionNote) : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
