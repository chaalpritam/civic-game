import { Vector3 } from "three";

/**
 * Per-frame mutable game state. Kept outside React and the UI store on purpose:
 * it changes every frame, and only the simulation and the camera read it.
 */

export const PITCH_MIN = -0.3;
export const PITCH_MAX = 1.25;

export type PlayerAction = "idle" | "walk" | "run" | "jump" | "fall" | "interact" | "ride";

export const runtime = {
  input: {
    keys: new Set<string>(),
    /** performance.now() of the last jump press, for jump buffering. */
    jumpPressedAt: -Infinity,
    interactQueued: false,
  },
  /** Ground position of the interactable the player would use with E, if any. */
  focus: { active: false, x: 0, y: 0, z: 0 },
  /** Development aids, driven from the console via window.__civic. */
  /** A journey to make on the next physics step (bus travel), facing the given way. */
  travel: null as { x: number; z: number; facing: number } | null,
  debug: {
    /** Set to move the player there on the next physics step. */
    teleport: null as { x: number; z: number } | null,
  },
  camera: {
    yaw: 0,
    pitch: 0.28,
    /** Frame the player up close, beside the menu (the wardrobe). */
    closeUp: false,
  },
  player: {
    position: new Vector3(),
    velocity: new Vector3(),
    /** Facing angle about y; 0 faces +z. */
    facing: Math.PI,
    speed: 0,
    grounded: true,
    action: "idle" as PlayerAction,
    interactUntil: 0,
    /** Metres walked since the last flush into the stats. */
    distancePending: 0,
    /**
     * A continuous action at a point (e.g. planting): the player faces it and
     * plays the interact pose until it ends. Any movement input cancels it.
     */
    channel: null as { x: number; z: number } | null,
    /** On a bicycle: heading is `facing`, signed forward speed is `rideSpeed`. */
    riding: false,
    rideSpeed: 0,
    /** Metres cycled since the last flush into the stats. */
    cyclePending: 0,
  },
};

// Development aid: inspect or drive runtime state from the browser console.
if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
  (window as unknown as { __civic: typeof runtime }).__civic = runtime;
}

/**
 * The network-facing view of a player. Phase 4 sends this over a native
 * WebSocket; other clients render remote players from it.
 */
export interface PlayerSnapshot {
  id: string;
  t: number;
  p: [number, number, number];
  facing: number;
  action: PlayerAction;
}

export function localSnapshot(id: string): PlayerSnapshot {
  const p = runtime.player;
  return {
    id,
    t: performance.now(),
    p: [p.position.x, p.position.y, p.position.z],
    facing: p.facing,
    action: p.action,
  };
}
