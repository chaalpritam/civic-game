"use client";

import { forwardRef } from "react";
import { CITY, EXTENT, INNER, LAYOUT, NOTICE_BOARD, PARK_NAME, TEMPLE_NAME } from "../world/layout";
import { useProgress } from "../core/progress";
import { CLEANUP_ID, LITTER, MEENA, STATIONS, useCleanup } from "../missions/cleanup";

/** SVG layers shared by the full map and the mini-map. World x/z map to SVG x/y; north is up (−z). */

const LOT_COLOR = { residential: "#3b3a36", park: "#3f6b34", temple: "#5a4c35" } as const;
const temple = LAYOUT.blocks.find((b) => b.kind === "temple")!;
const park = LAYOUT.blocks.find((b) => b.kind === "park")!;

/** Roads, blocks, buildings and landmarks; street and place names when labels is set. */
export function CityLayer({ labels = true }: { labels?: boolean }) {
  return (
    <g>
      <rect x={-EXTENT} y={-EXTENT} width={EXTENT * 2} height={EXTENT * 2} fill="#4a4e55" />
      {LAYOUT.blocks.map((b) => (
        <g key={b.id}>
          <rect x={b.cx - CITY.block / 2} y={b.cz - CITY.block / 2} width={CITY.block} height={CITY.block} fill="#8d877b" />
          <rect x={b.cx - INNER / 2} y={b.cz - INNER / 2} width={INNER} height={INNER} fill={LOT_COLOR[b.kind]} />
        </g>
      ))}
      {/* Park paths */}
      <rect x={park.cx - 1.3} y={park.cz - INNER / 2} width={2.6} height={INNER} fill="#b9ae98" />
      <rect x={park.cx - INNER / 2} y={park.cz - 1.3} width={INNER} height={2.6} fill="#b9ae98" />
      {LAYOUT.buildings
        .filter((b) => !b.backdrop)
        .map((b) => (
          <rect key={b.id} x={b.x - b.w / 2} y={b.z - b.d / 2} width={b.w} height={b.d} fill={b.color} opacity={0.85} rx={0.4} />
        ))}
      {/* Gopuram */}
      <rect x={temple.cx - 5} y={temple.cz + 7} width={10} height={7} fill="#d94f30" />

      {labels && (
        <g>
          {LAYOUT.roads.map((r) => {
            const pos = r.center;
            return r.axis === "x" ? (
              <text key={r.id} x={-EXTENT + 10} y={pos + 1.2} fontSize={3} fill="#e8e8e8" fontWeight={600}>
                {r.name}
              </text>
            ) : (
              <text key={r.id} x={pos + 1.2} y={-EXTENT + 10} fontSize={3} fill="#e8e8e8" fontWeight={600} transform={`rotate(90 ${pos + 1.2} ${-EXTENT + 10})`}>
                {r.name}
              </text>
            );
          })}
          <text x={park.cx} y={park.cz - 6} fontSize={3.4} fill="#fff" fontWeight={700} textAnchor="middle">
            {PARK_NAME}
          </text>
          <text x={temple.cx} y={temple.cz + 18.8} fontSize={2.8} fill="#fff" fontWeight={700} textAnchor="middle">
            {TEMPLE_NAME}
          </text>
        </g>
      )}
    </g>
  );
}

export function NoticeMarker() {
  return (
    <g transform={`translate(${NOTICE_BOARD.x} ${NOTICE_BOARD.z})`}>
      <circle r={2.4} fill="#fbbf24" stroke="#000" strokeWidth={0.5} />
      <text y={1.1} fontSize={3} fontWeight={800} textAnchor="middle" fill="#000">
        i
      </text>
    </g>
  );
}

export /** Mission objectives: the giver while available, then stations and remaining litter. */
function MissionMarkers() {
  const status = useProgress((s) => s.missions[CLEANUP_ID] ?? "available");
  const collected = useCleanup((s) => s.collected);
  if (status === "complete") return null;
  if (status === "available") {
    return (
      <g transform={`translate(${MEENA.x} ${MEENA.z})`}>
        <circle r={3} fill="#fbbf24" stroke="#000" strokeWidth={0.5} />
        <text y={1.2} fontSize={3.6} fontWeight={900} textAnchor="middle" fill="#000">
          !
        </text>
      </g>
    );
  }
  return (
    <g>
      {STATIONS.map((st) => (
        <g key={st.id}>
          <rect x={st.wet.x - 1} y={st.wet.z - 1} width={2} height={2} rx={0.4} fill="#2f9e44" stroke="#fff" strokeWidth={0.35} />
          <rect x={st.dry.x - 1} y={st.dry.z - 1} width={2} height={2} rx={0.4} fill="#1c7ed6" stroke="#fff" strokeWidth={0.35} />
        </g>
      ))}
      {LITTER.filter((l) => !collected.includes(l.id)).map((l) => (
        <circle key={l.id} cx={l.x} cy={l.z} r={1} fill="#fbbf24" stroke="#000" strokeWidth={0.3} />
      ))}
    </g>
  );
}

/** The player. Position and heading are set every frame by the owner through the ref. */
export const PlayerArrow = forwardRef<SVGGElement>(function PlayerArrow(_, ref) {
  return (
    <g ref={ref}>
      <circle r={4} fill="#fbbf24" opacity={0.25} />
      <path d="M0 -3.4 L2.5 2.6 L0 1.2 L-2.5 2.6 Z" fill="#fff" stroke="#000" strokeWidth={0.5} />
    </g>
  );
});

/** SVG transform for the player arrow at the current runtime position and facing. */
export function arrowTransform(x: number, z: number, facing: number) {
  return `translate(${x} ${z}) rotate(${((Math.PI - facing) * 180) / Math.PI})`;
}
