"use client";

import { useGame } from "../core/store";
import { TitleScreen } from "./TitleScreen";
import { useInput } from "./useInput";

export function Overlay() {
  useInput();
  const mode = useGame((s) => s.mode);
  return (
    <>
      {mode === "title" && <TitleScreen />}
    </>
  );
}
