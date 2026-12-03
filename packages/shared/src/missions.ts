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

export const CLEAN_BHARATHI: MissionDef = {
  id: "clean-bharathi",
  title: "Clean up Bharathi Street",
  summary: "Pick up the litter on Bharathi Street and sort it into wet and dry bins.",
  rewardXp: 100,
  perfectBonusXp: 50,
};

export const MISSIONS: readonly MissionDef[] = [CLEAN_BHARATHI];

export function missionById(id: string): MissionDef | undefined {
  return MISSIONS.find((m) => m.id === id);
}
