"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierCollider,
  type RapierRigidBody,
} from "@react-three/rapier";
import { MathUtils, PerspectiveCamera, Vector3, type Group } from "three";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";
import { useProgress } from "../core/progress";
import { labelOf, nearestInteractable } from "../core/interactions";
import { activeWorld } from "../world/active";
import { CharacterModel } from "./CharacterModel";
import { outfitFor } from "./appearance";
import { BIKE_OFFSET, Bicycle } from "./Bicycle";
import { dismount, useRide } from "../missions/bikes";

const STEP = 1 / 60; // matches <Physics timeStep>
const WALK_SPEED = 3.8;
const RUN_SPEED = 7.6;
const GRAVITY = 26;
const JUMP_VELOCITY = 8.6;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER_MS = 150;
const INTERACT_MS = 750;
// Bicycle handling.
const RIDE_SPEED = 7;
const RIDE_SPRINT = 9.5;
const RIDE_REVERSE = 1.2;
const RIDE_ACCEL = 4;
const RIDE_BRAKE = 10;
const RIDE_COAST = 1.2;
const RIDE_TURN = 1.9; // rad/s at speed

/** Lift used to climb kerbs (0.2 m) that autostep misses. */
const STEP_UP = 0.26;
const CAPSULE_HALF = 0.5;
const CAPSULE_RADIUS = 0.35;
const FOOT_OFFSET = CAPSULE_HALF + CAPSULE_RADIUS;

const CAMERA_DISTANCE = 5.2;
const CAMERA_HEIGHT = 0.7; // look-at point above the capsule centre
const CLOSE_UP_DISTANCE = 1.9;
/** In a close-up the camera aims this far to the player's side, putting them right of the menu. */
const CLOSE_UP_SHIFT = 0.55;

const follow = new Vector3();

