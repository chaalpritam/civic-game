"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { BOUNDS, CITY, INNER, LAYOUT, roadXs, roadZs } from "./layout";
import { asphaltTexture, grassTexture, paverTexture } from "./textures";
import { InstancedParts, type Part } from "./Instanced";

const SLAB_Y = CITY.curb / 2;
const midX = (BOUNDS.minX + BOUNDS.maxX) / 2;
const midZ = (BOUNDS.minZ + BOUNDS.maxZ) / 2;
const halfX = (BOUNDS.maxX - BOUNDS.minX) / 2;
const halfZ = (BOUNDS.maxZ - BOUNDS.minZ) / 2;

/** Ground, road markings, raised footpath blocks, and the boundary walls. */
export function Streets() {
  const asphalt = useMemo(() => {
    const t = asphaltTexture().clone();
    t.repeat.set(60, 60);
    t.needsUpdate = true;
    return t;
  }, []);
  const paver = useMemo(() => {
    const t = paverTexture().clone();
    t.repeat.set(CITY.block, CITY.block);
    t.needsUpdate = true;
    return t;
  }, []);
  const grass = useMemo(() => {
    const t = grassTexture().clone();
    t.repeat.set(10, 10);
    t.needsUpdate = true;
    return t;
  }, []);

  const markings = useMemo(() => roadMarkings(), []);

  return (
    <group>
      {/* Ground / asphalt */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial map={asphalt} roughness={0.95} />
      </mesh>

      <InstancedParts parts={markings.dashes} castShadow={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f1efe6" roughness={0.8} />
      </InstancedParts>
      <InstancedParts parts={markings.zebra} castShadow={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f4f2ea" roughness={0.8} />
      </InstancedParts>

      {/* Raised blocks: footpath all round, lot inside */}
      {LAYOUT.blocks.map((b) => (
        <group key={b.id} position={[b.cx, 0, b.cz]}>
          <mesh position={[0, SLAB_Y, 0]} receiveShadow>
            <boxGeometry args={[CITY.block, CITY.curb, CITY.block]} />
            <meshStandardMaterial map={paver} roughness={0.9} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, CITY.curb + 0.006, 0]} receiveShadow>
            <planeGeometry args={[INNER, INNER]} />
            {b.kind === "park" || b.kind === "lake" ? (
              <meshStandardMaterial map={grass} roughness={1} />
            ) : (
              <meshStandardMaterial color={b.kind === "temple" ? "#d8c7a4" : b.kind === "market" ? "#bfae93" : "#cdb995"} roughness={1} />
            )}
          </mesh>
        </group>
      ))}

      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[300, 0.5, 300]} position={[0, -0.5, 0]} />
        {LAYOUT.blocks.map((b) => (
          <CuboidCollider key={b.id} args={[CITY.block / 2, SLAB_Y, CITY.block / 2]} position={[b.cx, SLAB_Y, b.cz]} />
        ))}
        {/* Invisible boundary around the city */}
        <CuboidCollider args={[halfX + 1, 10, 0.5]} position={[midX, 10, BOUNDS.minZ - 0.5]} />
        <CuboidCollider args={[halfX + 1, 10, 0.5]} position={[midX, 10, BOUNDS.maxZ + 0.5]} />
        <CuboidCollider args={[0.5, 10, halfZ + 1]} position={[BOUNDS.minX - 0.5, 10, midZ]} />
        <CuboidCollider args={[0.5, 10, halfZ + 1]} position={[BOUNDS.maxX + 0.5, 10, midZ]} />
      </RigidBody>
    </group>
  );
}

function roadMarkings() {
  const dashes: Part[] = [];
  const zebra: Part[] = [];
  const half = CITY.road / 2;
  const clear = half + 3.5; // keep the junction and its zebra crossings free of dashes

  for (const r of LAYOUT.roads) {
    const crossings = r.axis === "x" ? roadXs : roadZs;
    for (let t = r.from + 1; t < r.to - 1; t += 4) {
      const mid = t + 1;
      if (crossings.some((c) => Math.abs(mid - c) < clear)) continue;
      dashes.push(
        r.axis === "x"
          ? { p: [mid, 0.01, r.center], s: [2, 0.02, 0.15] }
          : { p: [r.center, 0.01, mid], s: [0.15, 0.02, 2] },
      );
    }
  }

  // Zebra crossings on each approach to each junction.
  for (const cx of roadXs) {
    for (const cz of roadZs) {
      const approaches: [number, number][] = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (const [dx, dz] of approaches) {
        const ax = cx + dx * (half + 1.6);
        const az = cz + dz * (half + 1.6);
        if (ax < BOUNDS.minX || ax > BOUNDS.maxX || az < BOUNDS.minZ || az > BOUNDS.maxZ) continue;
        for (let k = -4; k <= 4; k++) {
          const off = k * 1.05;
          // Stripes run along the road; they are laid out across its width.
          zebra.push(
            dx !== 0
              ? { p: [ax, 0.012, cz + off], s: [2.6, 0.02, 0.55] }
              : { p: [cx + off, 0.012, az], s: [0.55, 0.02, 2.6] },
          );
        }
      }
    }
  }
  return { dashes, zebra };
}
