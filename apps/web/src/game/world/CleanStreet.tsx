"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { useProgress } from "../core/progress";
import { CITY } from "./layout";
import { InstancedParts, type Part } from "./Instanced";
import { kolamTexture } from "./textures";

const BASE = CITY.curb;
const FLAG_COLORS = ["#e53935", "#fdd835", "#43a047", "#1e88e5", "#fb8c00", "#d81b60"];
const MARIGOLD = ["#ff9800", "#ffb300", "#fb8c00", "#ffd54f"];

/** Footpath planters along Bharathi Street, against the hedge and the shopfronts. */
const PLANTERS: { x: number; z: number }[] = [
  { x: -8.5, z: 17.35 },
  { x: -12.5, z: 17.35 },
  { x: -8, z: 32.65 },
  { x: 8, z: 32.65 },
];

const POLE_Y = BASE + 5.2;
const SAG = 0.7;

/** Flags strung between two points with a catenary-like sag. */
function strand(ax: number, az: number, bx: number, bz: number, seed: number) {
  const flags: Part[] = [];
  const string: Part[] = [];
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.floor(len / 0.6);
  const rot = Math.atan2(bx - ax, bz - az);
  const yAt = (t: number) => POLE_Y - SAG * 4 * t * (1 - t);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    flags.push({ p: [x, yAt(t) - 0.17, z], r: [Math.PI, rot, 0, "YXZ"], s: [0.15, 1, 1], c: FLAG_COLORS[(i + seed) % FLAG_COLORS.length] });
  }
  for (let i = 0; i < n; i++) {
    const t0 = i / n;
    const t1 = (i + 1) / n;
    const x = ax + (bx - ax) * ((t0 + t1) / 2);
    const z = az + (bz - az) * ((t0 + t1) / 2);
    const dy = yAt(t1) - yAt(t0);
    const seg = len / n;
    string.push({ p: [x, (yAt(t0) + yAt(t1)) / 2, z], r: [Math.atan2(-dy, seg), rot, 0, "YXZ"], s: [0.015, 0.015, Math.hypot(seg, dy)] });
  }
  return { flags, string };
}

function buntingParts() {
  const flags: Part[] = [];
  const string: Part[] = [];
  const add = (r: { flags: Part[]; string: Part[] }) => {
    flags.push(...r.flags);
    string.push(...r.string);
  };
  // Along the street, pole to pole, on both footpaths of the park block.
  for (const z of [19.45, 30.55]) {
    add(strand(-14, z, 0, z, 0));
    add(strand(0, z, 14, z, 2));
  }
  // Across the street.
  [-14, 0, 14].forEach((x, i) => add(strand(x, 19.45, x, 30.55, i)));
  return { flags, string };
}

function plantParts() {
  const flowers: Part[] = [];
  PLANTERS.forEach((p, k) => {
    for (let i = 0; i < 9; i++) {
      const fx = p.x - 0.48 + (i % 5) * 0.24 + (i >= 5 ? 0.12 : 0);
      const fz = p.z + (i >= 5 ? 0.09 : -0.09);
      flowers.push({ p: [fx, BASE + 0.62, fz], s: [0.13, 0.11, 0.13], c: MARIGOLD[(i + k) % MARIGOLD.length] });
    }
  });
  return flowers;
}

/** What Bharathi Street gains once it has been cleaned up. */
export function CleanStreet() {
  const clean = useProgress((s) => s.world.bharathiClean);
  const bunting = useMemo(buntingParts, []);
  const flowers = useMemo(plantParts, []);
  if (!clean) return null;
  return (
    <group>
      <InstancedParts parts={bunting.flags} castShadow={false}>
        <coneGeometry args={[0.18, 0.34, 3]} />
        <meshStandardMaterial color="#ffffff" roughness={0.7} side={2} />
      </InstancedParts>
      <InstancedParts parts={bunting.string} castShadow={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#efe6d2" />
      </InstancedParts>

      {PLANTERS.map((p, i) => (
        <group key={i} position={[p.x, BASE, p.z]}>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 0.44, 0.5]} />
            <meshStandardMaterial color="#b5532f" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[1.2, 0.04, 0.4]} />
            <meshStandardMaterial color="#4e342e" />
          </mesh>
          <mesh position={[0, 0.52, 0]} scale={[0.6, 0.12, 0.18]}>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#3f7f3a" flatShading />
          </mesh>
        </group>
      ))}
      <InstancedParts parts={flowers}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} flatShading />
      </InstancedParts>

      <mesh rotation-x={-Math.PI / 2} position={[5.2, BASE + 0.012, 18.5]} renderOrder={1}>
        <planeGeometry args={[1.9, 1.9]} />
        <meshBasicMaterial map={kolamTexture()} transparent depthWrite={false} opacity={0.9} />
      </mesh>

      <RigidBody type="fixed" colliders={false}>
        {PLANTERS.map((p, i) => (
          <CuboidCollider key={i} args={[0.65, 0.3, 0.25]} position={[p.x, BASE + 0.3, p.z]} />
        ))}
      </RigidBody>
    </group>
  );
}
