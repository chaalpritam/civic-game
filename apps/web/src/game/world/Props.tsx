"use client";

import { useMemo } from "react";
import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import { Color } from "three";
import { CITY, LAYOUT, type Vehicle } from "./layout";
import { InstancedParts, type Part } from "./Instanced";

const BASE = CITY.curb;
const LEAF_A = new Color("#3d7a36");
const LEAF_B = new Color("#79a83f");

function streetFurniture() {
  const poles: Part[] = [];
  const arms: Part[] = [];
  const lamps: Part[] = [];
  for (const l of LAYOUT.lights) {
    const sx = Math.sin(l.rot);
    const sz = Math.cos(l.rot);
    poles.push({ p: [l.x, BASE + 3, l.z], s: [1, 6, 1] });
    arms.push({ p: [l.x + sx * 0.7, BASE + 5.9, l.z + sz * 0.7], r: [0, l.rot, 0], s: [0.08, 0.08, 1.5] });
    lamps.push({ p: [l.x + sx * 1.35, BASE + 5.8, l.z + sz * 1.35], r: [0, l.rot, 0], s: [0.34, 0.12, 0.62] });
  }

  const trunks: Part[] = [];
  const canopies: Part[] = [];
  const c = new Color();
  for (const t of LAYOUT.trees) {
    const s = t.scale;
    // Tall trunks and high canopies (like Chennai's rain trees) keep the
    // third-person camera below the leaves when walking the footpaths.
    trunks.push({ p: [t.x, BASE + 2.3 * s, t.z], s: [s * 1.1, 4.6 * s, s * 1.1] });
    const leaf = "#" + c.copy(LEAF_A).lerp(LEAF_B, t.tint).getHexString();
    canopies.push({ p: [t.x, BASE + 5.5 * s, t.z], s: [2.6 * s, 1.5 * s, 2.6 * s], r: [0, t.tint * 6, 0], c: leaf });
    canopies.push({ p: [t.x + 0.7 * s, BASE + 6.4 * s, t.z - 0.4 * s], s: [1.6 * s, 1.1 * s, 1.6 * s], r: [0.4, t.tint * 3, 0], c: leaf });
  }

  // Twin bins: green for wet waste, blue for dry.
  const bins: Part[] = [];
  for (const b of LAYOUT.bins) {
    const tx = Math.cos(b.rot);
    const tz = -Math.sin(b.rot);
    bins.push({ p: [b.x - tx * 0.33, BASE + 0.45, b.z - tz * 0.33], r: [0, b.rot, 0], s: [0.6, 0.9, 0.6], c: "#2f9e44" });
    bins.push({ p: [b.x + tx * 0.33, BASE + 0.45, b.z + tz * 0.33], r: [0, b.rot, 0], s: [0.6, 0.9, 0.6], c: "#1c7ed6" });
  }
  return { poles, arms, lamps, trunks, canopies, bins };
}

