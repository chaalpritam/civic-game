import { create } from "zustand";
import type { MapAreaData } from "@civic/shared";
import { api, ApiError } from "../core/api";
import { placeFromUrl, type RealPlace } from "./place";

/**
 * The real place being played, and its map area as it loads. `place` is null
 * in the story city.
 */
interface RealWorldStore {
  place: RealPlace | null;
  status: "idle" | "loading" | "ready" | "error";
  area: MapAreaData | null;
  error: string | null;
  load: () => Promise<void>;
}

export const useRealWorld = create<RealWorldStore>()((set, get) => ({
  place: placeFromUrl(),
  status: "idle",
  area: null,
  error: null,
  load: async () => {
    const { place, status } = get();
    if (!place || status === "loading") return;
    set({ status: "loading", error: null });
    try {
      const area = await api.mapArea(place.tile);
      set({ status: "ready", area });
    } catch (err) {
      const busy = err instanceof ApiError && err.status === 503;
      set({
        status: "error",
        error: busy ? "OpenStreetMap is busy right now. Try again in a minute." : "Couldn't load this place. Is the API running?",
      });
    }
  },
}));

/** True when playing a real place rather than the story city. */
export const isRealWorld = () => useRealWorld.getState().place !== null;
