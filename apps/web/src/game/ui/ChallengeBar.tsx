"use client";

import { COMMUNITY_CHALLENGE } from "@civic/shared";
import { useSharedWorld } from "../net/world";

/** The neighbourhood's community challenge, under the presence pill. */
export function ChallengeBar() {
  const challenge = useSharedWorld((s) => s.challenge);
  if (!challenge) return null;
  const done = challenge.completedAt !== null;
  const pct = (challenge.progress / challenge.goal) * 100;
  return (
    <div className="absolute top-[6.6rem] left-6 w-64 rounded-xl bg-black/45 px-3 py-2 text-xs text-white/85 backdrop-blur-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-emerald-300">{COMMUNITY_CHALLENGE.title}</span>
        <span className="font-mono text-white/70">
          {challenge.progress}/{challenge.goal}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-emerald-400 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] text-white/60">
        {done
          ? "Done together! Festival lights are up."
          : `Sort waste with everyone. Your share: ${challenge.yours}/${COMMUNITY_CHALLENGE.perPlayerCap}`}
      </p>
    </div>
  );
}
