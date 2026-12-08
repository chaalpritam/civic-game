"use client";

import { useEffect, useRef } from "react";
import { runtime } from "../core/runtime";
import { CURRENT_CITY } from "@civic/shared";
import { BOUNDS } from "../world/layout";
import { activeWorld } from "../world/active";
import { Key } from "./Key";
import { CityLayer, MissionMarkers, NoticeMarker, OtherPlayers, PlayerArrow, arrowTransform } from "./MapLayers";
import { NeighbourhoodPanel } from "./NeighbourhoodPanel";

const PAD = 6;
const VIEW_BOX = `${BOUNDS.minX - PAD} ${BOUNDS.minZ - PAD} ${BOUNDS.maxX - BOUNDS.minX + PAD * 2} ${BOUNDS.maxZ - BOUNDS.minZ + PAD * 2}`;
const ASPECT = (BOUNDS.maxX - BOUNDS.minX + PAD * 2) / (BOUNDS.maxZ - BOUNDS.minZ + PAD * 2);

/** Full-screen top-down map (Tab). North is up (−z). */
export function MapOverlay() {
  const arrow = useRef<SVGGElement>(null);
  const place = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = runtime.player;
      arrow.current?.setAttribute("transform", arrowTransform(p.position.x, p.position.z, p.facing));
      const world = activeWorld();
      if (place.current) place.current.textContent = `${world.locate(p.position.x, p.position.z)}, ${world.district(p.position.x, p.position.z).name}`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/70 p-6 backdrop-blur-sm">
      <div className="flex w-full max-w-7xl items-end justify-between text-white">
        <div>
          <p className="text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">Map</p>
          <h2 className="text-3xl font-black">{CURRENT_CITY.name}</h2>
        </div>
        <p className="text-sm text-white/70">
          You are at <span ref={place} className="font-semibold text-white" />
        </p>
      </div>

      <div className="flex w-full max-w-7xl items-start justify-center gap-5">
        <svg
          viewBox={VIEW_BOX}
          style={{ aspectRatio: ASPECT }}
          className="max-h-[70vh] w-full min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#22252a] shadow-2xl"
        >
          <CityLayer />
          <NoticeMarker />
          <MissionMarkers />
          <OtherPlayers labels />
          <PlayerArrow ref={arrow} />
        </svg>
        <div className="hidden shrink-0 lg:block">
          <NeighbourhoodPanel />
        </div>
      </div>

      <div className="flex items-center gap-6 text-sm text-white/70">
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-full bg-amber-400" /> Notice board
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-black bg-amber-400" /> Mission
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-sky-400" /> Other citizens
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-emerald-600" />
          <span className="-ml-1.5 inline-block h-3 w-3 rounded-sm bg-blue-600" /> Sorting bins
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-blue-800 text-[9px] font-black text-white">B</span> Bus stop
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-white bg-green-700" /> Cycle stand
        </span>
        <span className="flex items-center gap-2">
          <Key wide>Tab</Key> Close map
        </span>
      </div>
    </div>
  );
}
