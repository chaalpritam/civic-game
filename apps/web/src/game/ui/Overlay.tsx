"use client";

import { useGame } from "../core/store";
import { HUD } from "./HUD";
import { MapOverlay } from "./MapOverlay";
import { PauseMenu } from "./PauseMenu";
import { TitleScreen } from "./TitleScreen";
import { useInput } from "./useInput";
import { usePersistence } from "../core/usePersistence";
import { useAchievements } from "../core/useAchievements";
import { useNetwork } from "../net/useNetwork";
import { usePlantingMission } from "../missions/usePlantingMission";

export function Overlay() {
  useInput();
  usePersistence();
  useAchievements();
  useNetwork();
  usePlantingMission();
  const mode = useGame((s) => s.mode);
  return (
    <>
      {/* The pause menu replaces the HUD, so nothing shows through it (the Character tab leaves the world unblurred). */}
      {mode !== "title" && mode !== "paused" && <HUD />}
      {mode === "title" && <TitleScreen />}
      {mode === "paused" && <PauseMenu />}
      {mode === "map" && <MapOverlay />}
    </>
  );
}
