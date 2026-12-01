# SMART CAMPUS MANAGEMENT SYSTEM
**Tagline:** *One App. Every Campus Need.*

A full-stack college management dashboard powered by React, TypeScript, Tailwind CSS, Leaflet (OpenStreetMap), and Firebase (Authentication, Cloud Firestore, Firebase Storage, and hardened Security Rules).

---

## 1. Provisioned Firebase Infrastructure
This project is wired to Firebase via `firebase-applet-config.json` and `src/firebase-config.ts`:
- **Firebase Authentication**: Google Sign-In (`signInWithPopup`) enabled by default, plus Email/Password registration, email verification, and password reset workflows.
- **Cloud Firestore**: Multi-module collections (`users`, `admins`, `subjects`, `materials`, `attendance`, `academicAnnouncements`, `outpasses`, `hostelComplaints`, `busRoutes`, `busLocations`, `campusEvents`, `eventRegistrations`, `placementDrives`, `placementApplications`, `notifications`, `auditLogs`).
- **Firebase Storage**: Structured upload paths (`profilePhotos/{uid}`, `facultyPhotos/{facultyId}`, `academicMaterials/{subjectId}`, `eventPosters/{eventId}`, `complaintImages/{uid}`, `placementResumes/{uid}`).
- **Security Rules**: Deployed `firestore.rules` (linted with `@firebase/eslint-plugin-security-rules`) and `storage.rules` enforcing role-based access control, PII isolation, strict payload schema validation, and immutable audit logs.

---

## 2. Enabling Email/Password Login in Firebase Console
Google Sign-In works immediately out of the box. To also allow Email/Password registration and login:
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project (`still-choir-v40ks`).
2. Go to **Authentication → Sign-in method**.
3. Enable **Email/Password** and click **Save**.
4. New registrants receive an email verification link via `sendEmailVerification()`; verified accounts are automatically granted `Student` access on first sign-in.

---

## 3. Role-Based Access Control (RBAC)
- Public registration strictly assigns `role: "Student"` and `accountStatus: "Active"`.
- Privileged roles (`Faculty`, `Warden`, `TransportAdmin`, `PlacementOfficer`, `Admin`) can only be assigned by an existing verified Administrator via the **Settings → Admin Role Management** panel or the Cloud Function `assignCampusRole` (`functions/index.ts`).

---

## 4. Local Development & Testing
```bash
npm install
npm run dev       # Starts Vite dev server on http://localhost:3000
npm run lint      # Runs TypeScript type-checking (tsc --noEmit)
npx eslint firestore.rules  # Validates Firestore security rules
npm run build     # Builds production bundle to dist/
```

### Offline / Demo Testing Mode
On the login screen, you can also switch to **Simulated Demo Access** to evaluate all roles (`Student`, `Faculty`, `Warden`, `Admin`) using LocalStorage persistence without modifying live database records. GPS bus movement is clearly marked **SIMULATED GPS** whenever live GPS telemetry is unavailable.
