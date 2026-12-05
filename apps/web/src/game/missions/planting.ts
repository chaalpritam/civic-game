import { create } from "zustand";
import { PLANTING, PLANT_PARK, TREE_SPOTS, treeSpotById, type MissionStatus } from "@civic/shared";
import { useProgress } from "../core/progress";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";
import { useNet } from "../net/store";
import { sendToWorld } from "../net/useNetwork";
import { sharedProgress, useSharedWorld } from "../net/world";

/**
 * Green Thiru Nagar Park: a multiplayer mission. The beds are shared by
 * everyone; the server decides when a sapling is planted. This module turns
 * the player's intentions into messages and rewards what the server reports.
 */

export const PLANT_ID = PLANT_PARK.id;
export const PLANT_TITLE = PLANT_PARK.title;
/** Kavya from the park committee, by the north–south path. */
export const KAVYA = { x: 2.4, z: 12.6, rot: -Math.PI / 2 };

const SAPLING_XP = 15;
const TOGETHER_BONUS_XP = 10;

/** The bed this player is planting right now, if any. */
export const usePlanting = create<{ spot: string | null }>()(() => ({ spot: null }));

export function plantStatus(): MissionStatus {
  return useProgress.getState().missions[PLANT_ID] ?? "available";
}

export function startPlantDrive() {
  useProgress.getState().setMission(PLANT_ID, "active");
  useGame.getState().showBanner({ kicker: "Multiplayer mission", title: PLANT_TITLE, detail: PLANT_PARK.summary });
}

export function bedPrompt(spotId: string): string {
  if (usePlanting.getState().spot === spotId) return "Stop planting";
  if (useNet.getState().status !== "online") return "Planting needs a connection to the neighbourhood";
  const state = useSharedWorld.getState().planting[spotId];
  const helpers = state?.planters.length ?? 0;
  if (helpers > 0) return `Help plant (${helpers} planting)`;
  if (state && state.progress > 0) return "Keep planting this sapling";
  return "Plant a sapling";
}

export function toggleBed(spotId: string) {
  if (usePlanting.getState().spot === spotId) return stopPlanting();
  if (useNet.getState().status !== "online") {
    useGame.getState().notify("You're offline. Planting is shared, so it needs the server.", "warn");
    return;
  }
  const spot = treeSpotById(spotId);
  if (!spot) return;
  stopPlanting();
  sendToWorld({ event: "plant", data: { spot: spotId, active: true } });
  usePlanting.setState({ spot: spotId });
  runtime.player.channel = { x: spot.x, z: spot.z };
}

export function stopPlanting() {
  const { spot } = usePlanting.getState();
  if (!spot) return;
  sendToWorld({ event: "plant", data: { spot, active: false } });
  usePlanting.setState({ spot: null });
  runtime.player.channel = null;
}

/** The server planted a tree; reward this player if they helped. */
export function onTreePlanted(spot: string, by: string[]) {
  if (usePlanting.getState().spot === spot) {
    usePlanting.setState({ spot: null });
    runtime.player.channel = null;
  }
  const you = useNet.getState().you;
  if (!you || !by.includes(you.id)) return;
  const progress = useProgress.getState();
  progress.addStat("saplingsPlanted");
  if (by.length > 1) {
    progress.addStat("coopPlantings");
    progress.addXp(SAPLING_XP + TOGETHER_BONUS_XP, `Planted a sapling with ${by.length - 1 === 1 ? "a neighbour" : `${by.length - 1} neighbours`}`);
  } else {
    progress.addXp(SAPLING_XP, "Planted a sapling");
  }
}

/** Finish the mission once every bed is planted: the reward goes to players who helped. */
export function checkPlantDrive() {
  const status = plantStatus();
  if (status === "complete") return;
  const shared = useSharedWorld.getState();
  if (!shared.known || sharedProgress(shared).treesPlanted < TREE_SPOTS.length) return;

  const progress = useProgress.getState();
  progress.setMission(PLANT_ID, "complete");
  if (status === "active" && progress.stats.saplingsPlanted > 0) {
    progress.addStat("missionsCompleted");
    useGame.getState().showBanner({
      kicker: "Mission complete",
      title: "The park is planted",
      detail: "Every bed in Thiru Nagar Park has a young tree, and everyone can watch them grow.",
    });
    progress.addXp(PLANT_PARK.rewardXp, PLANT_TITLE);
  } else if (status === "active") {
    useGame.getState().notify("Your neighbours finished planting the park.", "good");
  }
}

/** Stop planting if the player walked off, the bed got planted, or the connection dropped. */
export function updatePlanting() {
  const { spot } = usePlanting.getState();
  if (!spot) return;
  const bed = treeSpotById(spot);
  const p = runtime.player.position;
  const away = !bed || Math.hypot(p.x - bed.x, p.z - bed.z) > PLANTING.range;
  const done = useSharedWorld.getState().planted[spot] !== undefined;
  if (!runtime.player.channel || away || done || useNet.getState().status !== "online") stopPlanting();
}
