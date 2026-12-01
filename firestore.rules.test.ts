/**
 * Firestore Security Rules Verification Suite (Phase 0 TDD)
 * ---------------------------------------------------------
 * Run against Firebase Local Emulator Suite:
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Privilege Escalation on Registration',
    path: 'users/student_1',
    operation: 'create',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: {
      uid: 'student_1',
      fullName: 'Student One',
      email: 's1@smartcampus.edu',
      registerNumber: 'STU001',
      department: 'CSE',
      role: 'Admin',
      accountStatus: 'Active',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Role Tampering on Profile Update',
    path: 'users/student_1',
    operation: 'update',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { role: 'Warden', accountStatus: 'Active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow / Ghost Field Injection on Outpass',
    path: 'outpasses/op_evil',
    operation: 'create',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { id: 'op_evil', studentUid: 'student_1', wardenApprovedBypass: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. PII Snooping on Other User Profile',
    path: 'users/student_2',
    operation: 'get',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Unverified Email Spoofing Bootstrap Admin',
    path: 'admins/spoof_uid',
    operation: 'create',
    auth: { uid: 'spoof_uid', email: 'shamshanmugam81@gmail.com', email_verified: false },
    payload: { uid: 'spoof_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. ID Poisoning (>128 chars or path traversal)',
    path: 'outpasses/invalid..id',
    operation: 'create',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { id: 'invalid..id', studentUid: 'student_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Timestamp Forgery (Non-server timestamp)',
    path: 'hostelComplaints/cmp_1',
    operation: 'create',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { id: 'cmp_1', studentUid: 'student_1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Outpass Identity Spoofing',
    path: 'outpasses/op_spoof',
    operation: 'create',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { id: 'op_spoof', studentUid: 'student_2', status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Outpass Self-Approval',
    path: 'outpasses/op_1',
    operation: 'update',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { status: 'Approved' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Terminal State Re-opening on Rejected Outpass',
    path: 'outpasses/op_rejected',
    operation: 'update',
    auth: { uid: 'warden_1', email: 'w1@smartcampus.edu', email_verified: true },
    payload: { status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Student Attendance Forgery',
    path: 'attendance/att_1',
    operation: 'create',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { id: 'att_1', studentUid: 'student_1', status: 'Present' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unauthorized Bus GPS Location Injection',
    path: 'busLocations/route_b04',
    operation: 'update',
    auth: { uid: 'student_1', email: 's1@smartcampus.edu', email_verified: true },
    payload: { busId: 'route_b04', latitude: 0, longitude: 0, isSimulated: false },
    expected: 'PERMISSION_DENIED',
  },
];
