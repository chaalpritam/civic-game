"use client";

import { useGame } from "../core/store";
import { PauseMenu } from "./PauseMenu";
import { TitleScreen } from "./TitleScreen";
import { useInput } from "./useInput";

export function Overlay() {
  useInput();
  const mode = useGame((s) => s.mode);
  return (
    <>
      {mode === "title" && <TitleScreen />}
      {mode === "paused" && <PauseMenu />}
    </>
  );
}
