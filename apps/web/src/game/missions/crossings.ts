import { create } from "zustand";
import type { AreaElder, MissionStatus } from "@civic/shared";
import { areaMissions, onAreaMissions } from "./area";
import { useProgress } from "../core/progress";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";
import { roadUsers } from "../traffic/roadUsers";

/**
 * Help people cross safely: elderly residents wait at zebra crossings near
 * where the player starts, nervous of the traffic. Talk to one and they
 * follow you, slowly, across the road; traffic gives way to them as it does
 * to you. Help all of them to finish. Who waits where is generated from the
 * place's map data; only completion is saved.
 */

const HELP_XP = 20;
const WALK_SPEED = 1.3;
const FOLLOW_DISTANCE = 1.4;
const WAIT_DISTANCE = 9;
const ARRIVE_RADIUS = 1.6;

export type Elder = AreaElder;

export const crossingMission = () => areaMissions().crossings;
export const crossingId = () => crossingMission()?.def.id ?? "";
export const elders = (): readonly Elder[] => crossingMission()?.elders ?? [];

const startPositions = () => Object.fromEntries(elders().map((e) => [e.id, { ...e.start }]));

interface CrossingStore {
  following: string | null;
  helped: string[];
  /** Live positions, mutated in place each frame. */
  positions: Record<string, { x: number; z: number }>;
  /** Whether the follower is waiting for the player to come back. */
  waiting: boolean;
}

export const useCrossings = create<CrossingStore>()(() => ({
  following: null,
  helped: [],
  positions: {},
  waiting: false,
}));

// A new place brings new residents, all still waiting.
onAreaMissions(() => {
  for (const id of roadUsers.keys()) if (id.startsWith("elder-")) roadUsers.delete(id);
  useCrossings.setState({ following: null, helped: [], positions: startPositions(), waiting: false });
});

const isComplete = () => crossingStatus() === "complete";

export function crossingStatus(): MissionStatus {
  return useProgress.getState().missions[crossingId()] ?? "available";
}

/** Helped this session, or the mission was finished in an earlier one. */
export function isHelped(e: Elder) {
  return useCrossings.getState().helped.includes(e.id) || isComplete();
}

/** Where the elder is now: across the road for good once the mission is done. */
export function elderPosition(e: Elder) {
  return isComplete() ? e.dest : (useCrossings.getState().positions[e.id] ?? e.start);
}

export function elderPrompt(e: Elder): string {
  const { following } = useCrossings.getState();
  if (isHelped(e)) return `Talk to ${e.name}`;
  if (following === e.id) return `${e.name} is following you`;
  return `Help ${e.name} cross`;
}

export function talkToElder(e: Elder) {
  const ui = useGame.getState();
  const s = useCrossings.getState();
  if (isHelped(e)) {
    ui.openDialog({ title: e.name, body: ["Thank you, kanna. May you live long and well!"] });
    return;
  }
  if (s.following === e.id) return;
  if (s.following) {
    const other = elders().find((o) => o.id === s.following);
    ui.notify(`Help ${other?.name ?? "them"} across first.`);
    return;
  }
  const m = crossingMission();
  if (m && crossingStatus() === "available") {
    useProgress.getState().setMission(m.def.id, "active");
    ui.showBanner({ kicker: "New mission", title: m.def.title, detail: m.def.summary });
  }
  ui.openDialog({
    title: e.name,
    body: [
      `Ayyo, these autos and cars don't stop for anyone. I need to get to ${e.where}, just across the road.`,
      "Will you walk with me? Go slowly, I'll follow you across the zebra crossing.",
    ],
  });
  useCrossings.setState({ following: e.id, waiting: false });
}

/** Move the follower behind the player, and finish the crossing on arrival. Call every frame. */
export function updateCrossings(dt: number) {
  const s = useCrossings.getState();
  if (!s.following) return;
  const elder = elders().find((e) => e.id === s.following);
  const pos = elder && s.positions[elder.id];
  if (!elder || !pos) return;
  const p = runtime.player.position;
  const dx = p.x - pos.x;
  const dz = p.z - pos.z;
  const d = Math.hypot(dx, dz);

  const waiting = d > WAIT_DISTANCE;
  if (waiting !== s.waiting) {
    useCrossings.setState({ waiting });
    if (waiting) useGame.getState().notify(`${elder.name} is waiting for you to come back.`);
  }
  if (!waiting && d > FOLLOW_DISTANCE) {
    const step = Math.min(WALK_SPEED * dt, d - FOLLOW_DISTANCE);
    pos.x += (dx / d) * step;
    pos.z += (dz / d) * step;
  }
  roadUsers.set(`elder-${elder.id}`, pos);

  if (Math.hypot(elder.dest.x - pos.x, elder.dest.z - pos.z) < ARRIVE_RADIUS) arrive(elder);
}

function arrive(elder: Elder) {
  roadUsers.delete(`elder-${elder.id}`);
  const helped = [...useCrossings.getState().helped, elder.id];
  useCrossings.setState({ following: null, helped, waiting: false });
  const progress = useProgress.getState();
  progress.addStat("peopleHelpedAcross");
  progress.addXp(HELP_XP, `Helped ${elder.name} across`);
  useGame.getState().notify(`${elder.name}: "Nandri, kanna! Safe and sound."`, "good");

  const m = crossingMission();
  if (m && helped.length === m.elders.length && crossingStatus() !== "complete") {
    progress.setMission(m.def.id, "complete");
    progress.addStat("missionsCompleted");
    progress.addXp(m.def.rewardXp, m.def.title);
    useGame.getState().showBanner({
      kicker: "Mission complete",
      title: "Everyone crossed safely",
      detail: "Everyone who was waiting is across. The neighbourhood looks out for its elders, and so do you.",
    });
  }
}
