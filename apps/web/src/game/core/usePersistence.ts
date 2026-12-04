"use client";

import { useEffect } from "react";
import { applyProgress, captureProgress, loadGuestProgress, onProgressChange, saveGuestProgress } from "./save";

const SAVE_DELAY_MS = 1000;

/** Restore saved progress on start and autosave changes (guest: localStorage). */
export function usePersistence() {
  useEffect(() => {
    const saved = loadGuestProgress();
    if (saved) applyProgress(saved);

    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => saveGuestProgress(captureProgress());
    const stop = onProgressChange(() => {
      clearTimeout(timer);
      timer = setTimeout(flush, SAVE_DELAY_MS);
    });
    window.addEventListener("pagehide", flush);
    return () => {
      stop();
      clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
    };
  }, []);
}
