"use client";

import { useGame } from "../core/store";
import { HUD } from "./HUD";
import { MapOverlay } from "./MapOverlay";
import { PauseMenu } from "./PauseMenu";
import { TitleScreen } from "./TitleScreen";
import { useInput } from "./useInput";
import { usePersistence } from "../core/usePersistence";

export function Overlay() {
  useInput();
  usePersistence();
  const mode = useGame((s) => s.mode);
  return (
    <>
      {mode !== "title" && <HUD />}
      {mode === "title" && <TitleScreen />}
      {mode === "paused" && <PauseMenu />}
      {mode === "map" && <MapOverlay />}
    </>
  );
}
