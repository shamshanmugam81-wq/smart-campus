export type UserRole =
  | 'Student'
  | 'Faculty'
  | 'Warden'
  | 'TransportAdmin'
  | 'PlacementOfficer'
  | 'Admin';

export type AccountStatus = 'Active' | 'Suspended' | 'Pending';

export type NavSection =
  | 'dashboard'
  | 'academics'
  | 'hostel'
  | 'events'
  | 'placements'
  | 'notifications'
  | 'profile'
  | 'settings';

export type NotificationCategory = 'Academic' | 'Hostel' | 'Events' | 'Placement';

export interface CampusUser {
  id: string;
  studentId: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus?: AccountStatus;
  department: string;
  year: string;
  section?: string;
  semester: string;
  cgpa: number;
  avatarUrl: string;
  hostelBlock: string;
  hostelRoom: string;
  messPlan: string;
  wardenName: string;
  wardenContact: string;
  busRouteId: string;
  pickupStopName: string;
  authSource?: 'firebase' | 'demo';
  emailVerified?: boolean;
}

export interface StudyMaterial {
  id: string;
  title: string;
  type: 'PDF' | 'PPT' | 'DOC';
  size: string;
  uploadedBy: string;
  updatedAt: string;
  summary: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
  semester: string;
  facultyId: string;
  facultyName: string;
  attendedClasses: number;
  totalClasses: number;
  syllabusUnits: {
    unit: string;
    title: string;
    topics: string[];
  }[];
  materials: StudyMaterial[];
}

export interface TimetableSlot {
  id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  startTime: string;
  endTime: string;
  subjectCode: string;
  subjectName: string;
  room: string;
  faculty: string;
  type: 'Lecture' | 'Lab' | 'Tutorial';
}

export interface FacultyMember {
  id: string;
  name: string;
  designation: string;
  department: string;
  email: string;
  office: string;
  officeHours: string;
  specialization: string;
  avatarUrl?: string;
  initials: string;
}

export interface ExamNotice {
  id: string;
  title: string;
  category: 'Internal Exam' | 'Semester Exam' | 'Academic Notice';
  date: string;
  time: string;
  venue: string;
  description: string;
}

export type OutpassStatus = 'Pending' | 'Approved' | 'Rejected';

export interface OutpassRequest {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  reason: string;
  destination: string;
  departureDateTime: string;
  returnDateTime: string;
  guardianContact: string;
  status: OutpassStatus;
  submittedAt: string;
  wardenRemark?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export type ComplaintCategory = 'Food' | 'Water' | 'Electricity' | 'Room Maintenance';
export type ComplaintStatus = 'Open' | 'In Progress' | 'Resolved';

export interface HostelComplaint {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  category: ComplaintCategory;
  description: string;
  imageDataUrl?: string;
  status: ComplaintStatus;
  createdAt: string;
  resolutionNote?: string;
}

export interface BusStop {
  id: string;
  name: string;
  time: string;
  lat: number;
  lng: number;
  landmark: string;
}

export interface BusRoute {
  id: string;
  busNumber: string;
  routeName: string;
  driverName: string;
  driverPhone: string;
  vehiclePlate: string;
  capacity: number;
  occupiedSeats: number;
  stops: BusStop[];
}

export type EventCategory =
  | 'College Celebrations'
  | 'Technical Symposiums'
  | 'Hackathons'
  | 'Workshops'
  | 'Cultural Events';

export interface CampusEvent {
  id: string;
  title: string;
  category: EventCategory;
  dateISO: string;
  displayDate: string;
  time: string;
  venue: string;
  organizer: string;
  description: string;
  seatsTotal: number;
  seatsTaken: number;
  imageUrl?: string;
  registered: boolean;
  teamName?: string;
  registrationId?: string;
}

export type PlacementApplicationStatus = 'Not Applied' | 'Applied' | 'Shortlisted' | 'Interview Scheduled';

export interface PlacementOpportunity {
  id: string;
  company: string;
  monogram: string;
  role: string;
  packageCtc: string;
  location: string;
  minCgpa: number;
  eligibilityBranch: string;
  requiredSkills: string[];
  interviewDate: string;
  interviewTime: string;
  deadline: string;
  status: PlacementApplicationStatus;
  appliedAt?: string;
}

export interface TrainingSession {
  id: string;
  title: string;
  track: string;
  date: string;
  time: string;
  venue: string;
  trainer: string;
}

export interface CampusNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetSection: NavSection;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

export interface CampusState {
  currentUser: CampusUser | null;
  subjects: Subject[];
  timetable: TimetableSlot[];
  faculty: FacultyMember[];
  exams: ExamNotice[];
  outpasses: OutpassRequest[];
  complaints: HostelComplaint[];
  busRoutes: BusRoute[];
  events: CampusEvent[];
  placements: PlacementOpportunity[];
  trainingSchedule: TrainingSession[];
  notifications: CampusNotification[];
}
