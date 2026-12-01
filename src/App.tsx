import { useEffect, useState } from 'react';
import { AcademicsView } from './components/AcademicsView';
import { DashboardView } from './components/DashboardView';
import { EventsView } from './components/EventsView';
import { HostelView } from './components/HostelView';
import { LoginView } from './components/LoginView';
import { NotificationsView } from './components/NotificationsView';
import { PlacementsView } from './components/PlacementsView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { getAcademicDashboard, markAttendance } from './services/academicService';
import { getCampusEvents, registerForEvent, subscribeUserEventRegistrations } from './services/eventsService';
import {
  getUserProfile,
  logoutUser,
  mapFirestoreUserToCampusUser,
  subscribeAuthChanges,
  updateUserProfile,
} from './services/firebaseAuthService';
import {
  reviewOutpassRequest,
  submitHostelComplaint,
  submitOutpassRequest,
  subscribeComplaints,
  subscribeOutpasses,
  updateComplaintStatus as updateFirestoreComplaintStatus,
} from './services/hostelService';
import {
  clearUserNotifications,
  createNotification,
  markAllNotificationsRead as markAllFirestoreNotificationsRead,
  markNotificationAsRead,
  subscribeNotifications,
} from './services/notificationService';
import {
  getPlacementDrives,
  submitPlacementApplication,
  subscribeStudentPlacementApplications,
} from './services/placementService';
import {
  loadCampusState,
  resetCampusState,
  saveCampusState,
} from './services/storageService';
import {
  CampusNotification,
  CampusState,
  CampusUser,
  ComplaintStatus,
  HostelComplaint,
  NavSection,
  OutpassRequest,
  ToastMessage,
} from './types/campus';

