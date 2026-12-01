import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseAppletConfig from '../firebase-applet-config.json';

/**
 * Firebase Modular SDK Initialization
 * Configured from provisioned firebase-applet-config.json
 */
export const firebaseConfig = firebaseAppletConfig;

const app = initializeApp(firebaseConfig);

// Connect specifically to the provisioned Firestore database ID
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const FIRESTORE_COLLECTIONS = {
  users: 'users',
  admins: 'admins',
  subjects: 'subjects',
  materials: 'materials',
  attendance: 'attendance',
  academicAnnouncements: 'academicAnnouncements',
  outpasses: 'outpasses',
  hostelComplaints: 'hostelComplaints',
  busRoutes: 'busRoutes',
  busLocations: 'busLocations',
  campusEvents: 'campusEvents',
  eventRegistrations: 'eventRegistrations',
  placementDrives: 'placementDrives',
  placementApplications: 'placementApplications',
  notifications: 'notifications',
  auditLogs: 'auditLogs',
} as const;

export const STORAGE_PATHS = {
  profilePhotos: 'profilePhotos',
  facultyPhotos: 'facultyPhotos',
  academicMaterials: 'academicMaterials',
  eventPosters: 'eventPosters',
  complaintImages: 'complaintImages',
  placementResumes: 'placementResumes',
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Startup connectivity check against Firestore server
 */
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

void testConnection();

export const firebaseIntegrationStatus = {
  mode: 'FIREBASE_PROVISIONED',
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  authReady: true,
  firestoreSchemaReady: true,
  storagePathsReady: true,
  liveCredentialsDetected: Boolean(firebaseConfig.apiKey),
};
