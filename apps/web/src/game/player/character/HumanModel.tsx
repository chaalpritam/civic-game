"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";
import { Head } from "./Head";
import { blendPose, computePose, restPose } from "./pose";
import { capsule, material, skirt, sphere, torso } from "./parts";
import type { AnimState, Outfit } from "./types";

/** Joint heights for an average adult (scaled by `height`). Feet at y = 0. */
const HIP_Y = 0.92;
const THIGH = 0.43;
const SHIN = 0.42;
const UPPER_ARM = 0.27;
const FOREARM = 0.24;
const SHOULDER_Y = 0.45; // above the spine base
const NECK_Y = 0.535;

const BUILD = {
  slim: { width: 0.9, depth: 0.92, limb: 0.9 },
  average: { width: 1, depth: 1, limb: 1 },
  broad: { width: 1.15, depth: 1.12, limb: 1.12 },
} as const;

interface Joints {
  root: Group | null;
  spine: Group | null;
  head: Group | null;
  hipL: Group | null;
  hipR: Group | null;
  kneeL: Group | null;
  kneeR: Group | null;
  shoulderL: Group | null;
  shoulderR: Group | null;
  elbowL: Group | null;
  elbowR: Group | null;
}

function Leg({ side, outfit, limb, hip, knee }: { side: 1 | -1; outfit: Outfit; limb: number; hip: (g: Group | null) => void; knee: (g: Group | null) => void }) {
  // Under a saree or veshti the legs take the garment's colour, so a stride never shows trousers.
  const cloth = material(outfit.skirt ?? outfit.bottom);
  const shoe = material(outfit.shoes, 0.6);
  return (
    <group ref={hip} position={[side * 0.085 * limb, HIP_Y, 0]}>
      <mesh geometry={capsule(0.075 * limb, THIGH - 0.1)} material={cloth} position={[0, -THIGH / 2, 0]} castShadow />
      <group ref={knee} position={[0, -THIGH, 0]}>
        <mesh geometry={capsule(0.058 * limb, SHIN - 0.08)} material={cloth} position={[0, -SHIN / 2, 0]} castShadow />
        <mesh geometry={capsule(0.04, 0.14)} material={shoe} position={[0, -SHIN - 0.03, 0.055]} rotation-x={Math.PI / 2} scale={[1.25, 1, 0.9]} castShadow />
      </group>
    </group>
  );
}

function Arm({ side, outfit, build, shoulder, elbow }: { side: 1 | -1; outfit: Outfit; build: (typeof BUILD)[keyof typeof BUILD]; shoulder: (g: Group | null) => void; elbow: (g: Group | null) => void }) {
  const sleeve = material(outfit.top);
  const skin = material(outfit.skin, 0.75);
  const r = build.limb;
  return (
    <group ref={shoulder} position={[side * (0.165 * build.width + 0.03), SHOULDER_Y, 0]}>
      {/* Bare arm with a short sleeve over the shoulder and upper arm, then forearm and hand */}
      <mesh geometry={capsule(0.045 * r, UPPER_ARM - 0.06)} material={skin} position={[0, -UPPER_ARM / 2, 0]} castShadow />
      <mesh geometry={sphere()} material={sleeve} position={[-side * 0.01, -0.01, 0]} scale={[0.056 * r, 0.05 * r, 0.054 * r]} castShadow />
      <mesh geometry={capsule(0.054 * r, 0.07)} material={sleeve} position={[0, -0.07, 0]} castShadow />
      <group ref={elbow} position={[0, -UPPER_ARM, 0]}>
        <mesh geometry={sphere()} material={skin} scale={0.042 * r} />
        <mesh geometry={capsule(0.04 * r, FOREARM - 0.07)} material={skin} position={[0, -FOREARM / 2, 0]} castShadow />
        <mesh geometry={sphere()} material={skin} position={[0, -FOREARM - 0.035, 0.004]} scale={[0.028, 0.045, 0.018]} castShadow />
      </group>
    </group>
  );
}

/**
 * A sculpted human: smooth limbs with elbows and knees, a shaped torso, a
 * face and hair, dressed from the outfit and animated by the shared pose.
 */