export default function App() {
  const [state, setState] = useState<CampusState>(() => loadCampusState());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sectionSearchHint, setSectionSearchHint] = useState<string>('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist demo state to LocalStorage
  useEffect(() => {
    saveCampusState(state);
  }, [state]);

  // Listen to Firebase Auth state changes (only attaches Firestore listeners when signed in)
  useEffect(() => {
    const unsubscribe = subscribeAuthChanges(async (fbUser) => {
      if (!fbUser || !fbUser.emailVerified) return;
      try {
        const profile = await getUserProfile(fbUser.uid);
        if (profile) {
          const mapped = mapFirestoreUserToCampusUser(
            fbUser.uid,
            profile,
            fbUser.emailVerified
          );
          setState((prev) => ({
            ...prev,
            currentUser: mapped,
          }));
        }
      } catch {
        // Profile fetch handled by ErrorBoundary/Toast if needed
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore subscriptions when authenticated via Firebase
  useEffect(() => {
    const user = state.currentUser;
    if (!user || user.authSource !== 'firebase') return;

    const unsubOutpasses = subscribeOutpasses(user.id, user.role, (outpasses) => {
      setState((prev) => ({
        ...prev,
        outpasses: outpasses.length > 0 ? outpasses : prev.outpasses,
      }));
    });

    const unsubComplaints = subscribeComplaints(user.id, user.role, (complaints) => {
      setState((prev) => ({
        ...prev,
        complaints: complaints.length > 0 ? complaints : prev.complaints,
      }));
    });

    const unsubNotifs = subscribeNotifications(user.id, (notifications) => {
      setState((prev) => ({
        ...prev,
        notifications,
      }));
    });

    const unsubEventRegs = subscribeUserEventRegistrations(user.id, (regsMap) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((ev) =>
          regsMap[ev.id]
            ? {
                ...ev,
                registered: true,
                registrationId: regsMap[ev.id].id,
                teamName: regsMap[ev.id].teamName,
              }
            : ev
        ),
      }));
    });

    const unsubPlacementApps = subscribeStudentPlacementApplications(user.id, (statusMap) => {
      setState((prev) => ({
        ...prev,
        placements: prev.placements.map((p) =>
          statusMap[p.id]
            ? {
                ...p,
                status: statusMap[p.id].status,
                appliedAt: statusMap[p.id].appliedAt,
              }
            : p
        ),
      }));
    });

    // Hydrate catalog collections if seeded in Firestore
    Promise.all([
      getCampusEvents(),
      getPlacementDrives(),
      getAcademicDashboard(),
    ])
      .then(([fbEvents, fbDrives, fbAcademics]) => {
        setState((prev) => ({
          ...prev,
          events: fbEvents.length > 0 ? fbEvents : prev.events,
          placements: fbDrives.length > 0 ? fbDrives : prev.placements,
          exams:
            fbAcademics.announcements.length > 0
              ? fbAcademics.announcements
              : prev.exams,
        }));
      })
      .catch(() => {
        // Fallback to demo catalog until Admin seeds Firestore
      });

    return () => {
      unsubOutpasses();
      unsubComplaints();
      unsubNotifs();
      unsubEventRegs();
      unsubPlacementApps();
    };
  }, [state.currentUser?.id, state.currentUser?.authSource, state.currentUser?.role]);

  const addToast = (
    type: ToastMessage['type'],
    title: string,
    description?: string
  ) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, description }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushNotification = async (
    category: CampusNotification['category'],
    title: string,
    message: string,
    targetSection: NavSection,
    relatedDocumentId?: string
  ) => {
    if (state.currentUser?.authSource === 'firebase') {
      try {
        await createNotification({
          recipientUid: state.currentUser.id,
          category,
          title,
          message,
          targetSection,
          relatedDocumentId,
        });
        return;
      } catch {
        // Fall through to local toast
      }
    }

    const newNotif: CampusNotification = {
      id: `not_${Date.now()}`,
      category,
      title,
      message,
      timestamp: 'Just now',
      read: false,
      targetSection,
    };
    setState((prev) => ({
      ...prev,
      notifications: [newNotif, ...prev.notifications],
    }));
  };

  const handleLogin = (user: CampusUser, _remember: boolean) => {
    setState((prev) => ({
      ...prev,
      currentUser: user,
    }));
    setActiveSection('dashboard');
    addToast(
      'success',
      `Signed in as ${user.name}`,
      user.authSource === 'firebase'
        ? `Authenticated via Firebase (${user.role})`
        : `Simulated ${user.role} session active · LocalStorage mode`
    );
  };

  const handleLogout = async () => {
    if (state.currentUser?.authSource === 'firebase') {
      await logoutUser();
    }
    setState((prev) => ({
      ...prev,
      currentUser: null,
    }));
    setActiveSection('dashboard');
    setMobileMenuOpen(false);
    addToast('info', 'Logged Out', 'Your campus session has been closed.');
  };

  const handleNavigate = (section: NavSection, searchHint = '') => {
    const validSections: NavSection[] = [
      'dashboard',
      'academics',
      'hostel',
      'events',
      'placements',
      'notifications',
      'profile',
      'settings',
    ];
    setActiveSection(validSections.includes(section) ? section : 'dashboard');
    setSectionSearchHint(searchHint);
  };

  const handleMarkAttendanceDemo = async (subjectId: string, skipFirestore = false) => {
    if (
      !skipFirestore &&
      state.currentUser?.authSource === 'firebase' &&
      (state.currentUser.role === 'Faculty' || state.currentUser.role === 'Admin')
    ) {
      try {
        await markAttendance({
          studentUid: state.currentUser.id,
          subjectId,
          facultyUid: state.currentUser.id,
          date: new Date().toISOString().slice(0, 10),
          status: 'Present',
          period: 'Period 1',
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to record attendance.';
        addToast('error', 'Attendance Write Error', msg);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub) =>
        sub.id === subjectId
          ? {
              ...sub,
              attendedClasses: sub.attendedClasses + 1,
              totalClasses: sub.totalClasses + 1,
            }
          : sub
      ),
    }));
    addToast('success', 'Attendance Recorded', 'Subject attendance count incremented.');
  };

  const handleSubmitOutpass = async (
    req: Omit<OutpassRequest, 'id' | 'status' | 'submittedAt'>
  ) => {
    const user = state.currentUser;
    if (!user) return;

    if (user.authSource === 'firebase') {
      try {
        const id = await submitOutpassRequest({
          studentUid: user.id,
          studentName: req.studentName,
          registerNumber: req.studentId,
          hostelId: user.hostelBlock || 'Visvesvaraya_Block_B',
          roomNumber: req.roomNumber,
          reason: req.reason,
          destination: req.destination,
          departureDateTime: req.departureDateTime,
          returnDateTime: req.returnDateTime,
          guardianContact: req.guardianContact,
        });
        await pushNotification(
          'Hostel',
          `Outpass ${id} Submitted`,
          `Request to ${req.destination} sent for Warden approval.`,
          'hostel',
          id
        );
        addToast('success', 'Outpass Saved to Firestore', `${id} queued for Warden review.`);
        return;
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to submit outpass.';
        addToast('error', 'Firestore Error', msg);
        return;
      }
    }

    const newOutpass: OutpassRequest = {
      ...req,
      id: `OP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Pending',
      submittedAt: 'Dec 01, 2026 · Just now',
    };
    setState((prev) => ({
      ...prev,
      outpasses: [newOutpass, ...prev.outpasses],
    }));
    void pushNotification(
      'Hostel',
      `Outpass ${newOutpass.id} Submitted`,
      `Request to ${newOutpass.destination} sent for Warden approval.`,
      'hostel'
    );
    addToast('success', 'Digital Outpass Submitted', `${newOutpass.id} queued for Warden review.`);
  };

  const handleReviewOutpass = async (
    id: string,
    decision: 'Approved' | 'Rejected',
    remark: string
  ) => {
    const user = state.currentUser;
    if (user?.authSource === 'firebase') {
      try {
        await reviewOutpassRequest({
          outpassId: id,
          decision,
          wardenUid: user.id,
          remark,
        });
        addToast(decision === 'Approved' ? 'success' : 'warning', `Outpass ${decision}`, id);
        return;
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Only Wardens/Admins can review outpasses.';
        addToast('error', 'Permission Denied', msg);
        return;
      }
    }

    const reviewer = user?.name || 'Mr. Raghavendra Rao';
    setState((prev) => ({
      ...prev,
      outpasses: prev.outpasses.map((op) =>
        op.id === id
          ? {
              ...op,
              status: decision,
              wardenRemark: remark,
              reviewedBy: reviewer,
              reviewedAt: 'Dec 01, 2026 · Just now',
            }
          : op
      ),
    }));
    void pushNotification(
      'Hostel',
      `Outpass ${id} ${decision}`,
      `Reviewed by ${reviewer}: ${remark}`,
      'hostel'
    );
    addToast(
      decision === 'Approved' ? 'success' : 'warning',
      `Outpass ${decision}`,
      `${id} status updated on student timeline.`
    );
  };

  const handleSubmitComplaint = async (
    comp: Omit<HostelComplaint, 'id' | 'status' | 'createdAt'>,
    imageFile?: File
  ) => {
    const user = state.currentUser;
    if (!user) return;

    if (user.authSource === 'firebase') {
      try {
        const id = await submitHostelComplaint({
          studentUid: user.id,
          studentName: comp.studentName,
          hostelId: user.hostelBlock || 'Visvesvaraya_Block_B',
          roomNumber: comp.roomNumber,
          category: comp.category,
          description: comp.description,
          imageFile,
        });
        await pushNotification(
          'Hostel',
          `Complaint ${id} Logged`,
          `${comp.category} issue in Room ${comp.roomNumber} saved.`,
          'hostel',
          id
        );
        addToast('success', 'Complaint Saved to Firestore', `${id} (${comp.category}) logged.`);
        return;
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to submit complaint.';
        addToast('error', 'Complaint Error', msg);
        return;
      }
    }

    const newComplaint: HostelComplaint = {
      ...comp,
      id: `CMP-${Math.floor(500 + Math.random() * 499)}`,
      status: 'Open',
      createdAt: 'Dec 01, 2026 · Just now',
      resolutionNote: 'Logged with Hostel Maintenance Desk · Awaiting technician assignment.',
    };
    setState((prev) => ({
      ...prev,
      complaints: [newComplaint, ...prev.complaints],
    }));
    void pushNotification(
      'Hostel',
      `Complaint ${newComplaint.id} Logged`,
      `${newComplaint.category} issue in Room ${newComplaint.roomNumber} submitted.`,
      'hostel'
    );
    addToast('success', 'Complaint Ticket Logged', `${newComplaint.id} (${newComplaint.category}) saved.`);
  };

  const handleUpdateComplaintStatus = async (id: string, status: ComplaintStatus) => {
    const user = state.currentUser;
    if (user?.authSource === 'firebase') {
      try {
        await updateFirestoreComplaintStatus({
          complaintId: id,
          status: status === 'Open' ? 'Submitted' : status,
          resolutionNote: `Updated to ${status} by ${user.name}.`,
        });
        addToast('info', `Complaint ${id} Updated`, `Status changed to ${status}.`);
        return;
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Warden/Admin access required.';
        addToast('error', 'Permission Denied', msg);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) =>
        c.id === id
          ? {
              ...c,
              status,
              resolutionNote:
                status === 'Resolved'
                  ? 'Marked resolved by Hostel Maintenance Team.'
                  : status === 'In Progress'
                  ? 'Technician assigned · Inspection in progress.'
                  : 'Reopened for hostel maintenance inspection.',
            }
          : c
      ),
    }));
    addToast('info', `Complaint ${id} Updated`, `Status changed to ${status}.`);
  };

  const handleRegisterEvent = async (eventId: string, teamName: string) => {
    const user = state.currentUser;
    if (!user) return;

    if (user.authSource === 'firebase') {
      try {
        const regId = await registerForEvent({
          eventId,
          studentUid: user.id,
          studentName: user.name,
          teamName,
        });
        await pushNotification(
          'Events',
          'Event Registration Confirmed',
          `Confirmed pass ${regId} (${teamName}).`,
          'events',
          eventId
        );
        addToast('success', 'Event Registration Confirmed', `Pass ${regId} saved to Firestore.`);
        return;
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to register.';
        addToast('error', 'Registration Error', msg);
        return;
      }
    }

    const regId = `REG-${Math.floor(100 + Math.random() * 899)}`;
    let eventTitle = 'Campus Event';
    setState((prev) => ({
      ...prev,
      events: prev.events.map((ev) => {
        if (ev.id === eventId) {
          eventTitle = ev.title;
          return {
            ...ev,
            registered: true,
            teamName,
            registrationId: regId,
            seatsTaken: Math.min(ev.seatsTotal, ev.seatsTaken + 1),
          };
        }
        return ev;
      }),
    }));
    void pushNotification(
      'Events',
      `Registered: ${eventTitle}`,
      `Confirmed pass ${regId} (${teamName}).`,
      'events'
    );
    addToast('success', 'Event Registration Confirmed', `Pass ${regId} issued for ${teamName}.`);
  };

  const handleApplyPlacement = async (placementId: string) => {
    const user = state.currentUser;
    if (!user) return;

    if (user.authSource === 'firebase') {
      try {
        await submitPlacementApplication({
          driveId: placementId,
          studentUid: user.id,
          studentName: user.name,
          cgpa: user.cgpa || 8.92,
          resumeUrl: `https://portfolio.smartcampus.edu/${user.studentId}.pdf`,
        });
        addToast('success', 'Placement Application Submitted', 'Saved to Cloud Firestore.');
        return;
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to apply.';
        addToast('error', 'Application Error', msg);
        return;
      }
    }

    let companyName = '';
    setState((prev) => ({
      ...prev,
      placements: prev.placements.map((p) => {
        if (p.id === placementId) {
          companyName = p.company;
          return {
            ...p,
            status: 'Applied',
            appliedAt: 'Dec 01, 2026',
          };
        }
        return p;
      }),
    }));
    void pushNotification(
      'Placement',
      `Application Submitted: ${companyName}`,
      `Your profile and resume have been forwarded to ${companyName} campus recruiting.`,
      'placements'
    );
    addToast('success', `Applied to ${companyName}`, 'Application status updated to Applied.');
  };

  const handleMarkNotificationRead = async (id: string) => {
    if (state.currentUser?.authSource === 'firebase') {
      await markNotificationAsRead(id);
      return;
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const handleMarkAllRead = async () => {
    if (state.currentUser?.authSource === 'firebase') {
      const unreadIds = state.notifications.filter((n) => !n.read).map((n) => n.id);
      await markAllFirestoreNotificationsRead(unreadIds);
      addToast('info', 'All Notifications Read', 'Unread badge cleared.');
      return;
    }
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    addToast('info', 'All Notifications Read', 'Unread badge cleared.');
  };

  const handleClearNotifications = async () => {
    if (state.currentUser?.authSource === 'firebase') {
      await clearUserNotifications(state.notifications.map((n) => n.id));
      addToast('info', 'Notifications Cleared', 'Firestore notifications cleared.');
      return;
    }
    setState((prev) => ({
      ...prev,
      notifications: [],
    }));
    addToast('info', 'Notifications Cleared', 'Notification history emptied.');
  };

  const handleUpdateProfile = async (updated: CampusUser) => {
    if (updated.authSource === 'firebase') {
      try {
        await updateUserProfile(updated.id, {
          fullName: updated.name,
          phoneNumber: updated.phone,
          hostelName: updated.hostelBlock,
          roomNumber: updated.hostelRoom,
          pickupStopName: updated.pickupStopName,
          profilePhoto: updated.avatarUrl,
        });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to save profile.';
        addToast('error', 'Profile Update Error', msg);
        return;
      }
    }

    setState((prev) => ({
      ...prev,
      currentUser: updated,
    }));
    addToast('success', 'Profile Saved', 'Your campus profile changes have been persisted.');
  };

  const handleResetDemoData = () => {
    const fresh = resetCampusState(state.currentUser);
    setState(fresh);
    addToast('info', 'Demo Data Reset', 'All local demo modules restored to defaults.');
  };

  if (!state.currentUser) {
    return (
      <>
        <LoginView onLogin={handleLogin} onNotify={addToast} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => handleNavigate(sec, '')}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((p) => !p)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unreadNotifications={unreadCount}
        user={state.currentUser}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          user={state.currentUser}
          state={state}
          unreadCount={unreadCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={handleNavigate}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              user={state.currentUser}
              state={state}
              onNavigate={(sec) => handleNavigate(sec, '')}
            />
          )}

          {activeSection === 'academics' && (
            <AcademicsView
              user={state.currentUser}
              state={state}
              initialQuery={sectionSearchHint}
              onMarkAttendanceDemo={handleMarkAttendanceDemo}
              onNotify={addToast}
            />
          )}

          {activeSection === 'hostel' && (
            <HostelView
              user={state.currentUser}
              state={state}
              onSubmitOutpass={handleSubmitOutpass}
              onReviewOutpass={handleReviewOutpass}
              onSubmitComplaint={handleSubmitComplaint}
              onUpdateComplaintStatus={handleUpdateComplaintStatus}
              onNotify={addToast}
            />
          )}

          {activeSection === 'events' && (
            <EventsView
              state={state}
              initialQuery={sectionSearchHint}
              onRegisterEvent={handleRegisterEvent}
              onNotify={addToast}
            />
          )}

          {activeSection === 'placements' && (
            <PlacementsView
              user={state.currentUser}
              state={state}
              initialQuery={sectionSearchHint}
              onApplyPlacement={handleApplyPlacement}
              onNotify={addToast}
            />
          )}

          {activeSection === 'notifications' && (
            <NotificationsView
              notifications={state.notifications}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllRead}
              onClearAll={handleClearNotifications}
              onNavigate={(sec) => handleNavigate(sec, '')}
            />
          )}

          {(activeSection === 'profile' || activeSection === 'settings') && (
            <ProfileSettingsView
              mode={activeSection}
              user={state.currentUser}
              onUpdateProfile={handleUpdateProfile}
              onResetDemoData={handleResetDemoData}
              onLogout={handleLogout}
              onNotify={addToast}
            />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
