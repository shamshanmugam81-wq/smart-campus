import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { INITIAL_DEMO_STATE } from '../data/demoData';
import {
  FIRESTORE_COLLECTIONS,
  OperationType,
  db,
  handleFirestoreError,
} from '../firebase-config';

/**
 * Seeds initial campus catalog documents (subjects, announcements, busRoutes,
 * campusEvents, placementDrives) into Cloud Firestore for an Admin user.
 */
export async function seedCampusCollectionsToFirestore(actorUid: string): Promise<void> {
  try {
    // 1. Seed Subjects
    for (const sub of INITIAL_DEMO_STATE.subjects) {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.subjects, sub.id), {
        id: sub.id,
        code: sub.code,
        name: sub.name,
        credits: sub.credits,
        semester: sub.semester,
        departmentId: 'dept_cse',
        facultyUid: sub.facultyId,
        facultyName: sub.facultyName,
        syllabusUnits: sub.syllabusUnits,
        updatedAt: serverTimestamp(),
      });
    }

    // 2. Seed Academic Announcements
    for (const ex of INITIAL_DEMO_STATE.exams) {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.academicAnnouncements, ex.id), {
        id: ex.id,
        title: ex.title,
        category: ex.category,
        date: ex.date,
        time: ex.time,
        venue: ex.venue,
        description: ex.description,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
      });
    }

    // 3. Seed Bus Routes & Simulated Initial Bus Locations
    for (const route of INITIAL_DEMO_STATE.busRoutes) {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.busRoutes, route.id), {
        id: route.id,
        busNumber: route.busNumber,
        routeName: route.routeName,
        driverName: route.driverName,
        driverPhone: route.driverPhone,
        vehiclePlate: route.vehiclePlate,
        capacity: route.capacity,
        occupiedSeats: route.occupiedSeats,
        stops: route.stops,
        updatedAt: serverTimestamp(),
      });

      const firstStop = route.stops[0];
      if (firstStop) {
        await setDoc(doc(db, FIRESTORE_COLLECTIONS.busLocations, route.id), {
          busId: route.id,
          latitude: firstStop.lat,
          longitude: firstStop.lng,
          speed: 32,
          heading: 140,
          isSimulated: true,
          updatedByUid: actorUid,
          updatedAt: serverTimestamp(),
        });
      }
    }

    // 4. Seed Campus Events
    for (const ev of INITIAL_DEMO_STATE.events) {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.campusEvents, ev.id), {
        id: ev.id,
        title: ev.title,
        description: ev.description,
        category: ev.category,
        dateISO: ev.dateISO,
        displayDate: ev.displayDate,
        time: ev.time,
        venue: ev.venue,
        organizer: ev.organizer,
        seatsTotal: ev.seatsTotal,
        seatsTaken: ev.seatsTaken,
        status: 'Registration Open',
        createdAt: serverTimestamp(),
      });
    }

    // 5. Seed Placement Drives
    for (const plc of INITIAL_DEMO_STATE.placements) {
      await setDoc(doc(db, FIRESTORE_COLLECTIONS.placementDrives, plc.id), {
        id: plc.id,
        company: plc.company,
        monogram: plc.monogram,
        role: plc.role,
        packageCtc: plc.packageCtc,
        location: plc.location,
        minCgpa: plc.minCgpa,
        eligibilityBranch: plc.eligibilityBranch,
        requiredSkills: plc.requiredSkills,
        interviewDate: plc.interviewDate,
        interviewTime: plc.interviewTime,
        deadline: plc.deadline,
        status: 'Open',
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedCampusCollections');
  }
}