export function HumanModel({ anim, outfit }: { anim: () => AnimState; outfit: Outfit }) {
  const j = useRef<Joints>({
    root: null, spine: null, head: null, hipL: null, hipR: null, kneeL: null, kneeR: null,
    shoulderL: null, shoulderR: null, elbowL: null, elbowR: null,
  });
  const set = (k: keyof Joints) => (g: Group | null) => {
    j.current[k] = g;
  };
  const refs = useMemo(
    () => Object.fromEntries((Object.keys(j.current) as (keyof Joints)[]).map((k) => [k, set(k)])) as Record<keyof Joints, (g: Group | null) => void>,
    [],
  );
  const skirtMesh = useRef<Mesh>(null);
  const pose = useRef(restPose());
  const phase = useRef({ value: 0 });
  const build = BUILD[outfit.build ?? "average"];
  const scale = outfit.height ?? 1;
  const hasSkirt = Boolean(outfit.skirt);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const a = anim();
    const target = computePose(a, state.clock.elapsedTime, dt, phase.current, hasSkirt);
    // A rigid skirt can't sit on a saddle: hide it and let the garment-coloured legs show.
    if (skirtMesh.current) skirtMesh.current.visible = a.action !== "ride";
    const p = pose.current;
    blendPose(p, target, dt);
    const g = j.current;
    if (g.root) g.root.position.y = p.bob;
    if (g.spine) g.spine.rotation.x = p.lean;
    if (g.head) g.head.rotation.x = p.headX - p.lean * 0.5;
    if (g.hipL) g.hipL.rotation.x = p.hipL;
    if (g.hipR) g.hipR.rotation.x = p.hipR;
    if (g.kneeL) g.kneeL.rotation.x = p.kneeL;
    if (g.kneeR) g.kneeR.rotation.x = p.kneeR;
    if (g.shoulderL) g.shoulderL.rotation.set(p.shoulderL, 0, p.spreadL);
    if (g.shoulderR) g.shoulderR.rotation.set(p.shoulderR, 0, -p.spreadR);
    if (g.elbowL) g.elbowL.rotation.x = p.elbowL;
    if (g.elbowR) g.elbowR.rotation.x = p.elbowR;
  });

  const top = material(outfit.top);
  const skin = material(outfit.skin, 0.75);
  const bottom = material(outfit.skirt ?? outfit.bottom);

  return (
    <group scale={scale}>
      <group ref={refs.root}>
        {/* Pelvis */}
        <mesh geometry={sphere()} material={bottom} position={[0, HIP_Y + 0.01, 0]} scale={[0.128 * build.width, 0.095, 0.092 * build.depth]} castShadow />
        <Leg side={1} outfit={outfit} limb={build.limb} hip={refs.hipL} knee={refs.kneeL} />
        <Leg side={-1} outfit={outfit} limb={build.limb} hip={refs.hipR} knee={refs.kneeR} />
        {hasSkirt && <mesh ref={skirtMesh} geometry={skirt()} material={bottom} scale={[build.width, 1, build.depth * 0.85]} castShadow />}

        <group ref={refs.spine} position={[0, HIP_Y + 0.02, 0]}>
          <mesh geometry={torso()} material={top} scale={[build.width, 1, 0.64 * build.depth]} castShadow />
          {outfit.drape && (
            <>
              {/* Pallu: across the front from the right hip to the left shoulder, then down the back */}
              <mesh geometry={capsule(0.065, 0.4)} material={material(outfit.drape)} position={[0.025, 0.28, 0.1 * build.depth]} rotation={[-0.12, 0, -0.62]} scale={[1, 1, 0.14]} castShadow />
              <mesh geometry={capsule(0.08, 0.34)} material={material(outfit.drape)} position={[0.1 * build.width, 0.24, -0.1 * build.depth]} scale={[1.2 * build.width, 1, 0.16]} castShadow />
            </>
          )}
          <mesh geometry={capsule(0.045, 0.06)} material={skin} position={[0, NECK_Y, 0]} castShadow />
          <group position={[0, NECK_Y + 0.03, 0.005]}>
            <group scale={1.1}>
              <Head ref={refs.head} outfit={outfit} />
            </group>
          </group>
          <Arm side={1} outfit={outfit} build={build} shoulder={refs.shoulderL} elbow={refs.elbowL} />
          <Arm side={-1} outfit={outfit} build={build} shoulder={refs.shoulderR} elbow={refs.elbowR} />
        </group>
      </group>
    </group>
  );
}
