import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  FIRESTORE_COLLECTIONS,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase-config';
import { BusRoute } from '../types/campus';

export interface BusLocationDoc {
  busId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  isSimulated: boolean;
  updatedAt?: string;
}

export async function getBusRoutes(): Promise<BusRoute[]> {
  const path = FIRESTORE_COLLECTIONS.busRoutes;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => d.data() as BusRoute);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateBusLocation(params: {
  busId: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  isSimulated: boolean;
  updatedByUid: string;
}): Promise<void> {
  const path = `${FIRESTORE_COLLECTIONS.busLocations}/${params.busId}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.busLocations, params.busId), {
      busId: params.busId,
      latitude: params.latitude,
      longitude: params.longitude,
      speed: params.speed,
      heading: params.heading,
      isSimulated: params.isSimulated,
      updatedByUid: params.updatedByUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeBusLocations(
  onData: (locations: Record<string, BusLocationDoc>) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.busLocations;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const map: Record<string, BusLocationDoc> = {};
      snapshot.docs.forEach((d) => {
        const data = d.data();
        map[d.id] = {
          busId: d.id,
          latitude: Number(data.latitude),
          longitude: Number(data.longitude),
          speed: typeof data.speed === 'number' ? data.speed : undefined,
          heading: typeof data.heading === 'number' ? data.heading : undefined,
          isSimulated: Boolean(data.isSimulated),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toLocaleTimeString() : undefined,
        };
      });
      onData(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
