import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { CAMPUS_HERO_IMAGE, DEMO_ACCOUNTS } from '../data/demoData';
import {
  loginUser,
  loginWithGooglePopup,
  registerUser,
  sendPasswordReset,
} from '../services/firebaseAuthService';
import { CampusUser, UserRole } from '../types/campus';

interface LoginViewProps {
  onLogin: (user: CampusUser, remember: boolean) => void;
  onNotify: (type: 'success' | 'info' | 'warning' | 'error', title: string, description?: string) => void;
}

const DEMO_ROLES: UserRole[] = [
  'Student',
  'Faculty',
  'Warden',
  'TransportAdmin',
  'PlacementOfficer',
  'Admin',
];

export function LoginView({ onLogin, onNotify }: LoginViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Public registration fields (strictly assigns Student role)
  const [regName, setRegName] = useState('');
  const [regId, setRegId] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDept, setRegDept] = useState('Computer Science & Engineering');
  const [regPassword, setRegPassword] = useState('');

  // Forgot password modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const user = await loginWithGooglePopup();
      onLogin(user, true);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google sign-in failed.';
      setErrorMsg(msg);
      onNotify('error', 'Firebase Google Sign-In Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleFirebaseEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter your institutional email and password.');
      return;
    }
    setLoading(true);
    try {
      const user = await loginUser(email.trim(), password);
      onLogin(user, rememberMe);
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      if (raw === 'EMAIL_NOT_VERIFIED') {
        setErrorMsg(
          'Email not verified yet. A fresh verification link was sent to your inbox—verify and sign in again.'
        );
      } else if (raw.includes('auth/operation-not-allowed')) {
        setErrorMsg(
          'Email/Password sign-in is not enabled in your Firebase Console yet. Enable it under Authentication → Sign-in method, or use Google Sign-In above.'
        );
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!regName.trim() || !regId.trim() || !regEmail.trim() || regPassword.length < 6) {
      setErrorMsg('Complete all fields with a valid email and password (min 6 characters).');
      return;
    }
    setLoading(true);
    try {
      await registerUser({
        fullName: regName.trim(),
        registerNumber: regId.trim().toUpperCase(),
        department: regDept,
        email: regEmail.trim(),
        password: regPassword,
      });
      onNotify(
        'success',
        'Verification Email Dispatched',
        'Verify your email via the link sent to your inbox, then sign in. Public registration assigns the Student role.'
      );
      setAuthMode('login');
      setEmail(regEmail.trim());
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error);
      if (raw.includes('auth/operation-not-allowed')) {
        setErrorMsg(
          'Email/Password provider is disabled in Firebase Console (Authentication → Sign-in method). Use Google Sign-In or enable Email/Password.'
        );
      } else {
        setErrorMsg(raw);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      onNotify('error', 'Invalid Email', 'Enter a valid institutional email address.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordReset(forgotEmail.trim());
      setForgotOpen(false);
      setForgotEmail('');
      onNotify('success', 'Password Reset Sent', 'Check your inbox for the Firebase password reset link.');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to send password reset.';
      onNotify('error', 'Password Reset Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoRole = (role: UserRole) => {
    const baseKey =
      role === 'Faculty'
        ? 'faculty'
        : role === 'Warden'
        ? 'warden'
        : role === 'Admin'
        ? 'admin'
        : 'student';
    const baseUser = DEMO_ACCOUNTS[baseKey].user;
    onLogin(
      {
        ...baseUser,
        role,
        authSource: 'demo',
      },
      true
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Brand & Architectural Campus Panel */}
      <div className="relative lg:w-[48%] bg-[#0A192F] text-white flex flex-col justify-between p-8 lg:p-12 overflow-hidden">
        <img
          src={CAMPUS_HERO_IMAGE}
          alt="Smart Campus Engineering Academic Courtyard"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0A192F]/95 via-[#0F274A]/85 to-[#1D4ED8]/65"
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-white">SMART CAMPUS</p>
            <p className="text-xs text-blue-200 tracking-wide">
              Management System · One App. Every Campus Need.
            </p>
          </div>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-xl">
          <p className="text-xs font-medium text-blue-200 mb-3 tracking-wide">
            Firebase-Backed Campus Portal · Academic Year 2026–2027
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight text-balance">
            Unified campus operations for students, faculty, and wardens.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-lg">
            Secured with Firebase Authentication, Cloud Firestore role-based security rules,
            and Firebase Storage for academic materials, outpasses, events, and placements.
          </p>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <p className="font-mono text-xl font-semibold text-white tabular-nums">5 Modules</p>
              <p className="mt-0.5 text-xs text-blue-200">Real-Time Firestore Sync</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-white tabular-nums">6 Roles</p>
              <p className="mt-0.5 text-xs text-blue-200">Zero-Trust RBAC Rules</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="font-mono text-xl font-semibold text-white tabular-nums">Storage</p>
              <p className="mt-0.5 text-xs text-blue-200">PDFs · Photos · Resumes</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-200/90 border-t border-white/15 pt-5">
          <span>Firebase Auth & Firestore Connected</span>
          <span>Offline Simulated Demo Available</span>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex-1 bg-slate-50 flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          {/* Primary Firebase Google Sign-In */}
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 py-2.5 px-4 text-sm font-semibold shadow-xs transition-colors disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-blue-700" />
            )}
            <span>Continue with Google (Firebase Auth)</span>
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium text-slate-400">OR EMAIL / PASSWORD</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Login / Register Switcher */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setErrorMsg('');
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setErrorMsg('');
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                authMode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Student Register
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleFirebaseEmailLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Institutional Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@smartcampus.edu"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white py-2.5 px-4 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
              >
                <span>Sign In with Email</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <p className="text-[11px] text-slate-500">
                Public registration creates a verified <span className="font-semibold text-slate-800">Student</span> account. Staff/Warden/Admin roles are assigned by an administrator.
              </p>
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Priya Nair"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-id" className="block text-xs font-semibold text-slate-700 mb-1">
                    Register Number
                  </label>
                  <input
                    id="reg-id"
                    type="text"
                    value={regId}
                    onChange={(e) => setRegId(e.target.value)}
                    placeholder="STU2026-CSE-099"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-dept" className="block text-xs font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    id="reg-dept"
                    value={regDept}
                    onChange={(e) => setRegDept(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option>Computer Science & Engineering</option>
                    <option>Electronics & Communication</option>
                    <option>Mechanical Engineering</option>
                    <option>Electrical & Electronics</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Institutional Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="priya.nair@smartcampus.edu"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reg-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white py-2.5 px-4 text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" />
                <span>Register Student Account</span>
              </button>
            </form>
          )}

          {/* Clearly Labeled Simulated Offline Demo Access */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="text-xs font-semibold text-slate-600 mb-2.5">
              SIMULATED DEMO ACCESS (Offline LocalStorage · Non-Firebase Preview)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleQuickDemoRole(role)}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/60 px-2.5 py-2 text-left transition-colors"
                >
                  <span className="block text-xs font-semibold text-slate-900 truncate">{role}</span>
                  <span className="block text-[10px] text-slate-500">Demo Mode</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-blue-700" />
                <h2 className="font-display text-base font-bold text-slate-900">Reset Password</h2>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Enter your registered institutional email to receive a Firebase password reset link.
            </p>
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <input
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="name@smartcampus.edu"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  Send Reset Email
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
