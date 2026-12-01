/**
 * Firebase Cloud Functions (Gen 2) for SMART CAMPUS MANAGEMENT SYSTEM
 * -------------------------------------------------------------------
 * Deploy via Firebase CLI (`firebase deploy --only functions`) on a Blaze plan.
 * Keeps privileged operations (role assignment, FCM push notifications, GPS telemetry)
 * strictly server-side.
 */

/*
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

// 1. Trigger in-app + FCM push notification when Warden reviews a Hostel Outpass
export const onOutpassReviewed = onDocumentUpdated('outpasses/{outpassId}', async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after || before.status === after.status) return;

  const notifId = `not_op_${event.params.outpassId}_${Date.now()}`;
  await db.collection('notifications').doc(notifId).set({
    id: notifId,
    recipientUid: after.studentUid,
    category: 'Hostel',
    title: `Outpass ${event.params.outpassId} ${after.status}`,
    message: `Warden Remark: ${after.wardenRemark || 'Reviewed'}`,
    relatedDocumentId: event.params.outpassId,
    targetSection: 'hostel',
    isRead: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });
});

// 2. Trusted Admin Callable to assign Faculty / Warden / TransportAdmin / PlacementOfficer roles
export const assignCampusRole = onCall(async (request) => {
  if (!request.auth || !request.auth.token.email_verified) {
    throw new HttpsError('unauthenticated', 'Verified authentication required.');
  }
  const callerUid = request.auth.uid;
  const adminSnap = await db.collection('admins').doc(callerUid).get();
  if (!adminSnap.exists) {
    throw new HttpsError('permission-denied', 'Admin privileges required.');
  }

  const { targetUid, role, accountStatus } = request.data;
  const allowedRoles = ['Student', 'Faculty', 'Warden', 'TransportAdmin', 'PlacementOfficer', 'Admin'];
  if (!allowedRoles.includes(role)) {
    throw new HttpsError('invalid-argument', 'Unsupported campus role.');
  }

  await db.collection('users').doc(targetUid).update({
    role,
    accountStatus: accountStatus || 'Active',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  if (role === 'Admin') {
    await db.collection('admins').doc(targetUid).set({
      uid: targetUid,
      grantedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  await db.collection('auditLogs').add({
    id: `log_${Date.now()}`,
    actorUid: callerUid,
    action: `Assigned role ${role} to ${targetUid}`,
    targetPath: `users/${targetUid}`,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true };
});
*/
export const CLOUD_FUNCTIONS_SPEC = {
  triggers: ['onOutpassReviewed', 'onComplaintUpdated', 'onPlacementApplicationUpdated'],
  callables: ['assignCampusRole', 'ingestBusGpsTelemetry'],
};
