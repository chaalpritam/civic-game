"use client";

import { useEffect } from "react";
import { useSharedWorld } from "../net/world";
import { checkPlantDrive, updatePlanting } from "./planting";

/** Keeps the park planting mission in step with the player and the shared world. */
export function usePlantingMission() {
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      updatePlanting();
      raf = requestAnimationFrame(tick);
    };
    tick();
    checkPlantDrive();
    const off = useSharedWorld.subscribe(checkPlantDrive);
    return () => {
      cancelAnimationFrame(raf);
      off();
    };
  }, []);
}
