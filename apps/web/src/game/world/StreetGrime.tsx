"use client";

import { useEffect, useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { MeshBasicMaterial } from "three";
import { useProgress } from "../core/progress";
import { HEAP, LITTER, useCleanup } from "../missions/cleanup";
import { groundY } from "./layout";
import { InstancedParts, type Part } from "./Instanced";

const STAIN_OPACITY = 0.4;

/** Stain spots along Bharathi Street: under each piece of litter, plus a few more. */
function stainParts(): Part[] {
  const spots: [number, number, number][] = [
    ...LITTER.map((l): [number, number, number] => [l.x + 0.3, l.z - 0.2, 1.1]),
    [-6, 19.2, 1.4], [-3.5, 21.2, 1.8], [-6.8, 21.4, 1.2], [8, 19, 0.9], [22, 18.6, 1.0],
    [-27, 18.4, 1.2], [-12, 30.8, 1.3], [6, 31.2, 1.0], [30, 31.5, 1.1], [-33, 31.0, 0.9],
  ];
  return spots.map(([x, z, s], i) => ({
    p: [x, groundY(x, z) + 0.008 + i * 0.0002, z],
    r: [-Math.PI / 2, 0, i * 1.3],
    s: [s, s * 0.7, 1],
  }));
}

const BAGS: { p: [number, number, number]; s: number; c: string }[] = [
  { p: [0, 0.35, 0], s: 0.5, c: "#1d1f22" },
  { p: [0.55, 0.28, 0.15], s: 0.4, c: "#2e4d2e" },
  { p: [-0.5, 0.26, -0.1], s: 0.38, c: "#1d1f22" },
  { p: [0.15, 0.7, -0.05], s: 0.34, c: "#24476b" },
  { p: [-0.25, 0.22, 0.45], s: 0.3, c: "#4a3b2a" },
  { p: [0.4, 0.2, -0.45], s: 0.28, c: "#1d1f22" },
];

/** Overflowing garbage heap in the gutter. */
function GarbageHeap() {
  return (
    <group position={[HEAP.x, 0, HEAP.z]}>
      {BAGS.map((b, i) => (
        <mesh key={i} position={b.p} scale={[b.s * 1.15, b.s, b.s]} castShadow receiveShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={b.c} roughness={0.55} flatShading />
        </mesh>
      ))}
      {[
        [-0.9, 0.04, 0.3, "#e53935"],
        [0.9, 0.04, -0.2, "#f5f0e6"],
        [0.2, 0.04, 0.8, "#9fd3e6"],
        [-0.6, 0.04, -0.7, "#e8c930"],
      ].map(([x, y, z, c], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]} rotation-y={i} castShadow>
          <boxGeometry args={[0.25, 0.06, 0.18]} />
          <meshStandardMaterial color={c as string} />
        </mesh>
      ))}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.9, 0.45, 0.7]} position={[0, 0.45, 0]} />
      </RigidBody>
    </group>
  );
}

/** Dirt that comes with the litter: fades as waste is sorted, gone once the street is clean. */
export function StreetGrime() {
  const clean = useProgress((s) => s.world.bharathiClean);
  const sorted = useCleanup((s) => s.sorted);
  const parts = useMemo(stainParts, []);
  const material = useMemo(
    () => new MeshBasicMaterial({ color: "#3b3025", transparent: true, opacity: STAIN_OPACITY, depthWrite: false }),
    [],
  );
  useEffect(() => {
    material.opacity = STAIN_OPACITY * (1 - sorted / LITTER.length);
  }, [material, sorted]);

  if (clean) return null;
  return (
    <>
      <InstancedParts parts={parts} castShadow={false} receiveShadow={false}>
        <circleGeometry args={[0.5, 14]} />
        <primitive object={material} attach="material" />
      </InstancedParts>
      <GarbageHeap />
    </>
  );
}
