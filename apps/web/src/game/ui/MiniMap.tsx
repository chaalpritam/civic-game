"use client";

import { useEffect, useRef } from "react";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";
import {
  CityLayer,
  MissionMarkers,
  NoticeMarker,
  OtherPlayers,
  PlayerArrow,
  arrowTransform,
} from "./MapLayers";
import { RealMapLayer } from "./RealMapLayer";
import { AreaMissionMarkers } from "./AreaMissionMarkers";
import { useRealWorld } from "../real/store";

/** Metres of the city shown across the mini-map. */
const SPAN = 70;

/** Small north-up map in the corner that follows the player. */
export function MiniMap() {
  const hidden = useGame((s) => s.settings.hideMinimap);
  const real = useRealWorld((s) => s.place !== null);
  const svg = useRef<SVGSVGElement>(null);
  const arrow = useRef<SVGGElement>(null);

  useEffect(() => {
    if (hidden) return;
    let raf = 0;
    const tick = () => {
      const { position: p, facing } = runtime.player;
      svg.current?.setAttribute(
        "viewBox",
        `${p.x - SPAN / 2} ${p.z - SPAN / 2} ${SPAN} ${SPAN}`,
      );
      arrow.current?.setAttribute(
        "transform",
        arrowTransform(p.x, p.z, facing),
      );
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [hidden]);

  if (hidden) return null;
  return (
    <div className="absolute right-6 bottom-12 h-40 w-40 overflow-hidden rounded-full border-2 border-white/25 bg-[#22252a] shadow-xl">
      <svg ref={svg} className="h-full w-full">
        {real ? (
          <>
            <RealMapLayer labels={false} />
            <AreaMissionMarkers />
          </>
        ) : (
          <>
            <CityLayer labels={false} />
            <NoticeMarker />
            <MissionMarkers />
            <OtherPlayers />
          </>
        )}
        <PlayerArrow ref={arrow} />
      </svg>
      <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[10px] font-black text-amber-300">
        N
      </span>
    </div>
  );
}
