"use client";

import { useEffect, useMemo } from "react";
import { generateAreaMissions, generateAreaPlanting } from "@civic/shared";
import { useProgress } from "../core/progress";
import { NO_MISSIONS, setAreaMissions } from "../missions/area";
import { Litter } from "../world/Litter";
import { SortingStations } from "../world/SortingStations";
import { Meena } from "../npc/Meena";
import { Obstructions } from "../world/Obstructions";
import { Selvi } from "../npc/Selvi";
import { Elders } from "../npc/Elders";
import { FocusMarker } from "../world/FocusMarker";
import { RemotePlayers } from "../net/RemotePlayers";
import { ParkBeds } from "../world/ParkBeds";
import { Kavya } from "../npc/Kavya";
import { FestivalLights } from "../world/FestivalLights";
import { setParkDrive } from "../missions/planting";
import { useGame } from "../core/store";
import { Player } from "../player/Player";
import { setActiveWorld } from "../world/active";
import { areaBuildings } from "./buildings";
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
  const buildings = useMemo(() => (area ? areaBuildings(area) : []), [area]);
  // The park's planting drive: the same beds for everyone, worked out as the server does.
  const drive = useMemo(() => (area ? generateAreaPlanting(area, buildings) : null), [area, buildings]);
  const keepClear = useMemo(() => (drive ? [...drive.spots, drive.host] : []), [drive]);

  useEffect(() => {
    if (!world || !area) return;
    // Missions start near where the player does, on this place's real streets.
    setAreaMissions(generateAreaMissions(area, buildings, [world.spawn.x, world.spawn.z]));
    setParkDrive(drive);
    useProgress.getState().visitArea(`${area.tile.x}-${area.tile.y}`);
    useGame.getState().setReady(true);
    return () => {
      setAreaMissions(NO_MISSIONS);
      setParkDrive(null);
    };
  }, [world, area, buildings, drive]);

  if (!area || !world) return null;
  return (
    <>
      <RealStreets area={area} />
      <RealBuildings buildings={buildings} />
      <RealProps area={area} buildings={buildings} keepClear={keepClear} />
      <Litter />
      <SortingStations />
      <Meena />
      <Obstructions />
      <Selvi />
      <Elders />
      <FocusMarker />
      <RemotePlayers />
      <ParkBeds />
      <Kavya />
      <FestivalLights />
      <Player />
    </>
  );
}
