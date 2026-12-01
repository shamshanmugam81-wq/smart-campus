import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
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
import { CampusNotification, NavSection, NotificationCategory } from '../types/campus';

export async function getNotifications(recipientUid: string): Promise<CampusNotification[]> {
  const path = FIRESTORE_COLLECTIONS.notifications;
  try {
    const q = query(
      collection(db, path),
      where('recipientUid', '==', recipientUid),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        category: (data.category as NotificationCategory) || 'Academic',
        title: String(data.title || ''),
        message: String(data.message || ''),
        timestamp: data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : 'Just now',
        read: Boolean(data.isRead),
        targetSection: (data.targetSection as NavSection) || 'notifications',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeNotifications(
  recipientUid: string,
  onData: (items: CampusNotification[]) => void
): () => void {
  const path = FIRESTORE_COLLECTIONS.notifications;
  const q = query(
    collection(db, path),
    where('recipientUid', '==', recipientUid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CampusNotification[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          category: (data.category as NotificationCategory) || 'Academic',
          title: String(data.title || ''),
          message: String(data.message || ''),
          timestamp: data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : 'Just now',
          read: Boolean(data.isRead),
          targetSection: (data.targetSection as NavSection) || 'notifications',
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createNotification(params: {
  recipientUid: string;
  category: NotificationCategory;
  title: string;
  message: string;
  targetSection: NavSection;
  relatedDocumentId?: string;
}): Promise<string> {
  const id = `not_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `${FIRESTORE_COLLECTIONS.notifications}/${id}`;
  try {
    await setDoc(doc(db, FIRESTORE_COLLECTIONS.notifications, id), {
      id,
      recipientUid: params.recipientUid,
      category: params.category,
      title: params.title.slice(0, 180),
      message: params.message.slice(0, 600),
      relatedDocumentId: params.relatedDocumentId || '',
      targetSection: params.targetSection,
      isRead: false,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const path = `${FIRESTORE_COLLECTIONS.notifications}/${notificationId}`;
  try {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.notifications, notificationId), {
      isRead: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(notificationIds: string[]): Promise<void> {
  if (notificationIds.length === 0) return;
  const path = FIRESTORE_COLLECTIONS.notifications;
  try {
    const batch = writeBatch(db);
    notificationIds.forEach((id) => {
      batch.update(doc(db, FIRESTORE_COLLECTIONS.notifications, id), { isRead: true });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function clearUserNotifications(notificationIds: string[]): Promise<void> {
  if (notificationIds.length === 0) return;
  const path = FIRESTORE_COLLECTIONS.notifications;
  try {
    await Promise.all(
      notificationIds.map((id) => deleteDoc(doc(db, FIRESTORE_COLLECTIONS.notifications, id)))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
