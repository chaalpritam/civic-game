import { ACHIEVEMENT_IDS, parseProgress, type ProgressSnapshot } from "@civic/shared";
import { cleanupId, useCleanup } from "../missions/cleanup";
import { useProgress } from "./progress";

/** Snapshot the saveable game state, and restore it. */

export function captureProgress(): ProgressSnapshot {
  const p = useProgress.getState();
  const c = useCleanup.getState();
  return {
    schema: 1,
    xp: p.xp,
    missions: p.missions,
    world: p.world,
    stats: p.stats,
    achievements: p.achievements,
    appearance: p.appearance,
    cleanup: { mission: c.mission, collected: c.collected, carried: c.carried, sorted: c.sorted, mistakes: c.mistakes },
  };
}

let applying = false;

/** True while applyProgress is writing, so autosave can ignore its own changes. */
export function isApplying() {
  return applying;
}

export function applyProgress(s: ProgressSnapshot) {
  applying = true;
  try {
    useProgress.setState({
      xp: s.xp,
      missions: s.missions,
      world: s.world,
      stats: s.stats,
      achievements: s.achievements,
      appearance: s.appearance,
    });
    // A clean-up saved on another street doesn't apply to this place's.
    const here = cleanupId();
    useCleanup.setState(here && s.cleanup.mission !== here ? { mission: here, collected: [], carried: [], sorted: 0, mistakes: 0 } : { ...s.cleanup });
  } finally {
    applying = false;
  }
}

/** Run fn whenever saveable state changes (not when applyProgress restores it). */
export function onProgressChange(fn: () => void): () => void {
  const handler = () => {
    if (!applying) fn();
  };
  const a = useProgress.subscribe(handler);
  const b = useCleanup.subscribe(handler);
  return () => {
    a();
    b();
  };
}

// ---- Guest saves (this device only) -------------------------------------

const GUEST_KEY = "civic-progress-v1";

export function loadGuestProgress(): ProgressSnapshot | null {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    return raw ? parseProgress(JSON.parse(raw), ACHIEVEMENT_IDS) : null;
  } catch {
    return null;
  }
}

export function saveGuestProgress(s: ProgressSnapshot) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(s));
  } catch {
    // Storage full or disabled: progress just won't persist on this device.
  }
}

export function clearGuestProgress() {
  localStorage.removeItem(GUEST_KEY);
}
