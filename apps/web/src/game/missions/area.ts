import { create } from "zustand";
import type { AreaMissions } from "@civic/shared";

/**
 * The missions of the place being played, generated from its map data when
 * it loads. Mission modules and the world components that show them read
 * from here; nothing is offered until a place has loaded.
 */

export const NO_MISSIONS: AreaMissions = { cleanup: null, footpaths: null, crossings: null };

export const useAreaMissions = create<{ missions: AreaMissions }>()(() => ({ missions: NO_MISSIONS }));

export const areaMissions = () => useAreaMissions.getState().missions;

/** Subscribers run whenever a new place's missions arrive (see the mission modules). */
const listeners = new Set<(m: AreaMissions) => void>();
export function onAreaMissions(listener: (m: AreaMissions) => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAreaMissions(missions: AreaMissions) {
  useAreaMissions.setState({ missions });
  for (const l of listeners) l(missions);
}
