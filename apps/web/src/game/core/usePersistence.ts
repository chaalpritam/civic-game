"use client";

import { useEffect } from "react";
import { ACHIEVEMENT_IDS, parseProgress, type Profile } from "@civic/shared";
import { ApiError, api } from "./api";
import { useGame } from "./store";
import {
  applyProgress,
  captureProgress,
  clearGuestProgress,
  loadGuestProgress,
  onProgressChange,
  saveGuestProgress,
} from "./save";

const SAVE_DELAY_MS = 1500;
const RETRY_MS = 10_000;

/**
 * Restore and autosave progress.
 *
 * Guests save to localStorage. Signed-in players load from and save to the
 * API: guest progress on this device moves to the account if it is further
 * along, saves carry an optimistic-concurrency version, a conflict loads the
 * newer save from the other device, and network failures retry.
 */
export function usePersistence() {
  useEffect(() => {
    const ui = useGame.getState();
    let cancelled = false;
    let mode: "guest" | "account" = "guest";
    let version = 0;
    let saving = false;
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const becomeGuest = (reason?: string) => {
      mode = "guest";
      ui.setAccount(null);
      if (reason) ui.notify(reason, "warn");
    };

    async function saveToAccount() {
      if (saving) {
        pending = true;
        return;
      }
      saving = true;
      ui.setSync("saving");
      try {
        const res = await api.saveProgress({ progress: captureProgress(), version });
        version = res.version;
        ui.setSync("saved");
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          const latest = await api.loadProgress();
          version = latest.version;
          const progress = parseProgress(latest.progress, ACHIEVEMENT_IDS);
          if (progress) applyProgress(progress);
          ui.notify("Progress updated from another device.");
          ui.setSync("saved");
        } else if (err instanceof ApiError && err.status === 401) {
          becomeGuest("You were signed out. Progress is now saved on this device.");
          saveGuestProgress(captureProgress());
        } else {
          ui.setSync("offline");
          clearTimeout(timer);
          timer = setTimeout(() => void saveToAccount(), RETRY_MS);
        }
      } finally {
        saving = false;
        if (pending) {
          pending = false;
          void saveToAccount();
        }
      }
    }

    async function start() {
      let profile: Profile | null = null;
      try {
        profile = await api.me();
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 401)) {
          ui.notify("Couldn't reach the game server. Progress is saved on this device.", "warn");
        }
      }
      if (cancelled) return;

      const guest = loadGuestProgress();
      if (!profile) {
        becomeGuest();
        if (guest) applyProgress(guest);
        return;
      }

      try {
        const res = await api.loadProgress();
        if (cancelled) return;
        mode = "account";
        version = res.version;
        ui.setAccount(profile);
        const server = parseProgress(res.progress, ACHIEVEMENT_IDS);
        if (guest && (!server || guest.xp > server.xp)) {
          applyProgress(guest);
          await saveToAccount();
          ui.notify("Your guest progress is now saved to your account.", "good");
        } else if (server) {
          applyProgress(server);
          ui.setSync("saved");
        }
        if (guest) clearGuestProgress();
      } catch {
        becomeGuest("Couldn't load your saved progress. Playing on this device for now.");
        if (guest) applyProgress(guest);
      }
    }

    const stop = onProgressChange(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (mode === "account") void saveToAccount();
        else saveGuestProgress(captureProgress());
      }, SAVE_DELAY_MS);
    });

    const onHide = () => {
      if (mode === "account") {
        // Best effort: keepalive lets the request finish while the page unloads.
        void api.saveProgress({ progress: captureProgress(), version }, true).catch(() => {});
      } else {
        saveGuestProgress(captureProgress());
      }
    };

    void start();
    window.addEventListener("pagehide", onHide);
    return () => {
      cancelled = true;
      stop();
      clearTimeout(timer);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);
}
