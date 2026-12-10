import { create } from "zustand";
import type { ChallengeState, PlantingState } from "@civic/shared";

/**
 * The shared world of the area whose room the player is in, as last reported
 * by the server: planted trees, beds being planted and the community challenge. Read-only on the client;
 * changes arrive over the WebSocket.
 */
interface SharedWorldStore {
  /** False until the server has sent the world (offline play shows the park as it was). */
  known: boolean;
  /** The area this is the shared world of. */
  area: string | null;
  planted: Record<string, number>;
  planting: Record<string, PlantingState>;
  challenge: ChallengeState | null;
}

export const useSharedWorld = create<SharedWorldStore>()(() => ({
  known: false,
  area: null,
  planted: {},
  planting: {},
  challenge: null,
}));
