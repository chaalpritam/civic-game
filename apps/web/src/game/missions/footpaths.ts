import { create } from "zustand";
import type { AreaObstruction, MissionStatus, ObstructionKindId } from "@civic/shared";
import { areaMissions, onAreaMissions } from "./area";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";

/**
 * Clear the footpaths: a real street's footpaths are blocked by crates,
 * rubble, parked scooters and handcarts, pushing people onto the road. Selvi,
 * who runs a flower stall there, asks the player to clear them. The street and
 * what blocks it are generated from the place's map data. A solo mission; only
 * its completion is saved (cleared items come back if you leave halfway).
 */

const ITEM_XP = 8;

export type ObstructionKind = ObstructionKindId;
export type Obstruction = AreaObstruction;

export const footpathMission = () => areaMissions().footpaths;
export const footpathId = () => footpathMission()?.def.id ?? "";
export const obstructions = (): readonly Obstruction[] => footpathMission()?.obstructions ?? [];

const LABEL: Record<ObstructionKind, string> = {
  crates: "Stack the crates back at the stall",
  rubble: "Clear the rubble",
  scooter: "Wheel the scooter off the footpath",
  cart: "Move the handcart",
};
export const obstructionLabel = (o: Obstruction) => LABEL[o.kind];

export const useFootpaths = create<{ cleared: string[] }>()(() => ({ cleared: [] }));

// Another place, another street: nothing cleared there yet.
onAreaMissions(() => useFootpaths.setState({ cleared: [] }));

export function footpathStatus(): MissionStatus {
  return useProgress.getState().missions[footpathId()] ?? "available";
}

export function startFootpaths() {
  const m = footpathMission();
  if (!m) return;
  useProgress.getState().setMission(m.def.id, "active");
  useFootpaths.setState({ cleared: [] });
  useGame.getState().showBanner({ kicker: "New mission", title: m.def.title, detail: m.def.summary });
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

  const m = footpathMission();
  if (m && next.length === m.obstructions.length) {
    progress.setMission(m.def.id, "complete");
    progress.addStat("missionsCompleted");
    progress.addXp(m.def.rewardXp, m.def.title);
    useGame.getState().showBanner({
      kicker: "Mission complete",
      title: "The footpaths are clear",
      detail: `People can walk along ${m.street} without stepping into traffic.`,
    });
  }
}
