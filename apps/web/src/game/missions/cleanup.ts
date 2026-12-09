import { create } from "zustand";
import type { AreaLitter, AreaStation, LitterTypeId } from "@civic/shared";
import { areaMissions, onAreaMissions } from "./area";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";
import { contributeSort } from "./community";

/**
 * Clean up a street: a residents' volunteer, Meena, asks the player to collect
 * the litter along a real street near where they start and sort it into wet
 * (green) and dry (blue) bins at two sorting stations. The street, litter and
 * stations are generated from the place's map data (see generateAreaMissions);
 * the rules live here, and world components only render and call these.
 */

export const CARRY_LIMIT = 4;

export type WasteKind = "wet" | "dry";
export type LitterType = LitterTypeId;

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

export type LitterDef = AreaLitter;
export type Station = AreaStation;

/** This place's clean-up, if it has one. */
export const cleanupMission = () => areaMissions().cleanup;
export const cleanupId = () => cleanupMission()?.def.id ?? "";
export const litter = (): readonly LitterDef[] => cleanupMission()?.litter ?? [];
export const stations = (): readonly Station[] => cleanupMission()?.stations ?? [];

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

// A new place brings a new street: progress saved for another street starts afresh.
onAreaMissions((m) => {
  const id = m.cleanup?.def.id ?? "";
  if (useCleanup.getState().mission !== id) useCleanup.setState({ mission: id, collected: [], carried: [], sorted: 0, mistakes: 0 });
});

export function litterById(id: string) {
  return litter().find((l) => l.id === id)!;
}

export function cleanupStatus() {
  return useProgress.getState().missions[cleanupId()] ?? "available";
}

export function startCleanup() {
  const m = cleanupMission();
  if (!m) return;
  useProgress.getState().setMission(m.def.id, "active");
  useGame.getState().showBanner({
    kicker: "Mission started",
    title: m.def.title,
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
  if (sorted === litter().length) completeCleanup();
}


function completeCleanup() {
  const m = cleanupMission();
  if (!m) return;
  const progress = useProgress.getState();
  const { mistakes } = useCleanup.getState();
  progress.setMission(m.def.id, "complete");
  progress.addStat("missionsCompleted");
  if (mistakes === 0) progress.addStat("perfectMissions");
  useGame.getState().showBanner({
    kicker: "Mission complete",
    title: m.def.title,
    detail: mistakes === 0 ? `Perfect sorting! ${m.street} is spotless.` : `${m.street} is clean again.`,
  });
  progress.addXp(m.def.rewardXp, "Street cleaned");
  if (mistakes === 0) progress.addXp(m.def.perfectBonusXp, "Perfect sorting bonus");
}
