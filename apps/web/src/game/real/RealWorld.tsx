"use client";

import { useEffect, useMemo } from "react";
import { fillStreets } from "@civic/shared";
import { useGame } from "../core/store";
import { Player } from "../player/Player";
import { setActiveWorld, STORY_WORLD } from "../world/active";
import { RealBuildings } from "./RealBuildings";
import { RealProps } from "./RealProps";
import { RealStreets } from "./RealStreets";
import { useRealWorld } from "./store";
import { realWorld } from "./world";

/**
 * A real place, built from its OpenStreetMap area: loads the area, makes it
 * the active world, then draws streets, buildings and street furniture and
 * lets the player in.
 */
export function RealWorld() {
  const place = useRealWorld((s) => s.place);
  const area = useRealWorld((s) => s.area);

  useEffect(() => {
    void useRealWorld.getState().load();
  }, []);

  const world = useMemo(() => {
    if (!place || !area) return null;
    const w = realWorld(place, area);
    // Set during render so the player spawns in this world on its first frame.
    setActiveWorld(w);
    return w;
  }, [place, area]);
  const buildings = useMemo(() => (area ? [...area.buildings, ...fillStreets(area)] : []), [area]);

  useEffect(() => {
    if (!world) return;
    useGame.getState().setReady(true);
    return () => setActiveWorld(STORY_WORLD);
  }, [world]);

  if (!area || !world) return null;
  return (
    <>
      <RealStreets area={area} />
      <RealBuildings buildings={buildings} />
      <RealProps area={area} buildings={buildings} />
      <Player />
    </>
  );
}
