# Smart Campus Management System — Security Specification (Phase 0)

## 1. Data Invariants & Master Sources of Truth
1. **Identity & Privilege Invariant (`users/{uid}`, `admins/{uid}`)**:
   - Users may only read their own `users/{uid}` PII document (`email`, `phoneNumber`, `registerNumber`, `roomNumber`) unless the caller is an Admin (`admins/{uid}` or verified bootstrap admin).
   - Self-registration may ONLY create `users/{uid}` with `role == 'Student'` and `accountStatus == 'Active'`. Privileged roles (`Faculty`, `Warden`, `TransportAdmin`, `PlacementOfficer`, `Admin`) can only be assigned by an existing verified Admin.
   - `uid` and `createdAt` are immutable; `updatedAt` must equal `request.time`.
2. **Academic Integrity (`subjects`, `materials`, `attendance`, `academicAnnouncements`)**:
   - Only verified `Faculty` (assigned to the subject) or `Admin` may create/update attendance records or upload materials.
   - Students can read only their own `attendance` documents (`resource.data.studentUid == request.auth.uid`).
3. **Hostel Outpass & Complaint State Machine (`outpasses`, `hostelComplaints`)**:
   - Students can only create outpasses and complaints where `studentUid == request.auth.uid` and initial status is `'Pending'` (outpass) or `'Submitted'` (complaint).
   - Outpasses cannot revert once `'Approved'` or `'Rejected'` (terminal review lock, except `'Approved' -> 'Completed'` or Admin override).
4. **Transport GPS Integrity (`busRoutes`, `busLocations`)**:
   - Only `TransportAdmin` or `Admin` may update bus routes or push coordinates to `busLocations/{busId}`.
5. **Events & Placements (`campusEvents`, `eventRegistrations`, `placementDrives`, `placementApplications`)**:
   - Students may only register for events or apply for placement drives under their own `studentUid == request.auth.uid` using deterministic composite IDs (`{eventId}_{uid}` / `{driveId}_{uid}`) to enforce duplicate prevention.
6. **Notifications & Audit Logs (`notifications`, `auditLogs`)**:
   - Users can read and mark `isRead` only on notifications where `recipientUid == request.auth.uid`.
   - `auditLogs` are append-only by Admins/Staff and strictly immutable (`update` and `delete` denied).

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Privilege Escalation on Registration**: Student creates `users/{uid}` with `role: "Admin"`.
2. **Role Tampering on Update**: Student updates own `users/{uid}` changing `role: "Warden"` or `accountStatus: "Suspended"`.
3. **Shadow / Ghost Field Injection**: Creating an outpass with extra field `wardenApprovedBypass: true`.
4. **PII Snooping (`users/{otherUid}`)**: Student A calls `getDoc(doc(db, 'users', 'studentB_uid'))`.
5. **Unverified Email Spoofing**: Calling protected write with `email_verified: false` even if email string matches admin.
6. **ID Poisoning**: Creating a document with a 300-character ID or invalid characters (`../../admins`).
7. **Timestamp Forgery**: Submitting `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` (`request.time`).
8. **Outpass Identity Spoofing**: Student A creates an outpass setting `studentUid: "studentB_uid"`.
9. **Outpass Self-Approval**: Student creates outpass with `status: "Approved"` or updates own outpass `status` from `"Pending"` to `"Approved"`.
10. **Terminal State Re-opening**: Warden or Student tries to change an already `"Rejected"` outpass back to `"Pending"`.
11. **Attendance Forgery**: Student creates or edits an `attendance/{id}` record marking themselves `"Present"`.
12. **Fake Live Bus GPS Injection**: Student writes coordinates to `busLocations/route_b04`.
