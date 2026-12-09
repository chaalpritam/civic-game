import { create } from "zustand";
import {
  emptyProgress,
  levelForXp,
  type MissionStatus,
  type Appearance,
  type PlayerStats,
  type WorldState,
} from "@civic/shared";
import { useGame } from "./store";

/**
 * Player progression and world state: XP, missions, stats, achievements and
 * the flags that change the city. This is what gets saved, locally for
 * guests and to the account when signed in (see save.ts).
 */

export type { MissionStatus, WorldState } from "@civic/shared";

type CountStat = Exclude<keyof PlayerStats, "placesVisited" | "areasVisited">;

interface ProgressStore {
  xp: number;
  missions: Record<string, MissionStatus>;
  world: WorldState;
  stats: PlayerStats;
  achievements: string[];
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
  addXp: (amount: number, reason: string) => void;
  setMission: (id: string, status: MissionStatus) => void;
  setWorld: (patch: Partial<WorldState>) => void;
  addStat: (stat: CountStat, amount?: number) => void;
  /** Record a named place as visited (for the explorer achievement). */
  visit: (place: string) => void;
  /** Record a real map area as played in, by "<tile x>-<tile y>". */
  visitArea: (area: string) => void;
}

const initial = emptyProgress();

export const useProgress = create<ProgressStore>()((set, get) => ({
  xp: initial.xp,
  missions: initial.missions,
  world: initial.world,
  stats: initial.stats,
  achievements: initial.achievements,
  appearance: initial.appearance,
  setAppearance: (appearance) => set({ appearance }),
  addXp: (amount, reason) => {
    const before = levelForXp(get().xp);
    const xp = get().xp + amount;
    set({ xp });
    const ui = useGame.getState();
    ui.notify(`+${amount} XP · ${reason}`, "good");
    const after = levelForXp(xp);
    if (after > before) {
      ui.showBanner({ kicker: "Level up", title: `Level ${after}`, detail: "Thiru Nagar is starting to notice you." });
    }
  },
  setMission: (id, status) => set((s) => ({ missions: { ...s.missions, [id]: status } })),
  setWorld: (patch) => set((s) => ({ world: { ...s.world, ...patch } })),
  addStat: (stat, amount = 1) => set((s) => ({ stats: { ...s.stats, [stat]: s.stats[stat] + amount } })),
  visit: (place) => {
    const { stats } = get();
    if (!place || stats.placesVisited.includes(place)) return;
    set({ stats: { ...stats, placesVisited: [...stats.placesVisited, place] } });
  },
  visitArea: (area) => {
    const { stats } = get();
    if (stats.areasVisited.includes(area)) return;
    set({ stats: { ...stats, areasVisited: [...stats.areasVisited, area] } });
  },
}));
