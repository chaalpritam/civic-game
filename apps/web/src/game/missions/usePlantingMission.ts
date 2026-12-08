"use client";

import { useEffect } from "react";
import { useSharedWorld } from "../net/world";
import { isRealWorld } from "../real/store";
import { checkPlantDrive, updatePlanting } from "./planting";

/** Keeps the park planting mission in step with the player and the shared world. */
export function usePlantingMission() {
  useEffect(() => {
    // The planting drive belongs to the story city's park.
    if (isRealWorld()) return;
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