export function StreetProps() {
  const parts = useMemo(() => streetFurniture(), []);
  return (
    <group>
      <InstancedParts parts={parts.poles}>
        <cylinderGeometry args={[0.07, 0.1, 1, 8]} />
        <meshStandardMaterial color="#5f6b73" metalness={0.5} roughness={0.5} />
      </InstancedParts>
      <InstancedParts parts={parts.arms}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#5f6b73" metalness={0.5} roughness={0.5} />
      </InstancedParts>
      <InstancedParts parts={parts.lamps} castShadow={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#fff6dc" emissive="#ffe7a8" emissiveIntensity={0.5} />
      </InstancedParts>
      <InstancedParts parts={parts.trunks}>
        <cylinderGeometry args={[0.14, 0.22, 1, 7]} />
        <meshStandardMaterial color="#6b4f3a" roughness={1} />
      </InstancedParts>
      <InstancedParts parts={parts.canopies}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} flatShading />
      </InstancedParts>
      <InstancedParts parts={parts.bins}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.6} />
      </InstancedParts>

      {LAYOUT.benches.map((b, i) => (
        <group key={i} position={[b.x, BASE, b.z]} rotation-y={b.rot}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 0.08, 0.5]} />
            <meshStandardMaterial color="#8a5a3b" />
          </mesh>
          <mesh position={[0, 0.78, -0.22]} castShadow>
            <boxGeometry args={[1.8, 0.45, 0.06]} />
            <meshStandardMaterial color="#8a5a3b" />
          </mesh>
          {[-0.75, 0.75].map((x) => (
            <mesh key={x} position={[x, 0.22, 0]} castShadow>
              <boxGeometry args={[0.08, 0.44, 0.45]} />
              <meshStandardMaterial color="#3a3a3a" metalness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      <RigidBody type="fixed" colliders={false}>
        {LAYOUT.lights.map((l, i) => (
          <CylinderCollider key={`l${i}`} args={[3, 0.12]} position={[l.x, BASE + 3, l.z]} />
        ))}
        {LAYOUT.trees.map((t, i) => (
          <CylinderCollider key={`t${i}`} args={[2.3, 0.26 * t.scale]} position={[t.x, BASE + 2.3, t.z]} />
        ))}
        {LAYOUT.bins.map((b, i) => (
          <CuboidCollider key={`b${i}`} args={[0.65, 0.45, 0.32]} position={[b.x, BASE + 0.45, b.z]} rotation={[0, b.rot, 0]} />
        ))}
        {LAYOUT.benches.map((b, i) => (
          <CuboidCollider key={`n${i}`} args={[0.9, 0.5, 0.3]} position={[b.x, BASE + 0.5, b.z]} rotation={[0, b.rot, 0]} />
        ))}
      </RigidBody>
    </group>
  );
}

function Wheel({ x, z, r = 0.3 }: { x: number; z: number; r?: number }) {
  return (
    <mesh position={[x, r, z]} rotation-z={Math.PI / 2} castShadow>
      <cylinderGeometry args={[r, r, 0.22, 14]} />
      <meshStandardMaterial color="#1b1b1b" roughness={0.9} />
    </mesh>
  );
}

/** Chennai auto-rickshaw: yellow body, black canopy, three wheels. */
export function AutoRickshaw({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, 0.62, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.55, 2.0]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.95, 1.05]} castShadow>
        <boxGeometry args={[0.75, 1.0, 0.45]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.32, 0.95]} rotation-x={-0.35} castShadow>
        <boxGeometry args={[1.2, 0.05, 0.5]} />
        <meshStandardMaterial color="#9fc6d6" roughness={0.1} metalness={0.3} transparent opacity={0.6} />
      </mesh>
      <mesh position={[0, 1.74, -0.15]} castShadow>
        <boxGeometry args={[1.42, 0.08, 2.2]} />
        <meshStandardMaterial color="#141414" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.3, -1.15]} castShadow>
        <boxGeometry args={[1.32, 0.9, 0.08]} />
        <meshStandardMaterial color="#141414" roughness={0.8} />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 1.3, 0.75]}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />
          <meshStandardMaterial color="#141414" />
        </mesh>
      ))}
      <mesh position={[0, 0.85, -0.55]}>
        <boxGeometry args={[1.1, 0.12, 0.6]} />
        <meshStandardMaterial color="#2b2b2b" />
      </mesh>
      <Wheel x={0} z={1.2} r={0.26} />
      <Wheel x={-0.6} z={-0.75} r={0.26} />
      <Wheel x={0.6} z={-0.75} r={0.26} />
    </group>
  );
}

export function Car({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.62, 4.1]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.18, -0.25]} castShadow>
        <boxGeometry args={[1.6, 0.55, 2.1]} />
        <meshStandardMaterial color="#2a3640" roughness={0.15} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.47, -0.25]} castShadow>
        <boxGeometry args={[1.62, 0.05, 2.0]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.3} />
      </mesh>
      <Wheel x={-0.85} z={1.3} />
      <Wheel x={0.85} z={1.3} />
      <Wheel x={-0.85} z={-1.3} />
      <Wheel x={0.85} z={-1.3} />
    </group>
  );
}

function ParkedVehicle({ v }: { v: Vehicle }) {
  const size: [number, number, number] = v.kind === "auto" ? [0.72, 0.9, 1.4] : [0.92, 0.75, 2.08];
  return (
    <RigidBody type="fixed" colliders={false} position={[v.x, 0, v.z]} rotation={[0, v.rot, 0]}>
      {v.kind === "auto" ? <AutoRickshaw color={v.color} /> : <Car color={v.color} />}
      <CuboidCollider args={size} position={[0, size[1], 0]} />
    </RigidBody>
  );
}

export function Vehicles() {
  return (
    <group>
      {LAYOUT.vehicles.map((v, i) => (
        <ParkedVehicle key={i} v={v} />
      ))}
    </group>
  );
}
