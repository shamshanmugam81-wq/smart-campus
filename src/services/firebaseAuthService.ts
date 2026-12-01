import {
  GoogleAuthProvider,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { STUDENT_AVATAR_IMAGE } from '../data/demoData';
import {
  FIRESTORE_COLLECTIONS,
  OperationType,
  STORAGE_PATHS,
  auth,
  db,
  handleFirestoreError,
  storage,
} from '../firebase-config';
import { AccountStatus, CampusUser, UserRole } from '../types/campus';

const BOOTSTRAP_ADMIN_EMAIL = 'shamshanmugam81@gmail.com';
const googleProvider = new GoogleAuthProvider();

export function mapFirestoreUserToCampusUser(
  uid: string,
  data: Record<string, unknown>,
  emailVerified: boolean
): CampusUser {
  return {
    id: uid,
    studentId: String(data.registerNumber || `STU-${uid.slice(0, 6).toUpperCase()}`),
    name: String(data.fullName || 'Campus User'),
    email: String(data.email || ''),
    phone: String(data.phoneNumber || '+91 98450 00000'),
    role: (data.role as UserRole) || 'Student',
    accountStatus: (data.accountStatus as AccountStatus) || 'Active',
    department: String(data.department || 'Computer Science & Engineering'),
    year: String(data.year || '1st Year (B.E.)'),
    section: String(data.section || 'A'),
    semester: 'Semester II',
    cgpa: typeof data.cgpa === 'number' ? data.cgpa : 8.75,
    avatarUrl: String(data.profilePhoto || STUDENT_AVATAR_IMAGE),
    hostelBlock: String(data.hostelName || 'Visvesvaraya Block B'),
    hostelRoom: String(data.roomNumber || 'B-214'),
    messPlan: 'South & North Veg Plan',
    wardenName: 'Mr. Raghavendra Rao',
    wardenContact: '+91 98450 11022',
    busRouteId: String(data.busRouteId || 'route_b04'),
    pickupStopName: String(data.pickupStopName || 'Indiranagar 100ft Road Junction'),
    authSource: 'firebase',
    emailVerified,
  };
}

export async function getUserProfile(uid: string): Promise<Record<string, unknown> | null> {
  const path = `${FIRESTORE_COLLECTIONS.users}/${uid}`;
  try {
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.users, uid));
    return snap.exists() ? (snap.data() as Record<string, unknown>) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function ensureUserProfileDoc(
  fbUser: FirebaseUser,
  overrides?: Partial<{
    fullName: string;
    registerNumber: string;
    department: string;
  }>
): Promise<CampusUser> {
  const existing = await getUserProfile(fbUser.uid);
  if (existing) {
    return mapFirestoreUserToCampusUser(fbUser.uid, existing, fbUser.emailVerified);
  }

  const isBootstrapAdmin =
    fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
  const assignedRole: UserRole = isBootstrapAdmin ? 'Admin' : 'Student';
  const registerNumber =
    overrides?.registerNumber ||
    `STU2026_${fbUser.uid.slice(0, 6).toUpperCase()}`;

  const payload = {
    uid: fbUser.uid,
    fullName: overrides?.fullName || fbUser.displayName || 'Smart Campus Member',
    email: fbUser.email || '',
    registerNumber,
    department: overrides?.department || 'Computer Science & Engineering',
    year: isBootstrapAdmin ? 'Campus Administrator' : '1st Year (B.E.)',
    section: 'A',
    role: assignedRole,
    phoneNumber: '+91 98450 21490',
    profilePhoto: fbUser.photoURL || '',
    hostelName: 'Visvesvaraya Block B',
    roomNumber: 'B-214',
    busRouteId: 'route_b04',
    pickupStopName: 'Indiranagar 100ft Road Junction',
    cgpa: 8.92,
    accountStatus: 'Active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const path = `${FIRESTORE_COLLECTIONS.users}/${fbUser.uid}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.users, fbUser.uid), payload);
    if (isBootstrapAdmin) {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.admins, fbUser.uid), {
        uid: fbUser.uid,
        grantedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return mapFirestoreUserToCampusUser(fbUser.uid, payload, fbUser.emailVerified);
}

export async function loginWithGooglePopup(): Promise<CampusUser> {
  const credential = await signInWithPopup(auth, googleProvider);
  return ensureUserProfileDoc(credential.user);
}

export async function registerUser(params: {
  fullName: string;
  registerNumber: string;
  department: string;
  email: string;
  password: string;
}): Promise<{ user: CampusUser | null; verificationSent: boolean }> {
  const credential = await createUserWithEmailAndPassword(auth, params.email, params.password);
  await updateProfile(credential.user, { displayName: params.fullName });
  await sendEmailVerification(credential.user);
  return {
    user: null,
    verificationSent: true,
  };
}

export async function loginUser(email: string, password: string): Promise<CampusUser> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  if (!credential.user.emailVerified) {
    await sendEmailVerification(credential.user);
    throw new Error('EMAIL_NOT_VERIFIED');
  }
  return ensureUserProfileDoc(credential.user);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function updateUserProfile(
  uid: string,
  updates: {
    fullName: string;
    phoneNumber: string;
    hostelName?: string;
    roomNumber: string;
    pickupStopName: string;
    profilePhoto?: string;
  }
): Promise<void> {
  const path = `${FIRESTORE_COLLECTIONS.users}/${uid}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.users, uid), {
      fullName: updates.fullName.slice(0, 120),
      phoneNumber: updates.phoneNumber.slice(0, 30),
      hostelName: (updates.hostelName || 'Visvesvaraya Block B').slice(0, 80),
      roomNumber: updates.roomNumber.slice(0, 30),
      pickupStopName: updates.pickupStopName.slice(0, 120),
      ...(updates.profilePhoto ? { profilePhoto: updates.profilePhoto.slice(0, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadProfilePhoto(uid: string, file: File): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storageRef = ref(storage, `${STORAGE_PATHS.profilePhotos}/${uid}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

export async function listAllUsersForAdmin(): Promise<CampusUser[]> {
  const path = FIRESTORE_COLLECTIONS.users;
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) =>
      mapFirestoreUserToCampusUser(d.id, d.data() as Record<string, unknown>, true)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUserRoleStatus(
  targetUid: string,
  role: UserRole,
  accountStatus: AccountStatus,
  actorUid: string
): Promise<void> {
  const path = `${FIRESTORE_COLLECTIONS.users}/${targetUid}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.users, targetUid), {
      role,
      accountStatus,
      updatedAt: serverTimestamp(),
    });

    if (role === 'Admin') {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.admins, targetUid), {
        uid: targetUid,
        grantedAt: serverTimestamp(),
      });
    }

    const logId = `log_${Date.now()}`;
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.auditLogs, logId), {
      id: logId,
      actorUid,
      action: `Updated user role=${role}, status=${accountStatus}`,
      targetPath: path,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAuthChanges(
  callback: (fbUser: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}
