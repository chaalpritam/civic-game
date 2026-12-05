import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Profile } from "@civic/shared";

/**
 * UI-level state: what the player sees and which screen is open. Anything
 * that changes every frame lives in runtime.ts instead.
 */

export type Mode = "title" | "playing" | "paused" | "map";

export interface Dialog {
  title: string;
  body: string[];
}

export type ToastTone = "info" | "good" | "warn";

export interface Toast {
  id: number;
  text: string;
  tone: ToastTone;
}

/** Big centre-screen moment: mission complete, level up. Shown one at a time. */
export interface Banner {
  kicker: string;
  title: string;
  detail?: string;
}

/** Where progress is being saved. */
export type AccountStatus = "loading" | "guest" | "signed-in";
export type SyncStatus = "idle" | "saving" | "saved" | "offline";

export interface Settings {
  sensitivity: number; // 0.2 – 3
  invertY: boolean;
  showFps: boolean;
  /** Saved settings from before the mini-map existed lack this, so off-by-default reads as "shown". */
  hideMinimap?: boolean;
}

interface GameStore {
  mode: Mode;
  ready: boolean;
  /** True when the browser refused pointer lock: play continues with drag-to-look. */
  lockless: boolean;
  prompt: string | null;
  dialog: Dialog | null;
  location: string;
  /** Name of the neighbourhood the player is in. */
  district: string;
  account: Profile | null;
  accountStatus: AccountStatus;
  sync: SyncStatus;
  toasts: Toast[];
  banners: Banner[];
  settings: Settings;
  setMode: (mode: Mode) => void;
  setReady: (ready: boolean) => void;
  setLockless: (lockless: boolean) => void;
  setPrompt: (prompt: string | null) => void;
  openDialog: (dialog: Dialog) => void;
  closeDialog: () => void;
  setLocation: (location: string) => void;
  setDistrict: (district: string) => void;
  setAccount: (account: Profile | null) => void;
  setSync: (sync: SyncStatus) => void;
  notify: (text: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
  showBanner: (banner: Banner) => void;
  nextBanner: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
}

let nextToastId = 1;

export const useGame = create<GameStore>()(
  persist(
    (set) => ({
      mode: "title",
      ready: false,
      lockless: false,
      prompt: null,
      dialog: null,
      location: "",
      district: "",
      account: null,
      accountStatus: "loading",
      sync: "idle",
      toasts: [],
      banners: [],
      settings: { sensitivity: 1, invertY: false, showFps: false },
      setMode: (mode) => set({ mode }),
      setReady: (ready) => set({ ready }),
      setLockless: (lockless) => set({ lockless }),
      setPrompt: (prompt) => set({ prompt }),
      openDialog: (dialog) => set({ dialog }),
      closeDialog: () => set({ dialog: null }),
      setLocation: (location) => set({ location }),
      setDistrict: (district) => set({ district }),
      setAccount: (account) => set({ account, accountStatus: account ? "signed-in" : "guest" }),
      setSync: (sync) => set({ sync }),
      notify: (text, tone = "info") =>
        set((s) => ({ toasts: [...s.toasts.slice(-3), { id: nextToastId++, text, tone }] })),
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      showBanner: (banner) => set((s) => ({ banners: [...s.banners, banner] })),
      nextBanner: () => set((s) => ({ banners: s.banners.slice(1) })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    }),
    {
      name: "civic-settings",
      partialize: (s) => ({ settings: s.settings }),
    },
  ),
);
