import { CLEAN_BHARATHI } from "./missions";
import { ERI_PLACES, PLACES } from "./places";
import { levelForXp } from "./progression";
import type { ProgressSnapshot } from "./progress";

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xp: number;
  earned: (p: ProgressSnapshot) => boolean;
}

/** Achievements are pure functions of the saved progress, so client and server agree on them. */
export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: "first-pickup",
    title: "First Pick",
    description: "Pick up your first piece of litter.",
    xp: 25,
    earned: (p) => p.stats.litterCollected >= 1,
  },
  {
    id: "segregation-pro",
    title: "Segregation Pro",
    description: "Sort 12 pieces of waste into the right bins.",
    xp: 25,
    earned: (p) => p.stats.litterSorted >= 12,
  },
  {
    id: "street-cleaner",
    title: "Street Cleaner",
    description: "Complete Clean up Bharathi Street.",
    xp: 25,
    earned: (p) => p.missions[CLEAN_BHARATHI.id] === "complete",
  },
  {
    id: "spotless",
    title: "Spotless",
    description: "Finish a clean-up without a single sorting mistake.",
    xp: 50,
    earned: (p) => p.stats.perfectMissions >= 1,
  },
  {
    id: "explorer",
    title: "Know Your Neighbourhood",
    description: "Visit every street in Thiru Nagar, the park and the temple.",
    xp: 50,
    earned: (p) => PLACES.every((place) => p.stats.placesVisited.includes(place)),
  },
  {
    id: "on-foot",
    title: "On Foot",
    description: "Walk 1 km around the neighbourhood.",
    xp: 25,
    earned: (p) => p.stats.distanceWalked >= 1000,
  },
  {
    id: "rising-citizen",
    title: "Rising Citizen",
    description: "Reach level 3.",
    xp: 25,
    earned: (p) => levelForXp(p.xp) >= 3,
  },
  {
    id: "green-thumb",
    title: "Green Thumb",
    description: "Plant a sapling in Thiru Nagar Park.",
    xp: 25,
    earned: (p) => p.stats.saplingsPlanted >= 1,
  },
  {
    id: "better-together",
    title: "Better Together",
    description: "Plant a sapling together with another citizen.",
    xp: 50,
    earned: (p) => p.stats.coopPlantings >= 1,
  },
  {
    id: "community-spirit",
    title: "Community Spirit",
    description: "Contribute to a community challenge.",
    xp: 25,
    earned: (p) => p.stats.challengeContributions >= 1,
  },
  {
    id: "pedal-power",
    title: "Pedal Power",
    description: "Ride a bicycle 1 km around the city.",
    xp: 25,
    earned: (p) => p.stats.distanceCycled >= 1000,
  },
  {
    id: "clear-path",
    title: "Clear Path",
    description: "Clear the footpaths around Eri Karai Market.",
    xp: 25,
    earned: (p) => p.world.footpathsClear,
  },
  {
    id: "crossing-guardian",
    title: "Crossing Guardian",
    description: "Help every elderly resident across the road by the lake.",
    xp: 50,
    earned: (p) => p.world.crossingsDone,
  },
  {
    id: "two-neighbourhoods",
    title: "Two Neighbourhoods",
    description: "Visit every street and landmark in Eri Karai as well as Thiru Nagar.",
    xp: 50,
    earned: (p) => [...PLACES, ...ERI_PLACES].every((place) => p.stats.placesVisited.includes(place)),
  },
];

export const ACHIEVEMENT_IDS: readonly string[] = ACHIEVEMENTS.map((a) => a.id);

/** Achievements the snapshot qualifies for but has not yet been awarded. */
export function pendingAchievements(p: ProgressSnapshot): AchievementDef[] {
  return ACHIEVEMENTS.filter((a) => !p.achievements.includes(a.id) && a.earned(p));
}
