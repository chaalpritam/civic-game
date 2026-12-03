import { create } from "zustand";
import { levelForXp, type MissionStatus } from "@civic/shared";
import { useGame } from "./store";

/**
 * Player progression and world state: XP, mission status and the flags that
 * change the city. Kept separate from the UI store because Phase 3 saves it
 * to the player's account and Phase 4 shares the world flags between players.
 */

export type { MissionStatus } from "@civic/shared";

export interface WorldState {
  /** Bharathi Street has been cleaned: litter, stains and the garbage heap are gone. */
  bharathiClean: boolean;
}

interface ProgressStore {
  xp: number;
  missions: Record<string, MissionStatus>;
  world: WorldState;
  addXp: (amount: number, reason: string) => void;
  setMission: (id: string, status: MissionStatus) => void;
  setWorld: (patch: Partial<WorldState>) => void;
}

export const useProgress = create<ProgressStore>()((set, get) => ({
  xp: 0,
  missions: {},
  world: { bharathiClean: false },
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
}));
