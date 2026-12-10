"use client";

import { useMemo } from "react";
import { FOOTPATH_WIDTH, areaRoomId, walker, type MapAreaData, type Spot } from "@civic/shared";
import { useSharedWorld } from "../net/world";
import { useAreaMissions } from "../missions/area";
import { useRealWorld } from "../real/store";
import { InstancedParts, type Part } from "./Instanced";
import { activeWorld } from "./active";

const COLORS = ["#ffd54f", "#ff7043", "#f06292", "#81c784", "#4fc3f7", "#fff59d"];
/** Anchor height at each end of a string, and how far it sags in the middle. */
const HIGH = 5.6;
const SAG = 0.9;
/** A string every this many metres, along the stretch this far either side of the bins. */
const EVERY = 7;
const STRETCH = 90;

/** Zig-zag strings of bulbs across the clean-up street, near Meena's sorting bins. */
function bulbs(area: MapAreaData, street: string, near: Spot): Part[] {
  const parts: Part[] = [];
  let n = 0;
  for (const road of area.roads) {
    if (road.name !== street) continue;
    const path = walker(road.points);
    const reach = road.width / 2 + FOOTPATH_WIDTH;
    for (let s = EVERY / 2; s < path.length - 3; s += EVERY) {
      const [x0, z0] = path.at(s);
      if (Math.hypot(x0 - near.x, z0 - near.z) > STRETCH) continue;
      // Each string crosses the road diagonally, from one footpath's outer edge to the other's.
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const [x, z, ux, uz] = path.at(Math.min(path.length, s + 3 * t));
        const across = -reach + 2 * reach * t;
        const px = x - uz * across;
        const pz = z + ux * across;
        const y = activeWorld().groundY(px, pz) + HIGH - SAG * 4 * t * (1 - t);
        parts.push({ p: [px, y, pz], s: [1, 1, 1], c: COLORS[n++ % COLORS.length] });
      }
    }
  }
  return parts;
}

/** Festival lights: the area's community challenge reward, shown to everyone once it is complete. */
export function FestivalLights() {
  const area = useRealWorld((s) => s.area);
  const cleanup = useAreaMissions((s) => s.missions.cleanup);
  const lit = useSharedWorld((s) => !!area && s.area === areaRoomId(area.tile) && s.challenge?.completedAt != null);
  const parts = useMemo(() => (area && cleanup ? bulbs(area, cleanup.street, cleanup.host) : []), [area, cleanup]);
  if (!lit || !parts.length) return null;
  return (
    <InstancedParts parts={parts} castShadow={false} receiveShadow={false}>
      <sphereGeometry args={[0.09, 8, 6]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </InstancedParts>
  );
}
