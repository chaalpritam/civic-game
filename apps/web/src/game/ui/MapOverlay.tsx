"use client";

import { useEffect, useRef } from "react";
import { runtime } from "../core/runtime";
import { CITY, EXTENT, INNER, LAYOUT, NEIGHBOURHOOD, NOTICE_BOARD, PARK_NAME, TEMPLE_NAME, locate } from "../world/layout";
import { Key } from "./Key";
import { useProgress } from "../core/progress";
import { CLEANUP_ID, LITTER, MEENA, STATIONS, useCleanup } from "../missions/cleanup";

/** Mission objectives: the giver while available, then stations and remaining litter. */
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

const VIEW = EXTENT + 6;
const LOT_COLOR = { residential: "#3b3a36", park: "#3f6b34", temple: "#5a4c35" } as const;

/** Full-screen top-down map (Tab). North is up (−z). */
export function MapOverlay() {
  const arrow = useRef<SVGGElement>(null);
  const place = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = runtime.player;
      const deg = ((Math.PI - p.facing) * 180) / Math.PI;
      arrow.current?.setAttribute("transform", `translate(${p.position.x} ${p.position.z}) rotate(${deg})`);
      if (place.current) place.current.textContent = locate(p.position.x, p.position.z);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  const temple = LAYOUT.blocks.find((b) => b.kind === "temple")!;
  const park = LAYOUT.blocks.find((b) => b.kind === "park")!;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/70 p-6 backdrop-blur-sm">
      <div className="flex w-full max-w-[min(80vh,900px)] items-end justify-between text-white">
        <div>
          <p className="text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">Map</p>
          <h2 className="text-3xl font-black">{NEIGHBOURHOOD}</h2>
        </div>
        <p className="text-sm text-white/70">
          You are on <span ref={place} className="font-semibold text-white" />
        </p>
      </div>

      <svg
        viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`}
        className="aspect-square w-full max-w-[min(80vh,900px)] rounded-2xl border border-white/10 bg-[#22252a] shadow-2xl"
      >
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

        {/* Notice board marker */}
        <g transform={`translate(${NOTICE_BOARD.x} ${NOTICE_BOARD.z})`}>
          <circle r={2.4} fill="#fbbf24" stroke="#000" strokeWidth={0.5} />
          <text y={1.1} fontSize={3} fontWeight={800} textAnchor="middle" fill="#000">
            i
          </text>
        </g>

        <MissionMarkers />

        {/* Player */}
        <g ref={arrow}>
          <circle r={4} fill="#fbbf24" opacity={0.25} />
          <path d="M0 -3.4 L2.5 2.6 L0 1.2 L-2.5 2.6 Z" fill="#fff" stroke="#000" strokeWidth={0.5} />
        </g>
      </svg>

      <div className="flex items-center gap-6 text-sm text-white/70">
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-full bg-amber-400" /> Notice board
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-black bg-amber-400" /> Mission
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-emerald-600" />
          <span className="-ml-1.5 inline-block h-3 w-3 rounded-sm bg-blue-600" /> Sorting bins
        </span>
        <span className="flex items-center gap-2">
          <Key wide>Tab</Key> Close map
        </span>
      </div>
    </div>
  );
}
