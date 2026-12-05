"use client";

import { useMemo } from "react";
import { useSharedWorld } from "../net/world";
import { InstancedParts, type Part } from "./Instanced";
import { CITY, PITCH } from "./layout";

const BASE = CITY.curb;
const COLORS = ["#ffd54f", "#ff7043", "#f06292", "#81c784", "#4fc3f7", "#fff59d"];
/** Anchor height at each end of a string, and how far it sags in the middle. */
const HIGH = 5.6;
const SAG = 0.9;
/** Strings span from the far side of one footpath to the other. */
const REACH = CITY.road / 2 + CITY.sidewalk;

/** Zig-zag strings of bulbs across the four streets around the park. */
function bulbs(): Part[] {
  const parts: Part[] = [];
  const road = PITCH / 2; // the park's surrounding roads sit at ±25
  let n = 0;
  for (const side of [-1, 1]) {
    for (const axis of ["x", "z"] as const) {
      for (let along = -21; along <= 21; along += 6) {
        // Each string crosses the road diagonally: (along, -REACH) → (along + 3, +REACH).
        const steps = 22;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const a = along + 3 * t;
          const across = road * side - REACH + 2 * REACH * t;
          const y = BASE + HIGH - SAG * 4 * t * (1 - t);
          const [x, z] = axis === "x" ? [a, across] : [across, a];
          parts.push({ p: [x, y, z], s: [1, 1, 1], c: COLORS[n++ % COLORS.length] });
        }
      }
    }
  }
  return parts;
}

/** Festival lights: the community challenge's reward, shown to everyone once it is complete. */
export function FestivalLights() {
  const lit = useSharedWorld((s) => s.challenge?.completedAt != null);
  const parts = useMemo(() => bulbs(), []);
  if (!lit) return null;
  return (
    <InstancedParts parts={parts}>
      <sphereGeometry args={[0.09, 8, 6]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </InstancedParts>
  );
}
