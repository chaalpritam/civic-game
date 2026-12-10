"use client";

import { useMemo } from "react";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import { Color } from "three";
import type { MapAreaData, MapBuilding } from "@civic/shared";
import { InstancedParts, type Part } from "../world/Instanced";
import { placeProps } from "./props";

const LEAF_A = new Color("#3d7a36");
const LEAF_B = new Color("#79a83f");

/** Instanced parts for everything placed, so the whole set is a few draw calls. */
function parts(p: ReturnType<typeof placeProps>) {
  const c = new Color();
  const trunks: Part[] = [];
  const canopies: Part[] = [];
  for (const t of p.trees) {
    const s = 0.8 + t.t * 0.5;
    const leaf = "#" + c.copy(LEAF_A).lerp(LEAF_B, t.t).getHexString();
    trunks.push({ p: [t.x, 2.3 * s, t.z], s: [s * 1.1, 4.6 * s, s * 1.1] });
    canopies.push({ p: [t.x, 5.5 * s, t.z], s: [2.6 * s, 1.5 * s, 2.6 * s], r: [0, t.rot, 0], c: leaf });
    canopies.push({ p: [t.x + 0.7 * s, 6.4 * s, t.z - 0.4 * s], s: [1.6 * s, 1.1 * s, 1.6 * s], r: [0.4, t.rot, 0], c: leaf });
  }

  // Each item is a few boxes in its own frame (x across, z toward the road), turned by rot.
  const boxes: Part[] = [];
  const add = (x: number, z: number, rot: number, local: [number, number, number], size: [number, number, number], colour: string) => {
    const [lx, ly, lz] = local;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    boxes.push({ p: [x + lx * cos + lz * sin, ly, z - lx * sin + lz * cos], r: [0, rot, 0], s: size, c: colour });
  };
  for (const b of p.benches) {
    add(b.x, b.z, b.rot, [0, 0.45, 0], [1.8, 0.08, 0.5], "#8a5a3b");
    add(b.x, b.z, b.rot, [0, 0.78, -0.22], [1.8, 0.45, 0.06], "#8a5a3b");
    for (const lx of [-0.75, 0.75]) add(b.x, b.z, b.rot, [lx, 0.22, 0], [0.08, 0.44, 0.45], "#3a3a3a");
  }
  for (const b of p.bins) {
    add(b.x, b.z, b.rot, [-0.33, 0.45, 0], [0.6, 0.9, 0.6], "#2f9e44");
    add(b.x, b.z, b.rot, [0.33, 0.45, 0], [0.6, 0.9, 0.6], "#1c7ed6");
  }
  for (const s of p.shelters) {
    add(s.x, s.z, s.rot, [0, 2.6, 0], [4, 0.12, 1.8], "#2f6f8f");
    add(s.x, s.z, s.rot, [0, 1.3, -0.85], [4, 2.5, 0.08], "#cfd8dc");
    for (const lx of [-1.9, 1.9]) add(s.x, s.z, s.rot, [lx, 1.3, 0.8], [0.1, 2.6, 0.1], "#5f6b73");
    add(s.x, s.z, s.rot, [0, 0.45, -0.55], [3, 0.08, 0.45], "#8a5a3b");
  }
  for (const s of p.signals) {
    add(s.x, s.z, s.rot, [0, 1.8, 0], [0.12, 3.6, 0.12], "#3a3f44");
    add(s.x, s.z, s.rot, [0, 3.7, 0.1], [0.34, 0.95, 0.3], "#1f2326");
    add(s.x, s.z, s.rot, [0, 4.0, 0.26], [0.18, 0.18, 0.04], "#e03131");
    add(s.x, s.z, s.rot, [0, 3.7, 0.26], [0.18, 0.18, 0.04], "#f59f00");
    add(s.x, s.z, s.rot, [0, 3.4, 0.26], [0.18, 0.18, 0.04], "#2f9e44");
  }

  // Zebra crossings: bars along the road, stepping across its width.
  const stripes: Part[] = [];
  for (const k of p.crossings) {
    const across = [Math.sin(k.rot), Math.cos(k.rot)];
    for (let o = -k.width / 2 + 0.5; o <= k.width / 2 - 0.4; o += 1) {
      stripes.push({ p: [k.x + across[0] * o, 0.045, k.z + across[1] * o], r: [0, k.rot, 0], s: [3, 0.01, 0.5] });
    }
  }
  return { trunks, canopies, boxes, stripes };
}

/** Trees, benches, twin bins, bus shelters, traffic lights and zebra crossings for a real place. */
export function RealProps({ area, buildings, keepClear }: { area: MapAreaData; buildings: MapBuilding[]; keepClear?: readonly { x: number; z: number }[] }) {
  const placed = useMemo(() => placeProps(area, buildings, keepClear), [area, buildings, keepClear]);
  const p = useMemo(() => parts(placed), [placed]);

  return (
    <group>
      <InstancedParts parts={p.trunks}>
        <cylinderGeometry args={[0.14, 0.22, 1, 7]} />
        <meshStandardMaterial color="#6b4f3a" roughness={1} />
      </InstancedParts>
      <InstancedParts parts={p.canopies}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} flatShading />
      </InstancedParts>
      <InstancedParts parts={p.boxes}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.7} />
      </InstancedParts>
      <InstancedParts parts={p.stripes} castShadow={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f4f4f0" roughness={0.8} polygonOffset polygonOffsetFactor={-8} polygonOffsetUnits={-32} />
      </InstancedParts>

      <RigidBody type="fixed" colliders={false}>
        {placed.trees.map((t, i) => (
          <CylinderCollider key={`t${i}`} args={[2.3, 0.26]} position={[t.x, 2.3, t.z]} />
        ))}
        {placed.benches.map((b, i) => (
          <CuboidCollider key={`b${i}`} args={[0.9, 0.5, 0.3]} position={[b.x, 0.5, b.z]} rotation={[0, b.rot, 0]} />
        ))}
        {placed.bins.map((b, i) => (
          <CuboidCollider key={`w${i}`} args={[0.65, 0.45, 0.32]} position={[b.x, 0.45, b.z]} rotation={[0, b.rot, 0]} />
        ))}
        {placed.shelters.map((s, i) => (
          <CuboidCollider key={`s${i}`} args={[2, 1.3, 0.1]} position={[s.x - Math.sin(s.rot) * 0.85, 1.3, s.z - Math.cos(s.rot) * 0.85]} rotation={[0, s.rot, 0]} />
        ))}
        {placed.signals.map((s, i) => (
          <CylinderCollider key={`g${i}`} args={[1.8, 0.12]} position={[s.x, 1.8, s.z]} />
        ))}
      </RigidBody>
    </group>
  );
}
