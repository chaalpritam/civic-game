import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * UI-level state: what the player sees and which screen is open. Anything
 * that changes every frame lives in runtime.ts instead.
 */

export type Mode = "title" | "playing" | "paused" | "map";

export interface Dialog {
  title: string;
  body: string[];
}

export interface Settings {
  sensitivity: number; // 0.2 – 3
  invertY: boolean;
  showFps: boolean;
}

interface GameStore {
  mode: Mode;
  ready: boolean;
  /** True when the browser refused pointer lock: play continues with drag-to-look. */
  lockless: boolean;
  prompt: string | null;
  dialog: Dialog | null;
  location: string;
  settings: Settings;
  setMode: (mode: Mode) => void;
  setReady: (ready: boolean) => void;
  setLockless: (lockless: boolean) => void;
  setPrompt: (prompt: string | null) => void;
  openDialog: (dialog: Dialog) => void;
  closeDialog: () => void;
  setLocation: (location: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
}

export const useGame = create<GameStore>()(
  persist(
    (set) => ({
      mode: "title",
      ready: false,
      lockless: false,
      prompt: null,
      dialog: null,
      location: "",
      settings: { sensitivity: 1, invertY: false, showFps: false },
      setMode: (mode) => set({ mode }),
      setReady: (ready) => set({ ready }),
      setLockless: (lockless) => set({ lockless }),
      setPrompt: (prompt) => set({ prompt }),
      openDialog: (dialog) => set({ dialog }),
      closeDialog: () => set({ dialog: null }),
      setLocation: (location) => set({ location }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    }),
    {
      name: "civic-settings",
      partialize: (s) => ({ settings: s.settings }),
    },
  ),
);
