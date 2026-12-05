"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { CITY, LAYOUT, mulberry32 } from "./layout";
import { InstancedParts, type Part } from "./Instanced";

const BASE = CITY.curb;
const CANOPIES = ["#e76f51", "#2a9d8f", "#e9c46a", "#d62828", "#3a86ff", "#8338ec", "#f4a261"];
/** Produce colours: tomatoes, bananas, greens, onions, brinjal, marigolds. */
const PRODUCE = ["#d62828", "#f6d55c", "#4c9a2a", "#c8553d", "#5e2b7e", "#ff9f1c"];

const COLS = [-10, 0, 10];
const ROWS = [-11, -3.7, 3.7, 11];
const STALL = { w: 4.4, d: 2.2, table: 0.9, canopy: 2.5 };

/** The stalls of Eri Karai Market, laid out in rows with aisles between them. */
export function stallPositions() {
  const market = LAYOUT.blocks.find((b) => b.kind === "market")!;
  return ROWS.flatMap((z) => COLS.map((x) => ({ x: market.cx + x, z: market.cz + z })));
}

export function Market() {
  const stalls = useMemo(() => stallPositions(), []);
  const parts = useMemo(() => {
    const rand = mulberry32(31);
    const poles: Part[] = [];
    const tables: Part[] = [];
    const canopies: Part[] = [];
    const produce: Part[] = [];
    for (const s of stalls) {
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        poles.push({ p: [s.x + (dx * STALL.w) / 2, BASE + STALL.canopy / 2, s.z + (dz * STALL.d) / 2], s: [1, STALL.canopy, 1] });
      }
      tables.push({ p: [s.x, BASE + STALL.table / 2, s.z], s: [STALL.w - 0.3, STALL.table, STALL.d - 0.4], c: "#8d6e63" });
      // Sloped cloth canopy, higher at the back.
      canopies.push({
        p: [s.x, BASE + STALL.canopy + 0.15, s.z],
        r: [0.12, 0, 0],
        s: [STALL.w + 0.5, 0.06, STALL.d + 0.6],
        c: CANOPIES[Math.floor(rand() * CANOPIES.length)],
      });
      // Heaps of produce in baskets along the table.
      for (let i = 0; i < 4; i++) {
        produce.push({
          p: [s.x - STALL.w / 2 + 0.7 + i * ((STALL.w - 1.4) / 3), BASE + STALL.table + 0.16, s.z + (rand() - 0.5) * 0.5],
          s: [0.42, 0.26, 0.42],
          c: PRODUCE[Math.floor(rand() * PRODUCE.length)],
        });
      }
    }
    return { poles, tables, canopies, produce };
  }, [stalls]);

  return (
    <group>
      <InstancedParts parts={parts.poles}>
        <cylinderGeometry args={[0.05, 0.05, 1, 6]} />
        <meshStandardMaterial color="#6d5843" roughness={1} />
      </InstancedParts>
      <InstancedParts parts={parts.tables}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </InstancedParts>
      <InstancedParts parts={parts.canopies}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </InstancedParts>
      <InstancedParts parts={parts.produce}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} flatShading />
      </InstancedParts>
      <RigidBody type="fixed" colliders={false}>
        {stalls.map((s, i) => (
          <CuboidCollider key={i} args={[STALL.w / 2 - 0.15, 0.6, STALL.d / 2 - 0.2]} position={[s.x, BASE + 0.6, s.z]} />
        ))}
      </RigidBody>
    </group>
  );
}
