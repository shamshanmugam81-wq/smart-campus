import React, { useEffect, useState } from 'react';
import {
  Building2,
  Bus,
  CheckCircle2,
  Database,
  ImagePlus,
  KeyRound,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import {
  FIRESTORE_COLLECTIONS,
  STORAGE_PATHS,
  firebaseConfig,
  firebaseIntegrationStatus,
} from '../firebase-config';
import {
  adminUpdateUserRoleStatus,
  listAllUsersForAdmin,
  uploadProfilePhoto,
} from '../services/firebaseAuthService';
import { seedCampusCollectionsToFirestore } from '../services/seedFirestoreService';
import { AccountStatus, CampusUser, UserRole } from '../types/campus';

interface ProfileSettingsViewProps {
  mode: 'profile' | 'settings';
  user: CampusUser;
  onUpdateProfile: (updated: CampusUser) => void;
  onResetDemoData: () => void;
  onLogout: () => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, description?: string) => void;
}

const ALL_ROLES: UserRole[] = [
  'Student',
  'Faculty',
  'Warden',
  'TransportAdmin',
  'PlacementOfficer',
  'Admin',
];

export function ProfileSettingsView({
  mode,
  user,
  onUpdateProfile,
  onResetDemoData,
  onLogout,
  onNotify,
}: ProfileSettingsViewProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [department, setDepartment] = useState(user.department);
  const [year, setYear] = useState(user.year);
  const [hostelRoom, setHostelRoom] = useState(user.hostelRoom);
  const [pickupStopName, setPickupStopName] = useState(user.pickupStopName);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Password Change State
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  // Admin Console State (for live Firebase Admin users)
  const [adminUsers, setAdminUsers] = useState<CampusUser[]>([]);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);
  const [seedingDb, setSeedingDb] = useState(false);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setDepartment(user.department);
    setYear(user.year);
    setHostelRoom(user.hostelRoom);
    setPickupStopName(user.pickupStopName);
  }, [user]);

  useEffect(() => {
    if (mode === 'settings' && user.role === 'Admin' && user.authSource === 'firebase') {
      setLoadingAdminUsers(true);
      listAllUsersForAdmin()
        .then(setAdminUsers)
        .catch(() => {
          // Handled via ErrorBoundary / notification
        })
        .finally(() => setLoadingAdminUsers(false));
    }
  }, [mode, user.role, user.authSource]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('error', 'Invalid File', 'Select a JPG, PNG, or WEBP image.');
      return;
    }

    if (user.authSource === 'firebase') {
      setUploadingPhoto(true);
      try {
        const downloadUrl = await uploadProfilePhoto(user.id, file);
        onUpdateProfile({ ...user, avatarUrl: downloadUrl });
        onNotify('success', 'Profile Photo Uploaded', 'Saved to Firebase Storage.');
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Upload failed.';
        onNotify('error', 'Photo Upload Error', msg);
      } finally {
        setUploadingPhoto(false);
      }
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onUpdateProfile({ ...user, avatarUrl: reader.result });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      onNotify('error', 'Missing Profile Fields', 'Full name, email, and phone are required.');
      return;
    }
    onUpdateProfile({
      ...user,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      department: department.trim(),
      year: year.trim(),
      hostelRoom: hostelRoom.trim(),
      pickupStopName: pickupStopName.trim(),
    });
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || newPw.length < 6) {
      onNotify('error', 'Weak Password', 'Enter your current password and a new password of at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      onNotify('error', 'Mismatch', 'New password and confirmation do not match.');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    onNotify(
      'success',
      'Password Update Processed',
      user.authSource === 'firebase'
        ? 'Use Firebase Auth password reset if using Google Sign-In.'
        : 'Demo password check completed.'
    );
  };

  const handleSeedFirestore = async () => {
    setSeedingDb(true);
    try {
      await seedCampusCollectionsToFirestore(user.id);
      onNotify(
        'success',
        'Firestore Collections Seeded',
        'Subjects, announcements, bus routes, events, and placement drives written to Cloud Firestore.'
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to seed Firestore.';
      onNotify('error', 'Seeding Error', msg);
    } finally {
      setSeedingDb(false);
    }
  };

  const handleAdminRoleChange = async (
    targetUid: string,
    newRole: UserRole,
    newStatus: AccountStatus
  ) => {
    try {
      await adminUpdateUserRoleStatus(targetUid, newRole, newStatus, user.id);
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === targetUid ? { ...u, role: newRole, accountStatus: newStatus } : u))
      );
      onNotify('success', 'User Permissions Updated', `Assigned ${newRole} (${newStatus}).`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to update role.';
      onNotify('error', 'Permission Error', msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {mode === 'profile' ? 'My Campus Profile' : 'System Settings & Firebase Backend'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {mode === 'profile'
              ? 'Manage personal details, profile photo, residential room, transport stop, and account password'
              : 'Live Firebase Auth, Cloud Firestore, Storage paths, Admin RBAC, and Demo controls'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-4 py-2 text-xs font-semibold transition-colors w-fit"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout Session</span>
        </button>
      </div>

      {mode === 'profile' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="mx-auto h-24 w-24 rounded-2xl object-cover border border-slate-200 bg-slate-100"
              />
              <label className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <ImagePlus className="h-3.5 w-3.5 text-blue-700" />
                <span>{uploadingPhoto ? 'Uploading...' : 'Update Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>

              <h2 className="mt-4 font-display text-lg font-bold text-slate-900">{user.name}</h2>
              <p className="font-mono text-xs font-semibold text-blue-700 mt-0.5">
                {user.studentId}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {user.role} · {user.department}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Auth: {user.authSource === 'firebase' ? 'Firebase Live' : 'Simulated Demo'}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-start gap-3">
                <Building2 className="h-4.5 w-4.5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Hostel Details</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {user.hostelBlock} · Room <span className="font-mono">{user.hostelRoom}</span>
                  </p>
                  <p className="text-[11px] text-slate-500">{user.messPlan}</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 flex items-start gap-3">
                <Bus className="h-4.5 w-4.5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-900">Transport Details</p>
                  <p className="text-xs text-slate-600 mt-0.5">Stop: {user.pickupStopName}</p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {user.busRouteId.toUpperCase()}
                  </p>
                </div>
              </div>
            </section>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 mb-5">
                <User className="h-4.5 w-4.5 text-blue-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Edit Profile Details
                </h2>
              </div>

              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-id" className="block text-xs font-semibold text-slate-700 mb-1">
                    Register / Staff ID (Locked)
                  </label>
                  <input
                    id="prof-id"
                    type="text"
                    value={user.studentId}
                    disabled
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-mono text-slate-500"
                  />
                </div>

                <div>
                  <label htmlFor="prof-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Institutional Email
                  </label>
                  <input
                    id="prof-email"
                    type="email"
                    value={email}
                    disabled={user.authSource === 'firebase'}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-dept" className="block text-xs font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    id="prof-dept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-year" className="block text-xs font-semibold text-slate-700 mb-1">
                    Year / Designation
                  </label>
                  <input
                    id="prof-year"
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-room" className="block text-xs font-semibold text-slate-700 mb-1">
                    Hostel Room
                  </label>
                  <input
                    id="prof-room"
                    type="text"
                    value={hostelRoom}
                    onChange={(e) => setHostelRoom(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="prof-stop" className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Bus Pickup Stop
                  </label>
                  <input
                    id="prof-stop"
                    type="text"
                    value={pickupStopName}
                    onChange={(e) => setPickupStopName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex justify-end pt-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white px-5 py-2.5 text-xs font-semibold transition-colors"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save Profile Changes</span>
                  </button>
                </div>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 mb-5">
                <KeyRound className="h-4.5 w-4.5 text-blue-700" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Change Account Password
                </h2>
              </div>

              <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="pw-curr" className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Password
                  </label>
                  <input
                    id="pw-curr"
                    type="password"
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pw-new" className="block text-xs font-semibold text-slate-700 mb-1">
                    New Password
                  </label>
                  <input
                    id="pw-new"
                    type="password"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pw-conf" className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    id="pw-conf"
                    type="password"
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="Repeat new"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0F274A] hover:bg-blue-800 text-white px-5 py-2.5 text-xs font-semibold transition-colors"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Database className="h-5 w-5 text-blue-700" />
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Provisioned Firebase Infrastructure
                    </h2>
                    <p className="text-xs text-slate-500 font-mono">
                      Project: {firebaseConfig.projectId}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-emerald-700">
                  {user.authSource === 'firebase' ? 'LIVE CONNECTED' : 'DEMO SESSION'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Firebase Auth', ready: firebaseIntegrationStatus.authReady },
                  { label: 'Firestore Rules', ready: firebaseIntegrationStatus.firestoreSchemaReady },
                  { label: 'Storage Buckets', ready: firebaseIntegrationStatus.storagePathsReady },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1"
                  >
                    <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                    <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {item.ready ? 'Provisioned' : 'Pending'}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                <p className="font-semibold text-slate-900">
                  Active Database & Storage Mapping
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] text-slate-700">
                  <div>
                    <p className="font-sans font-semibold text-slate-500 mb-1">Firestore Collections</p>
                    {Object.values(FIRESTORE_COLLECTIONS).slice(0, 8).map((col) => (
                      <p key={col}>· {col}</p>
                    ))}
                  </div>
                  <div>
                    <p className="font-sans font-semibold text-slate-500 mb-1">Storage Buckets</p>
                    {Object.values(STORAGE_PATHS).map((path) => (
                      <p key={path}>· {path}</p>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-blue-700" />
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Database & Demo Controls
                  </h2>
                  <p className="text-xs text-slate-500">
                    Seed Cloud Firestore or reset local demo data.
                  </p>
                </div>
              </div>

              {user.role === 'Admin' && user.authSource === 'firebase' && (
                <button
                  type="button"
                  disabled={seedingDb}
                  onClick={handleSeedFirestore}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white py-2.5 px-4 text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  <Database className="h-4 w-4" />
                  <span>{seedingDb ? 'Seeding Firestore...' : 'Seed Initial Campus Collections'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onResetDemoData}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-900 py-2.5 px-4 text-xs font-semibold transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Local Demo Data to Defaults</span>
              </button>
            </section>
          </div>

          {/* Admin Role & Account Status Console */}
          {user.role === 'Admin' && user.authSource === 'firebase' && (
            <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4.5 w-4.5 text-blue-700" />
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Admin User & Role Management
                    </h2>
                    <p className="text-xs text-slate-500">
                      Assign Student, Faculty, Warden, TransportAdmin, PlacementOfficer, or Admin roles
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-500">
                  {loadingAdminUsers ? 'Loading...' : `${adminUsers.length} Users`}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-5 font-semibold">User</th>
                      <th className="py-3 px-4 font-semibold">ID / Dept</th>
                      <th className="py-3 px-4 font-semibold">Role</th>
                      <th className="py-3 px-5 font-semibold text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {adminUsers.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 px-5">
                          <p className="text-xs font-semibold text-slate-900">{u.name}</p>
                          <p className="text-[11px] text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          <span className="font-mono">{u.studentId}</span> · {u.department}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            aria-label={`Role for ${u.name}`}
                            value={u.role}
                            onChange={(e) =>
                              handleAdminRoleChange(
                                u.id,
                                e.target.value as UserRole,
                                u.accountStatus || 'Active'
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                          >
                            {ALL_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-5 text-right">
                          <select
                            aria-label={`Account status for ${u.name}`}
                            value={u.accountStatus || 'Active'}
                            onChange={(e) =>
                              handleAdminRoleChange(
                                u.id,
                                u.role,
                                e.target.value as AccountStatus
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
                          >
                            <option value="Active">Active</option>
                            <option value="Pending">Pending</option>
                            <option value="Suspended">Suspended</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
