import { create } from "zustand";
import { CLEAR_FOOTPATHS, type MissionStatus } from "@civic/shared";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";

/**
 * Clear the footpaths: Eri Karai Market's footpaths are blocked by crates,
 * rubble and parked two-wheelers, pushing people onto the road. Selvi, who
 * runs a flower stall, asks the player to clear them. A solo mission; only
 * its completion is saved (cleared items come back if you leave halfway).
 */

export const FOOTPATH_ID = CLEAR_FOOTPATHS.id;
export const FOOTPATH_TITLE = CLEAR_FOOTPATHS.title;
const ITEM_XP = 8;

export type ObstructionKind = "crates" | "rubble" | "scooter" | "cart";

export interface Obstruction {
  id: string;
  kind: ObstructionKind;
  x: number;
  z: number;
  /** Rotation about y. */
  rot: number;
}

const LABEL: Record<ObstructionKind, string> = {
  crates: "Stack the crates back at the stall",
  rubble: "Clear the rubble",
  scooter: "Wheel the scooter off the footpath",
  cart: "Move the handcart",
};
export const obstructionLabel = (o: Obstruction) => LABEL[o.kind];

/** On the market block's footpaths (block centre 100, 0; footpath centres ±18.5 from it). */
export const OBSTRUCTIONS: readonly Obstruction[] = [
  { id: "o1", kind: "crates", x: 88, z: 18.5, rot: 0.2 },
  { id: "o2", kind: "scooter", x: 96.5, z: 18.6, rot: Math.PI / 2 },
  { id: "o3", kind: "rubble", x: 103.5, z: 18.4, rot: 0 },
  { id: "o4", kind: "cart", x: 86, z: -18.5, rot: Math.PI / 2 },
  { id: "o5", kind: "crates", x: 97, z: -18.4, rot: -0.3 },
  { id: "o6", kind: "scooter", x: 112, z: -18.6, rot: -Math.PI / 2 },
  { id: "o7", kind: "rubble", x: 81.5, z: -5, rot: 0.8 },
  { id: "o8", kind: "crates", x: 81.6, z: 4, rot: 1.1 },
  { id: "o9", kind: "cart", x: 118.5, z: -9, rot: 0 },
  { id: "o10", kind: "scooter", x: 118.4, z: 6, rot: Math.PI },
];

/** Selvi's flower stall, on the market's west footpath. */
export const SELVI = { x: 82.2, z: 12.5, rot: -Math.PI / 2 };

export const useFootpaths = create<{ cleared: string[] }>()(() => ({ cleared: [] }));

export function footpathStatus(): MissionStatus {
  return useProgress.getState().missions[FOOTPATH_ID] ?? "available";
}

export function startFootpaths() {
  useProgress.getState().setMission(FOOTPATH_ID, "active");
  useFootpaths.setState({ cleared: [] });
  useGame.getState().showBanner({ kicker: "New mission", title: FOOTPATH_TITLE, detail: CLEAR_FOOTPATHS.summary });
}

export function clearObstruction(id: string) {
  if (footpathStatus() !== "active") return;
  const { cleared } = useFootpaths.getState();
  if (cleared.includes(id)) return;
  const next = [...cleared, id];
  useFootpaths.setState({ cleared: next });
  const progress = useProgress.getState();
  progress.addStat("obstructionsCleared");
  progress.addXp(ITEM_XP, "Cleared a footpath");

  if (next.length === OBSTRUCTIONS.length) {
    progress.setMission(FOOTPATH_ID, "complete");
    progress.setWorld({ footpathsClear: true });
    progress.addStat("missionsCompleted");
    progress.addXp(CLEAR_FOOTPATHS.rewardXp, FOOTPATH_TITLE);
    useGame.getState().showBanner({
      kicker: "Mission complete",
      title: "The footpaths are clear",
      detail: "People can walk around Eri Karai Market without stepping into traffic.",
    });
  }
}
