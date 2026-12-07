import { MathUtils } from "three";
import type { AnimState } from "./types";

/**
 * Procedural animation, as joint angles in radians. Renderer-independent:
 * the sculpted human applies it to its limbs; a rigged model could map it
 * onto bones or ignore it and play its own clips.
 *
 * Conventions (character faces +z): a positive hip or shoulder angle swings
 * the limb backward; a positive knee folds the shin back; a negative elbow
 * folds the forearm forward; a positive lean tips the upper body forward.
 */
export interface Pose {
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  shoulderL: number;
  shoulderR: number;
  /** Outward raise of each arm. */
  spreadL: number;
  spreadR: number;
  elbowL: number;
  elbowR: number;
  lean: number;
  headX: number;
  /** Vertical offset of the whole body. */
  bob: number;
}

export const restPose = (): Pose => ({
  hipL: 0, hipR: 0, kneeL: 0, kneeR: 0,
  shoulderL: 0, shoulderR: 0, spreadL: 0.06, spreadR: 0.06,
  elbowL: -0.15, elbowR: -0.15, lean: 0, headX: 0, bob: 0,
});

/** How far the body rises to sit on a bicycle saddle. */
export const RIDE_SEAT_RAISE = 0.11;

/**
 * The pose for this frame. `phase` is the gait cycle, carried between frames
 * by the caller; `skirt` shortens the stride for saree and veshti.
 */
export function computePose(a: AnimState, t: number, dt: number, phase: { value: number }, skirt: boolean): Pose {
  // Full stride from 2 m/s, so strolling pedestrians still swing their limbs.
  const move = MathUtils.clamp(a.speed / 2, 0, 1);
  const run = MathUtils.clamp((a.speed - 3.8) / 3.8, 0, 1);
  if (a.grounded) phase.value += dt * (4 + a.speed * 1.35) * (move > 0.05 ? 1 : 0);
  const p = phase.value;
  const stride = (skirt ? 0.5 : 1) * move * (0.55 + 0.35 * run);
  const swing = Math.sin(p) * stride;
  // Each knee folds as its leg passes under and behind the body.
  const fold = (s: number) => Math.max(0, Math.sin(s)) * (0.25 + 0.9 * run) * move + 0.05;

  const pose: Pose = {
    hipL: swing,
    hipR: -swing,
    kneeL: fold(p + 0.6),
    kneeR: fold(p + Math.PI + 0.6),
    shoulderL: -swing * 0.9,
    shoulderR: swing * 0.9,
    spreadL: 0.07,
    spreadR: 0.07,
    elbowL: -0.25 - 0.95 * run - Math.max(0, -swing) * 0.4,
    elbowR: -0.25 - 0.95 * run - Math.max(0, swing) * 0.4,
    lean: 0.04 + run * 0.18,
    headX: -run * 0.08,
    bob: (Math.abs(Math.cos(p)) - 0.5) * 0.05 * move,
  };

  if (move < 0.1) {
    // Idle: breathing, a slight arm sway and a glance around.
    const breathe = Math.sin(t * 1.8);
    pose.bob = breathe * 0.006;
    pose.spreadL = 0.08 + breathe * 0.015;
    pose.spreadR = 0.08 + breathe * 0.015;
    pose.elbowL = pose.elbowR = -0.18;
    pose.headX = Math.sin(t * 0.6) * 0.04;
    pose.lean = 0.02;
  }

  if (!a.grounded && a.action !== "ride") {
    const rising = a.action === "jump";
    pose.hipL = -0.75;
    pose.kneeL = 1.1;
    pose.hipR = rising ? 0.2 : 0.05;
    pose.kneeR = rising ? 0.5 : 0.3;
    pose.shoulderL = pose.shoulderR = -0.45;
    pose.spreadL = pose.spreadR = 0.5;
    pose.elbowL = pose.elbowR = -0.6;
    pose.lean = 0.06;
    pose.bob = 0;
  }

  if (a.action === "ride") {
    // Seated on a bicycle: thighs forward, pedalling with the wheels, hands on the bars.
    phase.value += dt * a.speed * 2.2;
    const crank = phase.value;
    pose.hipL = -1.15 + Math.sin(crank) * 0.38;
    pose.hipR = -1.15 - Math.sin(crank) * 0.38;
    pose.kneeL = 1.45 - Math.sin(crank) * 0.35;
    pose.kneeR = 1.45 + Math.sin(crank) * 0.35;
    pose.shoulderL = pose.shoulderR = -0.35;
    pose.spreadL = pose.spreadR = 0.12;
    pose.elbowL = pose.elbowR = -0.35;
    pose.lean = 0.3;
    pose.headX = -0.22;
    pose.bob = RIDE_SEAT_RAISE;
  }

  if (a.action === "interact") {
    // Reaching out with the right hand.
    pose.shoulderR = -1.25 + Math.sin(t * 9) * 0.1;
    pose.elbowR = -0.3;
    pose.spreadR = 0.05;
    pose.shoulderL = -0.15;
    pose.lean = 0.14;
    pose.headX = 0.18;
  }

  return pose;
}

/** Ease every joint of `cur` toward `target` (critically damped feel). */
export function blendPose(cur: Pose, target: Pose, dt: number, rate = 16) {
  const k = 1 - Math.exp(-rate * dt);
  for (const key of Object.keys(target) as (keyof Pose)[]) cur[key] += (target[key] - cur[key]) * k;
}
