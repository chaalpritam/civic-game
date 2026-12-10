import { create } from "zustand";
import { PLANTING, type AreaPlanting, type AreaTreeSpot, type MissionStatus } from "@civic/shared";
import { useProgress } from "../core/progress";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";
import { useNet } from "../net/store";
import { sendToWorld } from "../net/useNetwork";
import { useSharedWorld } from "../net/world";

/**
 * The planting drive in a real place's park: a multiplayer mission. The beds
 * are shared by everyone in the area; the server decides when a sapling is
 * planted. This module turns the player's intentions into messages and
 * rewards what the server reports.
 */

const SAPLING_XP = 15;
const TOGETHER_BONUS_XP = 10;

/** The drive for the place being played (null where there's no park to plant). */
export const useParkDrive = create<{ drive: AreaPlanting | null }>()(() => ({ drive: null }));
export const parkDrive = () => useParkDrive.getState().drive;
export const plantId = () => parkDrive()?.def.id ?? "";

/** The room whose shared world holds this drive's beds: "<x>-<y>" from "<x>-<y>-plant". */
const driveRoom = (d: AreaPlanting) => d.def.id.replace(/-plant$/, "");
const spotById = (id: string): AreaTreeSpot | undefined => parkDrive()?.spots.find((s) => s.id === id);

type Shared = ReturnType<typeof useSharedWorld.getState>;

/** True when the shared world the server last sent is this park's area (not a neighbour's). */
export function parkKnown(s: Shared = useSharedWorld.getState()) {
  const d = parkDrive();
  return !!d && s.known && s.area === driveRoom(d);
}

/** When a bed was planted, if it has been (as far as this player knows). */
export function plantedAt(s: Shared, spot: string): number | undefined {
  return parkKnown(s) ? s.planted[spot] : undefined;
}

/** Beds planted so far in this park. */
export function treesPlanted(s: Shared = useSharedWorld.getState()) {
  const d = parkDrive();
  return d && parkKnown(s) ? d.spots.filter((t) => s.planted[t.id] !== undefined).length : 0;
}

/** The bed this player is planting right now, if any. */
export const usePlanting = create<{ spot: string | null }>()(() => ({ spot: null }));

/** A new place: a new park (or none), and nothing being planted. */
export function setParkDrive(drive: AreaPlanting | null) {
  stopPlanting();
  useParkDrive.setState({ drive });
}

export function plantStatus(): MissionStatus {
  return useProgress.getState().missions[plantId()] ?? "available";
}

export function startPlantDrive() {
  const d = parkDrive();
  if (!d) return;
  useProgress.getState().setMission(d.def.id, "active");
  useGame.getState().showBanner({ kicker: "Multiplayer mission", title: d.def.title, detail: d.def.summary });
}

const connected = () => useNet.getState().status === "online" && parkKnown();

export function bedPrompt(spotId: string): string {
  if (usePlanting.getState().spot === spotId) return "Stop planting";
  if (!connected()) return "Planting needs a connection to the game server";
  const state = useSharedWorld.getState().planting[spotId];
  const helpers = state?.planters.length ?? 0;
  if (helpers > 0) return `Help plant (${helpers} planting)`;
  if (state && state.progress > 0) return "Keep planting this sapling";
  return "Plant a sapling";
}

export function toggleBed(spotId: string) {
  if (usePlanting.getState().spot === spotId) return stopPlanting();
  if (!connected()) {
    useGame.getState().notify("You're offline. Planting is shared, so it needs the server.", "warn");
    return;
  }
  const spot = spotById(spotId);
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

/** Finish the mission once every bed is planted: the reward goes to players who joined the drive. */
export function checkPlantDrive() {
  const d = parkDrive();
  const status = plantStatus();
  if (!d || status === "complete") return;
  if (treesPlanted() < d.spots.length) return;

  const progress = useProgress.getState();
  progress.setMission(d.def.id, "complete");
  if (status === "active" && progress.stats.saplingsPlanted > 0) {
    progress.addStat("missionsCompleted");
    useGame.getState().showBanner({
      kicker: "Mission complete",
      title: "The park is planted",
      detail: `Every bed in ${d.park} has a young tree, and everyone can watch them grow.`,
    });
    progress.addXp(d.def.rewardXp, d.def.title);
  } else if (status === "active") {
    useGame.getState().notify(`Your neighbours finished planting ${d.park}.`, "good");
  }
}

/** Stop planting if the player walked off, the bed got planted, or the connection dropped. */
export function updatePlanting() {
  const { spot } = usePlanting.getState();
  if (!spot) return;
  const bed = spotById(spot);
  const p = runtime.player.position;
  const away = !bed || Math.hypot(p.x - bed.x, p.z - bed.z) > PLANTING.range;
  const done = plantedAt(useSharedWorld.getState(), spot) !== undefined;
  if (!runtime.player.channel || away || done || !connected()) stopPlanting();
}
