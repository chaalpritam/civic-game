"use client";

import { useEffect } from "react";
import { pendingAchievements } from "@civic/shared";
import { useProgress } from "./progress";
import { captureProgress, onProgressChange } from "./save";
import { useGame } from "./store";

/**
 * Award achievements as soon as they are earned: a banner and the XP reward.
 * The server re-checks them when progress is saved. Restored saves do not
 * trigger this (onProgressChange ignores applyProgress).
 */
export function useAchievements() {
  useEffect(() => {
    let checking = false;
    const check = () => {
      if (checking) return; // awarding XP below changes progress again
      checking = true;
      try {
        // Loop: XP from one achievement can earn another (e.g. reaching level 3).
        for (let earned = pendingAchievements(captureProgress()); earned.length; earned = pendingAchievements(captureProgress())) {
          for (const a of earned) {
            useProgress.setState((s) => ({ achievements: [...s.achievements, a.id] }));
            useGame.getState().showBanner({ kicker: "Achievement unlocked", title: a.title, detail: a.description });
            useProgress.getState().addXp(a.xp, a.title);
          }
        }
      } finally {
        checking = false;
      }
    };
    return onProgressChange(check);
  }, []);
}
