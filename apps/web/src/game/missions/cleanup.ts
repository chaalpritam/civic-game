import { create } from "zustand";
import { CLEAN_BHARATHI } from "@civic/shared";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";
import { contributeSort } from "./community";

/**
 * Mission 1: Clean up Bharathi Street.
 *
 * Meena, a residents' association volunteer, asks the player to collect the
 * litter along Bharathi Street and sort it into wet (green) and dry (blue)
 * bins at the two sorting stations. Data, state and the mission's rules live
 * here; the world components only render and call these functions.
 */

export const CLEANUP_ID = CLEAN_BHARATHI.id;
export const CLEANUP_TITLE = CLEAN_BHARATHI.title;
export const CARRY_LIMIT = 4;

export type WasteKind = "wet" | "dry";
export type LitterType = "bottle" | "packet" | "cup" | "can" | "peel" | "coconut" | "leaf" | "food";

export const LITTER_TYPES: Record<LitterType, { name: string; kind: WasteKind }> = {
  bottle: { name: "Plastic bottle", kind: "dry" },
  packet: { name: "Chips packet", kind: "dry" },
  cup: { name: "Paper cup", kind: "dry" },
  can: { name: "Soda can", kind: "dry" },
  peel: { name: "Banana peel", kind: "wet" },
  coconut: { name: "Coconut shell", kind: "wet" },
  leaf: { name: "Banana-leaf plate", kind: "wet" },
  food: { name: "Leftover food", kind: "wet" },
};

export interface LitterDef {
  id: string;
  type: LitterType;
  x: number;
  z: number;
  rot: number;
}

/** Litter along both footpaths and gutters of Bharathi Street (the road at z = 25). */
export const LITTER: LitterDef[] = [
  { id: "l1", type: "bottle", x: -1.0, z: 19.0, rot: 0.4 },
  { id: "l2", type: "peel", x: 5.5, z: 17.7, rot: 1.2 },
  { id: "l3", type: "packet", x: -9, z: 18.8, rot: 2.1 },
  { id: "l4", type: "cup", x: 17.5, z: 18.2, rot: 0.2 },
  { id: "l5", type: "coconut", x: -35, z: 18.6, rot: 0.9 },
  { id: "l6", type: "can", x: 38, z: 18.4, rot: 2.8 },
  { id: "l7", type: "leaf", x: 3, z: 31.6, rot: 0.6 },
  { id: "l8", type: "bottle", x: -16, z: 31.5, rot: 1.9 },
  { id: "l9", type: "food", x: 11, z: 32.2, rot: 0.3 },
  { id: "l10", type: "packet", x: -42, z: 31.4, rot: 1.4 },
  { id: "l11", type: "peel", x: -20.5, z: 29.3, rot: 2.4 },
  { id: "l12", type: "coconut", x: 27, z: 20.8, rot: 0.7 },
];

export interface Station {
  id: string;
  /** Bins face +z, toward Bharathi Street. */
  wet: { x: number; z: number };
  dry: { x: number; z: number };
  sign: { x: number; z: number };
}

export const STATIONS: Station[] = [
  { id: "east", wet: { x: 10.6, z: 17.45 }, dry: { x: 12.4, z: 17.45 }, sign: { x: 15.6, z: 17.4 } },
  { id: "west", wet: { x: -40.9, z: 17.45 }, dry: { x: -39.1, z: 17.45 }, sign: { x: -43.8, z: 17.4 } },
];

/** Meena stands by the east station, facing the street. */
export const MEENA = { x: 8.6, z: 17.6, rot: 0 };

/** The overflowing heap in the gutter that the clean-up removes. */
export const HEAP = { x: -5, z: 20.9 };

interface CleanupStore {
  /** The clean-up mission this progress belongs to. */
  mission: string;
  /** Litter ids picked up (carried or already sorted). */
  collected: string[];
  /** Litter ids in hand, oldest first: the first one is dropped next. */
  carried: string[];
  sorted: number;
  mistakes: number;
}

export const useCleanup = create<CleanupStore>()(() => ({
  mission: "",
  collected: [],
  carried: [],
  sorted: 0,
  mistakes: 0,
}));

export function litterById(id: string) {
  return LITTER.find((l) => l.id === id)!;
}

export function cleanupStatus() {
  return useProgress.getState().missions[CLEANUP_ID] ?? "available";
}

export function startCleanup() {
  useProgress.getState().setMission(CLEANUP_ID, "active");
  useGame.getState().showBanner({
    kicker: "Mission started",
    title: CLEANUP_TITLE,
    detail: "Pick up the litter and sort it: wet in green, dry in blue.",
  });
}

const XP_PICKUP = 5;

export function pickUp(id: string) {
  const state = useCleanup.getState();
  if (state.carried.length >= CARRY_LIMIT) {
    useGame.getState().notify("Your hands are full. Sort what you're carrying at the bins.", "warn");
    return;
  }
  useCleanup.setState({ collected: [...state.collected, id], carried: [...state.carried, id] });
  useProgress.getState().addStat("litterCollected");
  const name = LITTER_TYPES[litterById(id).type].name;
  useProgress.getState().addXp(XP_PICKUP, `Picked up ${name.toLowerCase()}`);
}

const XP_SORT = 10;
const BIN_NAME: Record<WasteKind, string> = { wet: "green WET bin", dry: "blue DRY bin" };

/** Prompt for a bin: names the item that would go in next. */
export function binPrompt(bin: WasteKind) {
  const next = useCleanup.getState().carried[0];
  if (!next) return `The ${BIN_NAME[bin]}`;
  return `Put ${LITTER_TYPES[litterById(next).type].name.toLowerCase()} in the ${BIN_NAME[bin]}`;
}

/**
 * Drop the oldest carried item into a bin. The wrong bin rejects it with a
 * tip (and counts as a mistake); the right bin accepts it for XP.
 */
export function deposit(bin: WasteKind) {
  const state = useCleanup.getState();
  const ui = useGame.getState();
  const id = state.carried[0];
  if (!id) {
    ui.notify("Pick up some litter first.");
    return;
  }
  const type = LITTER_TYPES[litterById(id).type];
  if (type.kind !== bin) {
    useCleanup.setState({ mistakes: state.mistakes + 1 });
    useProgress.getState().addStat("sortingMistakes");
    ui.notify(`${type.name} is ${type.kind} waste. It goes in the ${BIN_NAME[type.kind]}.`, "warn");
    return;
  }
  const sorted = state.sorted + 1;
  useCleanup.setState({ carried: state.carried.slice(1), sorted });
  useProgress.getState().addStat("litterSorted");
  contributeSort();
  useProgress.getState().addXp(XP_SORT, `${type.name} sorted`);
  if (sorted === LITTER.length) completeCleanup();
}


function completeCleanup() {
  const progress = useProgress.getState();
  const { mistakes } = useCleanup.getState();
  progress.setMission(CLEANUP_ID, "complete");
  progress.setWorld({ bharathiClean: true });
  progress.addStat("missionsCompleted");
  if (mistakes === 0) progress.addStat("perfectMissions");
  useGame.getState().showBanner({
    kicker: "Mission complete",
    title: CLEANUP_TITLE,
    detail: mistakes === 0 ? "Perfect sorting! Bharathi Street is spotless." : "Bharathi Street is clean again.",
  });
  progress.addXp(CLEAN_BHARATHI.rewardXp, "Street cleaned");
  if (mistakes === 0) progress.addXp(CLEAN_BHARATHI.perfectBonusXp, "Perfect sorting bonus");
}
