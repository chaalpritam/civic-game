export type MissionStatus = "available" | "active" | "complete";

export interface MissionDef {
  id: string;
  title: string;
  summary: string;
  /** Awarded on completion. */
  rewardXp: number;
  /** Extra XP for completing without mistakes. */
  perfectBonusXp: number;
}

/**
 * Missions from the hand-built story city, retired in favour of missions
 * generated for real places. Older saves still carry these ids, so they stay
 * valid (and keep the achievements they earned).
 */
export const LEGACY_MISSION_IDS: readonly string[] = ["clean-bharathi", "plant-park", "clear-footpaths", "safe-crossings"];
