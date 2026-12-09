import { create } from "zustand";
import type { MapAreaData } from "@civic/shared";
import { api, ApiError } from "../core/api";
import { useGame } from "../core/store";
import { initialPlace, savePlace, type RealPlace } from "./place";

/**
 * The real place being played, and its map area as it loads. `place` is null
 * in the story city.
 */
interface RealWorldStore {
  place: RealPlace | null;
  status: "idle" | "loading" | "ready" | "error";
  area: MapAreaData | null;
  error: string | null;
  /** Shown while loading takes longer than usual, e.g. while OpenStreetMap is busy. */
  note: string | null;
  load: () => Promise<void>;
  /** Play somewhere else: a real place, or null for the story city. */
  choose: (place: RealPlace | null) => void;
}

/** Waits between attempts: quick after a dropped connection, longer when OpenStreetMap is busy. */
const DROPPED_RETRY_MS = 2_000;
const BUSY_RETRY_MS = 15_000;
const MAX_ATTEMPTS = 5;

/**
 * Load an area, asking again when the answer doesn't arrive. A slow first
 * fetch can drop on the way (the server keeps fetching and caches the result,
 * so asking again picks it up), and public OpenStreetMap servers are often
 * busy for a minute at a time. `stillWanted` stops retrying for a place the
 * player has left; `onBusy` reports a wait for OpenStreetMap.
 */
async function fetchArea(place: RealPlace, stillWanted: () => boolean, onBusy: () => void): Promise<MapAreaData> {
  for (let i = 1; ; i++) {
    try {
      return await api.mapArea(place.tile);
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      const busy = status === 503;
      // 4xx: retrying won't change the answer.
      if ((status >= 400 && status < 500) || i >= MAX_ATTEMPTS || !stillWanted()) throw err;
      if (busy) onBusy();
      await new Promise((r) => setTimeout(r, busy ? BUSY_RETRY_MS : DROPPED_RETRY_MS));
      if (!stillWanted()) throw err;
    }
  }
}

export const useRealWorld = create<RealWorldStore>()((set, get) => ({
  place: initialPlace(),
  status: "idle",
  area: null,
  error: null,
  note: null,
  load: async () => {
    const { place, status } = get();
    if (!place || status === "loading" || status === "ready") return;
    set({ status: "loading", error: null, note: null });
    try {
      const area = await fetchArea(
        place,
        () => get().place === place,
        () => set({ note: "OpenStreetMap is busy. Trying again shortly…" }),
      );
      // The player may have picked somewhere else meanwhile.
      if (get().place === place) set({ status: "ready", area, note: null });
    } catch (err) {
      if (get().place !== place) return;
      const busy = err instanceof ApiError && err.status === 503;
      set({
        status: "error",
        note: null,
        error: busy ? "OpenStreetMap is busy right now. Try again in a minute." : "Couldn't load this place. Is the API running?",
      });
    }
  },
  choose: (place) => {
    savePlace(place);
    // Shared-link parameters would reopen the old place (and could carry a location): drop them.
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
    useGame.getState().setReady(false);
    set({ place, status: "idle", area: null, error: null, note: null });
  },
}));

/** True when playing a real place rather than the story city. */
export const isRealWorld = () => useRealWorld.getState().place !== null;
