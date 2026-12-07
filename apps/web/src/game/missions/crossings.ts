import { create } from "zustand";
import { SAFE_CROSSINGS, type MissionStatus } from "@civic/shared";
import { useProgress } from "../core/progress";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";
import { roadUsers } from "../traffic/Traffic";

/**
 * Help people cross safely: elderly residents wait at the zebra crossings by
 * Eri Karai Lake, nervous of the traffic. Talk to one and they follow you,
 * slowly, across the road; traffic brakes for them as it does for you. Help
 * all three to finish. Only completion is saved.
 */

export const CROSSING_ID = SAFE_CROSSINGS.id;
export const CROSSING_TITLE = SAFE_CROSSINGS.title;
const HELP_XP = 20;
const WALK_SPEED = 1.3;
const FOLLOW_DISTANCE = 1.4;
const WAIT_DISTANCE = 9;
const ARRIVE_RADIUS = 1.6;

export interface Elder {
  id: string;
  name: string;
  start: { x: number; z: number };
  dest: { x: number; z: number };
  where: string;
  /** Saree (paati) or veshti (thatha). */
  style: "saree" | "veshti";
}

/** Each waits on the lake's footpath at a zebra crossing and wants the far side. */
export const ELDERS: readonly Elder[] = [
  { id: "lakshmi", name: "Lakshmi Paati", start: { x: 131.6, z: 18.7 }, dest: { x: 131.6, z: 31.4 }, where: "the bus stand", style: "saree" },
  { id: "ramaswamy", name: "Ramaswamy Thatha", start: { x: 168.6, z: -18.4 }, dest: { x: 181.4, z: -18.4 }, where: "the pharmacy", style: "veshti" },
  { id: "kamala", name: "Kamala Paati", start: { x: 131.6, z: -18.7 }, dest: { x: 131.6, z: -31.4 }, where: "her daughter's house", style: "saree" },
];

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
  positions: Object.fromEntries(ELDERS.map((e) => [e.id, { ...e.start }])),
  waiting: false,
}));

export function crossingStatus(): MissionStatus {
  return useProgress.getState().missions[CROSSING_ID] ?? "available";
}

/** Helped this session, or the mission was finished in an earlier one. */
export function isHelped(e: Elder) {
  return useCrossings.getState().helped.includes(e.id) || useProgress.getState().world.crossingsDone;
}

/** Where the elder is now: across the road for good once the mission is done. */
export function elderPosition(e: Elder) {
  return useProgress.getState().world.crossingsDone ? e.dest : useCrossings.getState().positions[e.id];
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
    const other = ELDERS.find((o) => o.id === s.following);
    ui.notify(`Help ${other?.name ?? "them"} across first.`);
    return;
  }
  if (crossingStatus() === "available") {
    useProgress.getState().setMission(CROSSING_ID, "active");
    ui.showBanner({ kicker: "New mission", title: CROSSING_TITLE, detail: SAFE_CROSSINGS.summary });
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
  const elder = ELDERS.find((e) => e.id === s.following)!;
  const pos = s.positions[elder.id];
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

  if (helped.length === ELDERS.length && crossingStatus() !== "complete") {
    progress.setMission(CROSSING_ID, "complete");
    progress.setWorld({ crossingsDone: true });
    progress.addStat("missionsCompleted");
    progress.addXp(SAFE_CROSSINGS.rewardXp, CROSSING_TITLE);
    useGame.getState().showBanner({
      kicker: "Mission complete",
      title: "Everyone crossed safely",
      detail: "The traffic by Eri Karai Lake waits for people now, and so do you.",
    });
  }
}
