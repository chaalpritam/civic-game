"use client";

import { useEffect, createRef, useMemo, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { roadUsers } from "../traffic/roadUsers";
import { CapsuleCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from "@react-three/rapier";
import { Vector3, type Group } from "three";
import { runtime } from "../core/runtime";
import { groundY, mulberry32 } from "../world/layout";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { NAV } from "./navGraph";

/** Walkers across both neighbourhoods. */
const COUNT = 34;
const STEP = 1 / 60;
const LANE = 0.45; // walkers keep to the left of the walking line, as on Indian streets
const VISIBLE_RANGE = 75;
const CAPSULE_CENTRE = 0.8;

const SKIN = ["#8d5a3b", "#a8724f", "#6f4329", "#b98563", "#7a4a2e"];
const HAIR = ["#141010", "#1b1410", "#2b211a", "#d9d9d9"];
const SAREE = ["#c2185b", "#ff8f00", "#2e7d32", "#6a1b9a", "#d84315", "#00838f", "#f9a825"];
const SHIRT = ["#f5f5f5", "#90caf9", "#ffcc80", "#a5d6a7", "#ef9a9a", "#b0bec5", "#fff59d"];
const PANTS = ["#37474f", "#5d4037", "#263238", "#455a64"];

interface Walker {
  pos: Vector3; // feet
  from: number;
  to: number;
  baseSpeed: number;
  wait: number;
  blockedFor: number;
  pushThrough: number;
  facing: number;
  heading: Vector3;
  anim: AnimState;
  outfit: Outfit;
  body: RefObject<RapierRigidBody | null>;
  model: RefObject<Group | null>;
  root: RefObject<Group | null>;
}

function makeWalkers(): Walker[] {
  const rand = mulberry32(4242);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const walkers: Walker[] = [];
  for (let i = 0; i < COUNT; i++) {
    const from = Math.floor(rand() * NAV.length);
    const to = pick(NAV[from].links);
    // Start part-way along the edge so the crowd is spread out.
    const t = rand();
    const a = NAV[from];
    const b = NAV[to];
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    const woman = rand() < 0.5;
    const veshti = !woman && rand() < 0.35;
    const base: Outfit = woman
      ? { top: pick(SAREE), bottom: "#000", skirt: pick(SAREE), drape: pick(SAREE), skin: pick(SKIN), hair: pick(HAIR.slice(0, 3)), shoes: "#4e342e" }
      : { top: pick(SHIRT), bottom: pick(PANTS), skirt: veshti ? "#f4f1e8" : undefined, skin: pick(SKIN), hair: pick(HAIR), shoes: "#3e2723" };
    // Body variety from its own stream, so the crowd's routes stay as they were.
    const body = mulberry32(4242 + i * 7919);
    const outfit: Outfit = {
      ...base,
      build: (["slim", "average", "broad"] as const)[Math.floor(body() * 3)],
      height: 0.94 + body() * 0.12,
      hairStyle: woman ? (body() < 0.55 ? "bun" : "braid") : body() < 0.12 ? "bald" : body() < 0.3 ? "wavy" : "short",
      facialHair: woman ? "none" : (["none", "moustache", "moustache", "beard"] as const)[Math.floor(body() * 4)],
    };
    walkers.push({
      pos: new Vector3(x, groundY(x, z), z),
      from,
      to,
      baseSpeed: 1.05 + rand() * 0.5,
      wait: 0,
      blockedFor: 0,
      pushThrough: 0,
      facing: Math.atan2(b.x - a.x, b.z - a.z),
      heading: new Vector3(),
      anim: { speed: 0, grounded: true, action: "idle" },
      outfit,
      body: createRef<RapierRigidBody>(),
      model: createRef<Group>(),
      root: createRef<Group>(),
    });
  }
  return walkers;
}

function lerpAngle(a: number, b: number, t: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
}

const target = new Vector3();

function stepWalker(w: Walker, all: Walker[], rand: () => number) {
  if (w.wait > 0) {
    w.wait -= STEP;
    w.anim.speed = 0;
    w.anim.action = "idle";
    return;
  }

  const a = NAV[w.from];
  const b = NAV[w.to];
  // Keep left: offset the target to the left of the direction of travel.
  let dx = b.x - a.x;
  let dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  dx /= len;
  dz /= len;
  target.set(b.x + dz * LANE, 0, b.z - dx * LANE);

  const tx = target.x - w.pos.x;
  const tz = target.z - w.pos.z;
  const dist = Math.hypot(tx, tz);

  if (dist < 0.25) {
    // Arrived: choose the next edge, avoiding an immediate U-turn.
    const options = b.links.filter((n) => n !== w.from);
    w.from = w.to;
    w.to = options.length ? options[Math.floor(rand() * options.length)] : a.id;
    if (rand() < 0.12) w.wait = 1.5 + rand() * 3; // pause for a chat
    return;
  }

  const hx = tx / dist;
  const hz = tz / dist;
  w.heading.set(hx, 0, hz);

  // Yield to the player and to walkers just ahead.
  let blocked = false;
  const p = runtime.player.position;
  const px = p.x - w.pos.x;
  const pz = p.z - w.pos.z;
  if (Math.hypot(px, pz) < 1.3 && px * hx + pz * hz > 0.2) blocked = true;
  if (!blocked && w.pushThrough <= 0) {
    for (const o of all) {
      if (o === w) continue;
      const ox = o.pos.x - w.pos.x;
      const oz = o.pos.z - w.pos.z;
      if (ox * ox + oz * oz < 0.85 * 0.85 && ox * hx + oz * hz > 0.3) {
        blocked = true;
        break;
      }
    }
  }
  w.pushThrough -= STEP;
  if (blocked) {
    w.blockedFor += STEP;
    // Never deadlock: after a moment, walk on regardless.
    if (w.blockedFor > 1.6) {
      w.pushThrough = 1;
      w.blockedFor = 0;
    }
    w.anim.speed = 0;
    w.anim.action = "idle";
    return;
  }
  w.blockedFor = 0;

  const onRoad = groundY(w.pos.x, w.pos.z) === 0;
  const speed = w.baseSpeed * (onRoad ? 1.35 : 1); // hurry across the road
  const move = Math.min(speed * STEP, dist);
  w.pos.x += hx * move;
  w.pos.z += hz * move;
  w.pos.y += (groundY(w.pos.x, w.pos.z) - w.pos.y) * 0.25; // step smoothly on and off the curb
  w.facing = lerpAngle(w.facing, Math.atan2(hx, hz), 0.15);
  w.anim.speed = speed;
  w.anim.action = "walk";
}

/** Pedestrians walking the footpaths and crossing at zebra crossings. */
export function Pedestrians() {
  const walkers = useMemo(makeWalkers, []);
  const rand = useMemo(() => mulberry32(99), []);

  // Traffic brakes for pedestrians crossing (their positions update in place).
  useEffect(() => {
    walkers.forEach((w, i) => roadUsers.set(`pedestrian-${i}`, w.pos));
    return () => walkers.forEach((_, i) => roadUsers.delete(`pedestrian-${i}`));
  }, [walkers]);

  useBeforePhysicsStep(() => {
    for (const w of walkers) {
      stepWalker(w, walkers, rand);
      w.body.current?.setNextKinematicTranslation({ x: w.pos.x, y: w.pos.y + CAPSULE_CENTRE, z: w.pos.z });
    }
  });

  useFrame(() => {
    const p = runtime.player.position;
    for (const w of walkers) {
      if (w.model.current) w.model.current.rotation.y = w.facing;
      if (w.root.current) w.root.current.visible = w.pos.distanceToSquared(p) < VISIBLE_RANGE * VISIBLE_RANGE;
    }
  });

  return (
    <>
      {walkers.map((w, i) => (
        <RigidBody
          key={i}
          ref={w.body}
          type="kinematicPosition"
          colliders={false}
          position={[w.pos.x, w.pos.y + CAPSULE_CENTRE, w.pos.z]}
          enabledRotations={[false, false, false]}
        >
          <CapsuleCollider args={[0.5, 0.3]} />
          <group ref={w.root}>
            <group ref={w.model} position={[0, -CAPSULE_CENTRE, 0]} rotation-y={w.facing}>
              <CharacterModel anim={() => w.anim} outfit={w.outfit} />
            </group>
          </group>
        </RigidBody>
      ))}
    </>
  );
}
