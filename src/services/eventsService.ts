import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  FIRESTORE_COLLECTIONS,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase-config';
import { CampusEvent, EventCategory } from '../types/campus';

export async function getCampusEvents(): Promise<CampusEvent[]> {
  const path = FIRESTORE_COLLECTIONS.campusEvents;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({
      ...(d.data() as CampusEvent),
      id: d.id,
      registered: false,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function registerForEvent(params: {
  eventId: string;
  studentUid: string;
  studentName: string;
  teamName: string;
}): Promise<string> {
  const regId = `${params.eventId}_${params.studentUid}`;
  const regPath = `${FIRESTORE_COLLECTIONS.eventRegistrations}/${regId}`;
  const eventPath = `${FIRESTORE_COLLECTIONS.campusEvents}/${params.eventId}`;

  try {
    const existingReg = await getDoc(doc(db, FIRESTORE_COLLECTIONS.eventRegistrations, regId));
    if (existingReg.exists() && existingReg.data().status === 'Confirmed') {
      throw new Error('ALREADY_REGISTERED');
    }

    const batch = writeBatch(db);
    batch.set(doc(db, FIRESTORE_COLLECTIONS.eventRegistrations, regId), {
      id: regId,
      eventId: params.eventId,
      studentUid: params.studentUid,
      studentName: params.studentName.slice(0, 120),
      teamName: params.teamName.slice(0, 100),
      status: 'Confirmed',
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, FIRESTORE_COLLECTIONS.campusEvents, params.eventId), {
      seatsTaken: increment(1),
    });
    await batch.commit();
    return regId;
  } catch (error) {
    if (error instanceof Error && error.message === 'ALREADY_REGISTERED') {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `${regPath} | ${eventPath}`);
  }
}

export async function cancelEventRegistration(eventId: string, studentUid: string): Promise<void> {
  const regId = `${eventId}_${studentUid}`;
  const path = `${FIRESTORE_COLLECTIONS.eventRegistrations}/${regId}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.eventRegistrations, regId), {
      status: 'Cancelled',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCampusEvent(params: {
  title: string;
  description: string;
  category: EventCategory;
  dateISO: string;
  displayDate: string;
  time: string;
  venue: string;
  organizer: string;
  seatsTotal: number;
}): Promise<string> {
  const id = `evt_${Date.now()}`;
  const path = `${FIRESTORE_COLLECTIONS.campusEvents}/${id}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.campusEvents, id), {
      id,
      title: params.title.slice(0, 180),
      description: params.description.slice(0, 1000),
      category: params.category,
      dateISO: params.dateISO,
      displayDate: params.displayDate,
      time: params.time,
      venue: params.venue.slice(0, 120),
      organizer: params.organizer.slice(0, 120),
      seatsTotal: params.seatsTotal,
      seatsTaken: 0,
      status: 'Registration Open',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeUserEventRegistrations(
  studentUid: string,
  onData: (registrations: Record<string, { id: string; teamName: string }>) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.eventRegistrations;
  const q = query(
    collection(db, path),
    where('studentUid', '==', studentUid),
    where('status', '==', 'Confirmed')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, { id: string; teamName: string }> = {};
      snapshot.docs.forEach((d) => {
        const data = d.data();
        map[String(data.eventId)] = {
          id: d.id,
          teamName: String(data.teamName || 'Solo'),
        };
      });
      onData(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
