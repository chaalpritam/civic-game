import { create } from "zustand";
import { TREE_SPOTS, type ChallengeState, type PlantingState, type SharedProgressView } from "@civic/shared";

/**
 * The shared neighbourhood as last reported by the server: planted trees,
 * beds being planted and the community challenge. Read-only on the client;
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

export function sharedProgress(s: SharedWorldStore): SharedProgressView {
  return {
    treesPlanted: TREE_SPOTS.filter((t) => s.planted[t.id] !== undefined).length,
    challengeComplete: s.challenge?.completedAt != null,
  };
}
