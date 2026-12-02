"use client";

import { useEffect } from "react";
import { PITCH_MAX, PITCH_MIN, runtime } from "../core/runtime";
import { useGame } from "../core/store";
import { isLocked, releaseLock, requestLock } from "../core/pointerLock";

/** Starting camera heading when play begins: looking into the park, notice board in view. */
const START_YAW = 0.35;

function enterPlay() {
  const g = useGame.getState();
  if (g.mode === "title") {
    runtime.camera.yaw = START_YAW;
    runtime.camera.pitch = 0.28;
  }
  if (g.mode !== "playing") g.setMode("playing");
}

/**
 * Lock the pointer and enter play. If the browser refuses the lock (embedded
 * or unfocused tabs, some privacy settings), play continues with drag-to-look.
 */
export async function resumeGame() {
  const ok = await requestLock();
  if (!ok) {
    useGame.getState().setLockless(true);
    enterPlay();
  }
}

/**
 * Desktop input: keys, mouse look, pointer lock and the screen state machine
 * (title → playing ⇄ paused / map).
 */
export function useInput() {
  useEffect(() => {
    const { keys } = runtime.input;

    const onKeyDown = (e: KeyboardEvent) => {
      const g = useGame.getState();

      if (e.code === "Tab") {
        e.preventDefault();
        if (e.repeat) return;
        if (g.mode === "playing") {
          g.setMode("map");
          keys.clear();
          releaseLock();
        } else if (g.mode === "map") {
          void resumeGame();
        }
        return;
      }

      if (e.code === "Escape") {
        // While locked the browser consumes Escape and fires pointerlockchange.
        if (g.mode === "map" || (g.mode === "playing" && !isLocked())) g.setMode("paused");
        return;
      }

      if (g.mode !== "playing") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) runtime.input.jumpPressedAt = performance.now();
      }
      if (e.code === "KeyE" && !e.repeat) {
        if (g.dialog) g.closeDialog();
        else runtime.input.interactQueued = true;
      }
      keys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => keys.clear();

    const onMouseMove = (e: MouseEvent) => {
      const g = useGame.getState();
      if (g.mode !== "playing") return;
      if (!isLocked() && !(g.lockless && e.buttons & 1)) return;
      const s = g.settings.sensitivity * 0.0022;
      const cam = runtime.camera;
      cam.yaw -= e.movementX * s;
      cam.pitch += e.movementY * s * (g.settings.invertY ? -1 : 1);
      cam.pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, cam.pitch));
    };

    const onLockChange = () => {
      const g = useGame.getState();
      if (isLocked()) {
        g.setLockless(false);
        enterPlay();
      } else if (g.mode === "playing") {
        keys.clear();
        g.setMode("paused");
      }
    };

    // In drag-to-look mode, a click on the world retries capturing the mouse.
    const onPointerDown = (e: PointerEvent) => {
      const g = useGame.getState();
      if (g.mode === "playing" && g.lockless && e.target instanceof HTMLCanvasElement) {
        void requestLock().then((ok) => ok && g.setLockless(false));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("pointerlockchange", onLockChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("pointerlockchange", onLockChange);
    };
  }, []);
}
