import { INITIAL_DEMO_STATE } from '../data/demoData';
import { CampusState, CampusUser } from '../types/campus';

const STORAGE_KEY = 'smart_campus_ms_state_v1';

export function loadCampusState(): CampusState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DEMO_STATE));
      return INITIAL_DEMO_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<CampusState>;
    const mergedNotifications = Array.isArray(parsed.notifications)
      ? parsed.notifications.filter(
          (n) => (n.category as string) !== 'Transport' && (n.targetSection as string) !== 'transport'
        )
      : INITIAL_DEMO_STATE.notifications;
    return {
      ...INITIAL_DEMO_STATE,
      ...parsed,
      notifications: mergedNotifications,
    };
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

export function saveCampusState(state: CampusState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota warnings in private browsing
  }
}

export function resetCampusState(keepUser: CampusUser | null = null): CampusState {
  const fresh: CampusState = {
    ...INITIAL_DEMO_STATE,
    currentUser: keepUser,
  };
  saveCampusState(fresh);
  return fresh;
}

/**
 * Generates a real downloadable text/syllabus or calendar file client-side
 * so every download button performs a genuine browser download action.
 */
export function triggerSampleMaterialDownload(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
