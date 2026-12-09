"use client";

import { useEffect } from "react";
import { Physics } from "@react-three/rapier";
import { useGame } from "./core/store";
import { Environment } from "./world/Environment";
import { Streets } from "./world/Streets";
import { Buildings } from "./world/Buildings";
import { StreetProps, Vehicles } from "./world/Props";
import { Park } from "./world/Park";
import { Temple } from "./world/Temple";
import { NoticeBoard } from "./world/NoticeBoard";
import { FocusMarker } from "./world/FocusMarker";
import { Litter } from "./world/Litter";
import { StreetGrime } from "./world/StreetGrime";
import { SortingStations } from "./world/SortingStations";
import { CleanStreet } from "./world/CleanStreet";
import { Player } from "./player/Player";
import { Pedestrians } from "./npc/Pedestrians";
import { Meena } from "./npc/Meena";
import { Kavya } from "./npc/Kavya";
import { Selvi } from "./npc/Selvi";
import { Traffic } from "./traffic/Traffic";
import { Elders } from "./npc/Elders";
import { BusStops } from "./world/BusStops";
import { Obstructions } from "./world/Obstructions";
import { RemotePlayers } from "./net/RemotePlayers";
import { ParkBeds } from "./world/ParkBeds";
import { FestivalLights } from "./world/FestivalLights";
import { Lake } from "./world/Lake";
import { Market } from "./world/Market";
import { Gateways } from "./world/Gateways";
import { BikeStands } from "./world/BikeStands";
import { RealWorld } from "./real/RealWorld";
import { useRealWorld } from "./real/store";
import { placeKey } from "./real/place";
import { setActiveWorld, STORY_WORLD } from "./world/active";

function ReadySignal() {
  useEffect(() => {
    useGame.getState().setReady(true);
  }, []);
  return null;
}

export function Scene() {
  const place = useRealWorld((s) => s.place);
  return (
    <>
      <Environment />
      <Physics timeStep={1 / 60} interpolate gravity={[0, -26, 0]}>
        {/* A new place remounts its world, so everything (player included) starts fresh there. */}
        {place ? <RealWorld key={placeKey(place)} /> : <StoryCity />}
      </Physics>
    </>
  );
}

/** The hand-built Thiru Nagar and Eri Karai, with their missions and people. */
function StoryCity() {
  // Set while rendering, before the player mounts, so it spawns here rather
  // than where a real place it replaced had put it.
  setActiveWorld(STORY_WORLD);
  return (
    <>
      <Streets />
      <Buildings />
      <StreetProps />
      <Vehicles />
      <Park />
      <ParkBeds />
      <Lake />
      <Market />
      <Gateways />
      <BikeStands />
      <FestivalLights />
      <Temple />
      <NoticeBoard />
      <StreetGrime />
      <SortingStations />
      <CleanStreet />
      <Litter />
      <FocusMarker />
      <Pedestrians />
      <Meena />
      <Kavya />
      <Selvi />
      <Obstructions />
      <Traffic />
      <Elders />
      <BusStops />
      <RemotePlayers />
      <Player />
      <ReadySignal />
    </>
  );
}
