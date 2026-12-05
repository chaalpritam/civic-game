"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Mesh, MeshStandardMaterial } from "three";
import { CITY, LAKE, LAYOUT } from "./layout";
import { InstancedParts, type Part } from "./Instanced";

const BASE = CITY.curb;
const RAIL_POSTS = 48;
const COLLIDER_SEGMENTS = 24;

/** Eri Karai Lake: water inside a stone edge, a railing, and a paved path around it. */
export function Lake() {
  const lake = LAYOUT.blocks.find((b) => b.kind === "lake")!;
  const water = useRef<Mesh>(null);

  // Railing: posts round the edge, with rails between them.
  const rail = useMemo(() => {
    const posts: Part[] = [];
    const bars: Part[] = [];
    const r = LAKE.r + 0.45;
    const seg = (2 * Math.PI * r) / RAIL_POSTS;
    for (let i = 0; i < RAIL_POSTS; i++) {
      const a = (i / RAIL_POSTS) * Math.PI * 2;
      posts.push({ p: [Math.cos(a) * r, 0.5, Math.sin(a) * r], s: [1, 1, 1] });
      const m = a + Math.PI / RAIL_POSTS;
      for (const y of [0.55, 0.95]) bars.push({ p: [Math.cos(m) * r, y, Math.sin(m) * r], r: [0, -m, 0], s: [0.06, 0.06, seg] });
    }
    return { posts, bars };
  }, []);

  // Colliders: a ring of boxes along the railing keeps everyone out of the water.
  const walls = useMemo(() => {
    const r = LAKE.r + 0.45;
    const len = (2 * Math.PI * r) / COLLIDER_SEGMENTS + 0.3;
    return Array.from({ length: COLLIDER_SEGMENTS }, (_, i) => {
      const a = ((i + 0.5) / COLLIDER_SEGMENTS) * Math.PI * 2;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, rot: -a };
    }).map((w) => ({ ...w, len }));
  }, []);

  useFrame(({ clock }) => {
    // A gentle shimmer on the water.
    const m = water.current?.material as MeshStandardMaterial | undefined;
    if (m) m.roughness = 0.18 + Math.sin(clock.elapsedTime * 0.8) * 0.05;
  });

  return (
    <group position={[lake.cx, BASE, lake.cz]}>
      {/* Path round the lake */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0]} receiveShadow>
        <ringGeometry args={[LAKE.r + 0.6, LAKE.path, 64]} />
        <meshStandardMaterial color="#d9cfbd" roughness={1} />
      </mesh>
      {/* Stone edge */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[LAKE.r + 0.6, LAKE.r + 0.7, 0.16, 64, 1, true]} />
        <meshStandardMaterial color="#9e9384" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.1, 0]}>
        <ringGeometry args={[LAKE.r, LAKE.r + 0.6, 64]} />
        <meshStandardMaterial color="#b0a596" roughness={1} />
      </mesh>
      {/* Water, sitting a little below the edge */}
      <mesh ref={water} rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
        <circleGeometry args={[LAKE.r, 64]} />
        <meshStandardMaterial color="#2f7fb8" roughness={0.2} metalness={0.15} transparent opacity={0.92} />
      </mesh>
      {/* Lotus leaves */}
      {[
        [4, 3],
        [-5, 5.5],
        [6.5, -4],
        [-3, -7],
        [-8, -1],
      ].map(([x, z], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.05, z]}>
          <circleGeometry args={[0.55 + (i % 2) * 0.2, 10]} />
          <meshStandardMaterial color="#3f8f46" />
        </mesh>
      ))}

      <InstancedParts parts={rail.posts}>
        <cylinderGeometry args={[0.05, 0.05, 1, 6]} />
        <meshStandardMaterial color="#5f6b73" metalness={0.4} roughness={0.5} />
      </InstancedParts>
      <InstancedParts parts={rail.bars}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#5f6b73" metalness={0.4} roughness={0.5} />
      </InstancedParts>

      <RigidBody type="fixed" colliders={false}>
        {walls.map((w, i) => (
          <CuboidCollider key={i} args={[0.15, 0.7, w.len / 2]} position={[w.x, 0.7, w.z]} rotation={[0, w.rot, 0]} />
        ))}
      </RigidBody>
    </group>
  );
}
