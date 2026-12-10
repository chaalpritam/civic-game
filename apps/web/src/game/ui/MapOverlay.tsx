"use client";

import { useEffect, useRef } from "react";
import { runtime } from "../core/runtime";
import { ATTRIBUTION } from "@civic/shared";
import { activeWorld } from "../world/active";
import { Key } from "./Key";
import { OtherPlayers, PlayerArrow, arrowTransform } from "./MapLayers";
import { RealMapLayer } from "./RealMapLayer";
import { AreaMissionMarkers } from "./AreaMissionMarkers";
import { useRealWorld } from "../real/store";
import { useNeighbours } from "../real/neighbours";

const PAD = 6;

/** Full-screen top-down map (Tab). North is up (−z). */
export function MapOverlay() {
  const arrow = useRef<SVGGElement>(null);
  const place = useRef<HTMLSpanElement>(null);
  const real = useRealWorld((s) => s.place);
  // The home area, grown to take in any neighbouring areas loaded around it.
  const neighbours = useNeighbours((s) => s.loaded);
  const b = { ...activeWorld().bounds };
  for (const n of Object.values(neighbours)) {
    b.minX = Math.min(b.minX, n.offset[0]);
    b.minZ = Math.min(b.minZ, n.offset[1]);
    b.maxX = Math.max(b.maxX, n.offset[0] + n.data.size[0]);
    b.maxZ = Math.max(b.maxZ, n.offset[1] + n.data.size[1]);
  }
  const viewBox = `${b.minX - PAD} ${b.minZ - PAD} ${b.maxX - b.minX + PAD * 2} ${b.maxZ - b.minZ + PAD * 2}`;
  const aspect = (b.maxX - b.minX + PAD * 2) / (b.maxZ - b.minZ + PAD * 2);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = runtime.player;
      arrow.current?.setAttribute(
        "transform",
        arrowTransform(p.position.x, p.position.z, p.facing),
      );
      const world = activeWorld();
      if (place.current)
        place.current.textContent = `${world.locate(p.position.x, p.position.z)}, ${world.district(p.position.x, p.position.z).name}`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-black/70 p-6 backdrop-blur-sm">
      <div className="flex w-full max-w-7xl items-end justify-between text-white">
        <div>
          <p className="text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">
            Map
          </p>
          <h2 className="text-3xl font-black">
            {`${real.name}, ${real.city}`}
          </h2>
        </div>
        <p className="text-sm text-white/70">
          You are at <span ref={place} className="font-semibold text-white" />
        </p>
      </div>

      <div className="flex w-full max-w-7xl items-start justify-center gap-5">
        <svg
          viewBox={viewBox}
          style={{ aspectRatio: aspect }}
          className="max-h-[70vh] w-full min-w-0 flex-1 rounded-2xl border border-white/10 bg-[#22252a] shadow-2xl"
        >
          <RealMapLayer />
          <AreaMissionMarkers />
          <OtherPlayers labels />
          <PlayerArrow ref={arrow} />
        </svg>
      </div>

      <div className="flex items-center gap-6 text-sm text-white/70">
        <span className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-black bg-amber-400" />{" "}
          Mission
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-emerald-600" />
          <span className="-ml-1.5 inline-block h-3 w-3 rounded-sm bg-blue-600" />{" "}
          Sorting bins
        </span>
        <span>Map data {ATTRIBUTION}</span>
        <span className="flex items-center gap-2">
          <Key wide>Tab</Key> Close map
        </span>
      </div>
    </div>
  );
}
