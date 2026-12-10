"use client";

import { useMemo } from "react";
import type { MapAreaData, MapRoad, Point } from "@civic/shared";
import { areaBuildings } from "../real/buildings";
import { useRealWorld } from "../real/store";
import { useNeighbours } from "../real/neighbours";

/**
 * SVG map of a real place, drawn from its map data. World x/z map to SVG x/y; north is up (−z).
 * Shapes are keyed by position: a way clipped at the area's edge can leave pieces sharing an id.
 */

const AREA_FILL: Record<string, string> = {
  park: "#3f6b34",
  grass: "#4b7a3c",
  wood: "#355e2c",
  pitch: "#4f7f45",
  playground: "#6b6040",
  parking: "#55585e",
  cemetery: "#4a5e3e",
  plaza: "#6a655b",
  water: "#2f6680",
};

const ROAD_COLOUR: Record<MapRoad["kind"], string> = {
  major: "#e8d9a8",
  street: "#d8d4cb",
  service: "#a9a69e",
  path: "#b9ae98",
  steps: "#b9ae98",
  cycleway: "#b9675a",
};

const path = (pts: Point[], close = false) => `M${pts.map(([x, z]) => `${x} ${z}`).join("L")}${close ? "Z" : ""}`;

/** Where to write a road's name: the middle of its longest straight piece, turned to read left to right. */
function label(road: MapRoad) {
  let best = 0;
  let len = 0;
  for (let i = 0; i < road.points.length - 1; i++) {
    const [x0, z0] = road.points[i];
    const [x1, z1] = road.points[i + 1];
    const l = Math.hypot(x1 - x0, z1 - z0);
    if (l > len) [best, len] = [i, l];
  }
  const [x0, z0] = road.points[best];
  const [x1, z1] = road.points[best + 1];
  let angle = (Math.atan2(z1 - z0, x1 - x0) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle < -90) angle += 180;
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, angle, len };
}

function Layer({ area, labels }: { area: MapAreaData; labels: boolean }) {
  const [w, h] = area.size;
  const shapes = useMemo(() => {
    const buildings = areaBuildings(area);
    const roads = [...area.roads].sort((a, b) => a.width - b.width);
    // One label per street name, on its longest stretch.
    const named = new Map<string, ReturnType<typeof label> & { name: string }>();
    for (const r of area.roads) {
      if (!r.name || r.kind === "path" || r.kind === "steps") continue;
      const l = label(r);
      if (l.len > 25 && (named.get(r.name)?.len ?? 0) < l.len) named.set(r.name, { ...l, name: r.name });
    }
    return { buildings, roads, labels: [...named.values()] };
  }, [area]);

  return (
    <g>
      <rect x={0} y={0} width={w} height={h} fill="#4a4e55" />
      {area.areas.map((a, i) => (
        <path key={i} d={a.rings.map((r) => path(r, true)).join("")} fill={AREA_FILL[a.kind] ?? "#55585e"} fillRule="evenodd" />
      ))}
      {area.waterways.map((r, i) => (
        <path key={i} d={path(r.points)} stroke={AREA_FILL.water} strokeWidth={r.width} fill="none" strokeLinecap="round" />
      ))}
      {shapes.roads.map((r, i) => (
        <path
          key={i}
          d={path(r.points)}
          stroke={ROAD_COLOUR[r.kind]}
          strokeWidth={r.kind === "path" || r.kind === "steps" ? Math.max(1.4, r.width) : r.width}
          strokeDasharray={r.kind === "steps" ? "1 1" : undefined}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {shapes.buildings.map((b, i) => (
        <path key={i} d={path(b.footprint, true)} fill={b.kind === "filler" ? "#7d776c" : "#8d877b"} stroke="#2e3034" strokeWidth={0.4} />
      ))}
      {labels &&
        shapes.labels.map((l) => (
          <text
            key={l.name}
            x={l.x}
            y={l.z}
            transform={`rotate(${l.angle} ${l.x} ${l.z})`}
            fontSize={8}
            fill="#f4f1ea"
            stroke="#22252a"
            strokeWidth={1.8}
            paintOrder="stroke"
            textAnchor="middle"
            dominantBaseline="middle"
            fontWeight={700}
          >
            {l.name}
          </text>
        ))}
    </g>
  );
}

/** Roads, parks, water and buildings of the real place being played; street names when labels is set. */
export function RealMapLayer({ labels = true }: { labels?: boolean }) {
  const area = useRealWorld((s) => s.area);
  const neighbours = useNeighbours((s) => s.loaded);
  if (!area) return null;
  return (
    <>
      {/* Neighbouring areas loaded so far, each at its place beside the home area. */}
      {Object.values(neighbours).map((n) => (
        <g key={n.id} transform={`translate(${n.offset[0]} ${n.offset[1]})`}>
          <Layer area={n.data} labels={labels} />
        </g>
      ))}
      <Layer area={area} labels={labels} />
    </>
  );
}
