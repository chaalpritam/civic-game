"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import type { MapAreaData, MapRoad, Point } from "@civic/shared";
import { asphaltTexture, grassTexture, paverTexture } from "../world/textures";
import { polygonGeometry, ribbonGeometry } from "./geometry";

/** Footpath on each side of a driven road, matching the filler buildings' setback. */
export const FOOTPATH = 2.4;
const GROUND = "#cbbd9f";

const driven = (r: MapRoad) => r.kind === "major" || r.kind === "street" || r.kind === "service";

const AREA_COLOURS: Record<string, string> = {
  park: "#ffffff",
  grass: "#ffffff",
  wood: "#c6dab5",
  pitch: "#d9e8c5",
  playground: "#e8d8b4",
  parking: "#9a9a96",
  cemetery: "#d3dcc4",
  plaza: "#e3dccd",
};
const GRASSY = new Set(["park", "grass", "wood", "pitch", "cemetery"]);

function texture(make: () => import("three").Texture) {
  const t = make().clone();
  t.needsUpdate = true;
  return t;
}

/** Dashes along a road's centre line: 3 m on, 3 m off. */
function dashes(roads: MapRoad[]) {
  const out: { points: Point[]; width: number }[] = [];
  for (const r of roads) {
    let carry = 0;
    for (let i = 0; i < r.points.length - 1; i++) {
      const [x0, z0] = r.points[i];
      const [x1, z1] = r.points[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      for (let s = carry; s < len; s += 6) {
        const e = Math.min(len, s + 3);
        const a: Point = [x0 + ((x1 - x0) * s) / len, z0 + ((z1 - z0) * s) / len];
        const b: Point = [x0 + ((x1 - x0) * e) / len, z0 + ((z1 - z0) * e) / len];
        out.push({ points: [a, b], width: 0.15 });
        carry = s + 6 - len;
      }
    }
  }
  return out;
}

/**
 * The ground of a real place: dusty open ground, parks and squares, water,
 * then paved footpaths under asphalt roads, with walking paths, steps and
 * cycle tracks drawn as narrower paved strips. Flat everywhere (there are no
 * kerbs in real places), with invisible walls at the area's edge.
 */
export function RealStreets({ area }: { area: MapAreaData }) {
  const [w, h] = area.size;

  const geo = useMemo(() => {
    const roads = area.roads.filter(driven);
    const water = area.areas.filter((a) => a.kind === "water").map((a) => a.rings);
    const grassy = area.areas.filter((a) => GRASSY.has(a.kind) && a.kind !== "wood").map((a) => a.rings);
    const other = Object.entries(AREA_COLOURS)
      .filter(([k]) => !GRASSY.has(k) || k === "wood")
      .map(([kind, colour]) => ({ colour, geometry: polygonGeometry(area.areas.filter((a) => a.kind === kind).map((a) => a.rings), 0.012) }));
    return {
      grass: polygonGeometry(grassy, 0.012, 6),
      other,
      water: polygonGeometry(water, 0.016),
      rivers: ribbonGeometry(area.waterways.map((r) => ({ points: r.points, width: r.width })), 0.016),
      footpaths: ribbonGeometry(roads.map((r) => ({ points: r.points, width: r.width + FOOTPATH * 2 })), 0.02, 1),
      asphalt: ribbonGeometry(roads.map((r) => ({ points: r.points, width: r.width })), 0.03, 8),
      paths: ribbonGeometry(area.roads.filter((r) => r.kind === "path" || r.kind === "steps").map((r) => ({ points: r.points, width: r.width })), 0.024, 1),
      cycleways: ribbonGeometry(area.roads.filter((r) => r.kind === "cycleway").map((r) => ({ points: r.points, width: r.width })), 0.026),
      dashes: ribbonGeometry(dashes(area.roads.filter((r) => r.kind === "major" && !r.oneway)), 0.04),
    };
  }, [area]);

  const asphalt = useMemo(() => texture(asphaltTexture), []);
  const paver = useMemo(() => texture(paverTexture), []);
  const grass = useMemo(() => texture(grassTexture), []);

  // Later layers win where surfaces overlap, without lifting them visibly.
  const layer = (n: number) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 4 });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[w / 2, 0, h / 2]} receiveShadow>
        <planeGeometry args={[w + 1600, h + 1600]} />
        <meshStandardMaterial color={GROUND} roughness={1} />
      </mesh>
      <mesh geometry={geo.grass} receiveShadow>
        <meshStandardMaterial map={grass} color="#b9d38f" roughness={1} {...layer(1)} />
      </mesh>
      {geo.other.map(({ colour, geometry }) => (
        <mesh key={colour} geometry={geometry} receiveShadow>
          <meshStandardMaterial color={colour} roughness={1} {...layer(1)} />
        </mesh>
      ))}
      <mesh geometry={geo.water}>
        <meshStandardMaterial color="#4f8fa8" roughness={0.15} metalness={0.1} {...layer(2)} />
      </mesh>
      <mesh geometry={geo.rivers}>
        <meshStandardMaterial color="#4f8fa8" roughness={0.15} metalness={0.1} {...layer(2)} />
      </mesh>
      <mesh geometry={geo.footpaths} receiveShadow>
        <meshStandardMaterial map={paver} color="#d6cfc2" roughness={0.95} {...layer(3)} />
      </mesh>
      <mesh geometry={geo.paths} receiveShadow>
        <meshStandardMaterial map={paver} color="#e0d2b4" roughness={0.95} {...layer(4)} />
      </mesh>
      <mesh geometry={geo.cycleways} receiveShadow>
        <meshStandardMaterial color="#b9675a" roughness={0.9} {...layer(5)} />
      </mesh>
      <mesh geometry={geo.asphalt} receiveShadow>
        <meshStandardMaterial map={asphalt} color="#ffffff" roughness={0.92} {...layer(6)} />
      </mesh>
      <mesh geometry={geo.dashes}>
        <meshStandardMaterial color="#f2f2ee" roughness={0.8} {...layer(7)} />
      </mesh>

      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[w / 2 + 50, 0.5, h / 2 + 50]} position={[w / 2, -0.5, h / 2]} />
        <CuboidCollider args={[w / 2 + 1, 10, 0.5]} position={[w / 2, 10, -0.5]} />
        <CuboidCollider args={[w / 2 + 1, 10, 0.5]} position={[w / 2, 10, h + 0.5]} />
        <CuboidCollider args={[0.5, 10, h / 2 + 1]} position={[-0.5, 10, h / 2]} />
        <CuboidCollider args={[0.5, 10, h / 2 + 1]} position={[w + 0.5, 10, h / 2]} />
      </RigidBody>
    </group>
  );
}