function lerpAngle(a: number, b: number, t: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

export function Player() {
  const appearance = useProgress((s) => s.appearance);
  const outfit = useMemo(() => outfitFor(appearance), [appearance]);
  const riding = useRide((s) => s.riding);
  const body = useRef<RapierRigidBody>(null);
  const collider = useRef<RapierCollider>(null);
  const visual = useRef<Group>(null);
  const model = useRef<Group>(null);
  const { world, rapier } = useRapier();
  const camera = useThree((s) => s.camera) as PerspectiveCamera;

  const controller = useRef<ReturnType<typeof world.createCharacterController> | null>(null);
  const sim = useRef({ vy: 0, coyote: 0, faceTarget: runtime.player.facing, locateTimer: 0 });
  const cam = useRef({
    follow: new Vector3(),
    distance: CAMERA_DISTANCE,
    shift: 0,
    initialised: false,
    ray: new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }),
  });

  useEffect(() => {
    const c = world.createCharacterController(0.02);
    c.enableAutostep(0.35, 0.15, false);
    c.enableSnapToGround(0.35);
    c.setMaxSlopeClimbAngle(MathUtils.degToRad(50));
    c.setMinSlopeSlideAngle(MathUtils.degToRad(35));
    c.setSlideEnabled(true);
    controller.current = c;
    return () => {
      world.removeCharacterController(c);
      controller.current = null;
    };
  }, [world]);

  // Simulation: runs once per fixed physics step.
  useBeforePhysicsStep(() => {
    const c = controller.current;
    const b = body.current;
    const col = collider.current;
    if (!c || !b || !col) return;

    const { mode, dialog } = useGame.getState();
    const active = mode === "playing" && !dialog;
    const p = runtime.player;
    const s = sim.current;
    const keys = runtime.input.keys;
    const now = performance.now();
    const interacting = now < p.interactUntil;

    // Input → wish direction, relative to where the camera looks.
    let ix = 0;
    let iz = 0;
    if (active && !interacting) {
      if (keys.has("KeyW") || keys.has("ArrowUp")) iz += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) iz -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    }
    const yaw = runtime.camera.yaw;
    let wx = -Math.sin(yaw) * iz + Math.cos(yaw) * ix;
    let wz = -Math.cos(yaw) * iz - Math.sin(yaw) * ix;
    const len = Math.hypot(wx, wz);
    if (len > 0) {
      wx /= len;
      wz /= len;
    }
    if (p.channel) {
      if (len > 0) p.channel = null;
      else s.faceTarget = Math.atan2(p.channel.x - p.position.x, p.channel.z - p.position.z);
    }
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const targetSpeed = len > 0 ? (sprint ? RUN_SPEED : WALK_SPEED) : 0;

    const v = p.velocity;
    if (p.riding) {
      // W/S pedal and brake (reverse slowly once stopped); A/D steer, more sharply when slow.
      const throttle = active ? (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) : 0;
      const steer = active ? (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) : 0;
      const target = throttle > 0 ? (sprint ? RIDE_SPRINT : RIDE_SPEED) : throttle < 0 ? (p.rideSpeed > 0.3 ? 0 : -RIDE_REVERSE) : 0;
      const rate = throttle === 0 ? RIDE_COAST : target < p.rideSpeed && p.rideSpeed > 0 ? RIDE_BRAKE : RIDE_ACCEL;
      const dv = target - p.rideSpeed;
      p.rideSpeed += Math.sign(dv) * Math.min(Math.abs(dv), rate * STEP);
      const grip = Math.min(1, Math.abs(p.rideSpeed) / 2.5);
      p.facing -= steer * RIDE_TURN * (0.35 + 0.65 * grip) * Math.sign(p.rideSpeed || 1) * STEP;
      s.faceTarget = p.facing;
      v.x = Math.sin(p.facing) * p.rideSpeed;
      v.z = Math.cos(p.facing) * p.rideSpeed;
      // The camera eases round behind the bicycle.
      if (Math.abs(p.rideSpeed) > 1) runtime.camera.yaw = lerpAngle(runtime.camera.yaw, p.facing + Math.PI, 1 - Math.exp(-1.6 * STEP));
    } else {
      const accel = 1 - Math.exp(-(p.grounded ? 14 : 2.5) * STEP);
      v.x += (wx * targetSpeed - v.x) * accel;
      v.z += (wz * targetSpeed - v.z) * accel;
    }

    // Vertical: coyote time, jump buffering, gravity.
    s.coyote = p.grounded ? COYOTE_TIME : s.coyote - STEP;
    const wantsJump = active && !interacting && !p.riding && now - runtime.input.jumpPressedAt < JUMP_BUFFER_MS;
    if (wantsJump && s.coyote > 0) {
      s.vy = JUMP_VELOCITY;
      s.coyote = 0;
      runtime.input.jumpPressedAt = -Infinity;
    } else if (p.grounded && s.vy <= 0) {
      s.vy = -2;
    } else {
      s.vy = Math.max(s.vy - GRAVITY * STEP, -45);
    }

    const desired = { x: v.x * STEP, y: s.vy * STEP, z: v.z * STEP };
    c.computeColliderMovement(col, desired);
    let m = c.computedMovement();
    let stepped = false;
    // Rapier's autostep misses kerb edges against the capsule's round bottom, so if
    // something stops us on the ground, try the move lifted by a kerb's height. A
    // kerb clears and snap-to-ground settles us onto it; a wall still blocks.
    const want = Math.hypot(desired.x, desired.z);
    if (p.grounded && want > 1e-4 && Math.hypot(m.x, m.z) < want * 0.5) {
      c.computeColliderMovement(col, { x: desired.x, y: STEP_UP, z: desired.z });
      const lifted = c.computedMovement();
      if (Math.hypot(lifted.x, lifted.z) > want * 0.9 && lifted.y > STEP_UP * 0.9) {
        m = lifted;
        stepped = true;
      }
    }
    const grounded = (stepped || c.computedGrounded()) && s.vy <= 0;

    if (s.vy > 0 && m.y < desired.y * 0.5) s.vy = 0; // bumped head
    // Don't build up speed while pushing into a wall.
    if (Math.abs(m.x) < Math.abs(desired.x)) v.x = m.x / STEP;
    if (Math.abs(m.z) < Math.abs(desired.z)) v.z = m.z / STEP;
    // Riding into something slows the bicycle to what actually moved.
    if (p.riding) p.rideSpeed = Math.sign(p.rideSpeed) * Math.min(Math.abs(p.rideSpeed), Math.hypot(v.x, v.z));

    const t = b.translation();
    let next = { x: t.x + m.x, y: t.y + m.y, z: t.z + m.z };
    if (runtime.travel) {
      const { x, z, facing } = runtime.travel;
      runtime.travel = null;
      runtime.debug.teleport = { x, z };
      p.facing = s.faceTarget = facing;
      runtime.camera.yaw = facing + Math.PI;
    }
    const tp = runtime.debug.teleport;
    if (tp) {
      runtime.debug.teleport = null;
      next = { x: tp.x, y: activeWorld().groundY(tp.x, tp.z) + FOOT_OFFSET + 0.05, z: tp.z };
      v.set(0, 0, 0);
      s.vy = 0;
      b.setTranslation(next, true);
    }
    if (next.y < -15) {
      next = { ...activeWorld().spawn };
      v.set(0, 0, 0);
      s.vy = 0;
      b.setTranslation(next, true);
    }
    b.setNextKinematicTranslation(next);
    if (grounded) {
      if (p.riding) p.cyclePending += Math.hypot(m.x, m.z);
      else p.distancePending += Math.hypot(m.x, m.z);
    }

    // Interaction.
    // Nothing to interact with from the saddle: E means get off.
    const near = active && !p.riding ? nearestInteractable(next.x, next.z) : null;
    if (runtime.input.interactQueued && p.riding) {
      // On a bicycle, E always means get off.
      runtime.input.interactQueued = false;
      dismount();
    } else if (runtime.input.interactQueued) {
      runtime.input.interactQueued = false;
      if (near && !interacting) {
        p.interactUntil = now + INTERACT_MS;
        s.faceTarget = Math.atan2(near.x - next.x, near.z - next.z);
        v.set(0, 0, 0);
        near.onInteract();
      }
    }
    const prompt = near ? labelOf(near) : null;
    const focus = runtime.focus;
    focus.active = near !== null;
    if (near) {
      focus.x = near.x;
      focus.z = near.z;
      focus.y = activeWorld().groundY(near.x, near.z);
    }
    const store = useGame.getState();
    if (store.prompt !== prompt) store.setPrompt(prompt);

    // Animation / network-facing state.
    const speed = Math.hypot(v.x, v.z);
    if (speed > 0.4 && !p.riding) s.faceTarget = Math.atan2(v.x, v.z);
    p.facing = lerpAngle(p.facing, s.faceTarget, 1 - Math.exp(-14 * STEP));
    p.position.set(next.x, next.y - FOOT_OFFSET, next.z);
    p.speed = grounded ? speed : 0;
    p.grounded = grounded;
    p.action = p.riding
      ? "ride"
      : interacting || p.channel
      ? "interact"
      : !grounded
        ? s.vy > 0
          ? "jump"
          : "fall"
        : speed > WALK_SPEED + 0.6
          ? "run"
          : speed > 0.3
            ? "walk"
            : "idle";

    s.locateTimer -= STEP;
    if (s.locateTimer <= 0) {
      s.locateTimer = 0.3;
      const place = activeWorld().locate(next.x, next.z);
      const progress = useProgress.getState();
      if (store.location !== place) {
        store.setLocation(place);
        progress.visit(place);
      }
      const district = activeWorld().district(next.x, next.z);
      if (store.district !== district.name) {
        // Greet the player when they cross into another neighbourhood (not on spawn).
        if (store.district) store.showBanner({ kicker: "Welcome to", title: district.name, detail: district.tagline });
        store.setDistrict(district.name);
      }
      if (p.cyclePending >= 1) {
        progress.addStat("distanceCycled", Math.floor(p.cyclePending));
        p.cyclePending -= Math.floor(p.cyclePending);
      }
      if (p.distancePending >= 1) {
        progress.addStat("distanceWalked", Math.floor(p.distancePending));
        p.distancePending -= Math.floor(p.distancePending);
      }
    }
  });

  // Camera and model orientation: runs every rendered frame, after physics
  // has written the interpolated body transform.
  useFrame((_, delta) => {
    const g = visual.current;
    const b = body.current;
    if (!g || !b) return;
    const dt = Math.min(delta, 0.1);
    const mode = useGame.getState().mode;
    const k = cam.current;

    if (model.current) model.current.rotation.y = runtime.player.facing;
    if (mode === "title") runtime.camera.yaw += dt * 0.12; // slow showcase orbit

    g.getWorldPosition(follow);
    follow.y += CAMERA_HEIGHT;
    if (!k.initialised) {
      k.follow.copy(follow);
      k.initialised = true;
    } else {
      k.follow.lerp(follow, 1 - Math.exp(-22 * dt));
    }

    const { yaw, pitch, closeUp } = runtime.camera;
    const dir = { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) };
    const maxDistance = closeUp ? CLOSE_UP_DISTANCE : CAMERA_DISTANCE;

    // Keep the camera out of walls: pull it in to the first hit behind the player.
    k.ray.origin = { x: k.follow.x, y: k.follow.y, z: k.follow.z };
    k.ray.dir = dir;
    const hit = world.castRay(k.ray, maxDistance + 0.3, true, undefined, undefined, undefined, b);
    const allowed = hit ? Math.max(0.6, hit.timeOfImpact - 0.3) : maxDistance;
    k.distance = allowed < k.distance ? allowed : k.distance + (allowed - k.distance) * (1 - Math.exp(-4 * dt));

    // Ease the aim sideways for a close-up (camera-right is (cos yaw, 0, -sin yaw)).
    k.shift += ((closeUp ? CLOSE_UP_SHIFT : 0) - k.shift) * (1 - Math.exp(-6 * dt));
    const sx = -Math.cos(yaw) * k.shift;
    const sz = Math.sin(yaw) * k.shift;
    camera.position.set(k.follow.x + dir.x * k.distance + sx, k.follow.y + dir.y * k.distance, k.follow.z + dir.z * k.distance + sz);
    camera.lookAt(k.follow.x + sx, k.follow.y, k.follow.z + sz);

    // A touch of FOV kick when sprinting.
    const targetFov = runtime.player.action === "run" ? 72 : 65;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-5 * dt));
      camera.updateProjectionMatrix();
    }
  });

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={[activeWorld().spawn.x, activeWorld().spawn.y, activeWorld().spawn.z]}
      enabledRotations={[false, false, false]}
    >
      <CapsuleCollider ref={collider} args={[CAPSULE_HALF, CAPSULE_RADIUS]} />
      <group ref={visual}>
        <group ref={model} position={[0, -FOOT_OFFSET, 0]}>
          <CharacterModel outfit={outfit} />
          {/* The saddle sits under the rider's hips, so the bicycle sits a little forward. */}
          {riding && (
            <group position-z={BIKE_OFFSET}>
              <Bicycle speed={() => runtime.player.rideSpeed} />
            </group>
          )}
        </group>
      </group>
    </RigidBody>
  );
}
