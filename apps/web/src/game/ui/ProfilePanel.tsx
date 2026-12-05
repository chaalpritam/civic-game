"use client";

import { ACHIEVEMENTS, ERI_PLACES, PLACES, levelForXp, xpForLevel } from "@civic/shared";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";

const SYNC_LABEL = {
  idle: "",
  saving: "Saving…",
  saved: "All progress saved",
  offline: "Offline, will retry",
} as const;

function AccountCard() {
  const status = useGame((s) => s.accountStatus);
  const account = useGame((s) => s.account);
  const sync = useGame((s) => s.sync);

  if (status === "loading") return <p className="text-sm text-white/50">Checking your account…</p>;

  if (status === "guest") {
    return (
      <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-4">
        <p className="text-sm font-semibold">Playing as a guest</p>
        <p className="mt-1 text-sm text-white/70">Progress is saved on this device only. Sign in to keep it everywhere.</p>
        <a
          href="/signin?callbackUrl=/"
          className="mt-3 inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-black hover:bg-amber-300"
        >
          Sign in to save
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <p className="text-sm font-semibold">{account?.name ?? account?.email}</p>
      {account?.name && <p className="text-xs text-white/50">{account.email}</p>}
      <p className="mt-2 text-xs text-emerald-300">{SYNC_LABEL[sync]}</p>
      <a href="/signin" className="mt-2 inline-block text-xs text-white/60 underline-offset-4 hover:text-white hover:underline">
        Manage account
      </a>
    </div>
  );
}

export function ProfilePanel() {
  const xp = useProgress((s) => s.xp);
  const stats = useProgress((s) => s.stats);
  const unlocked = useProgress((s) => s.achievements);
  const level = levelForXp(xp);

  return (
    <div className="space-y-6">
      <AccountCard />

      <div className="flex items-baseline gap-3">
        <span className="text-4xl font-black">Level {level}</span>
        <span className="font-mono text-sm text-white/60">
          {xp} / {xpForLevel(level + 1)} XP
        </span>
      </div>

      <div>
        <p className="text-xs font-semibold tracking-[0.3em] text-amber-300 uppercase">
          Achievements {unlocked.length}/{ACHIEVEMENTS.length}
        </p>
        <ul className="mt-3 grid grid-cols-1 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const done = unlocked.includes(a.id);
            return (
              <li key={a.id} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${done ? "bg-amber-400/15" : "bg-white/5 opacity-55"}`}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${done ? "bg-amber-400 text-black" : "border border-white/30"}`}>
                  {done ? "★" : ""}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{a.title}</span>
                  <span className="block text-xs text-white/60">{a.description}</span>
                </span>
                <span className="ml-auto font-mono text-[11px] text-white/50">+{a.xp}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <dt className="text-white/60">Litter picked up</dt>
        <dd className="text-right font-mono">{stats.litterCollected}</dd>
        <dt className="text-white/60">Waste sorted</dt>
        <dd className="text-right font-mono">{stats.litterSorted}</dd>
        <dt className="text-white/60">Saplings planted</dt>
        <dd className="text-right font-mono">
          {stats.saplingsPlanted}
          {stats.coopPlantings > 0 && <span className="text-white/50"> ({stats.coopPlantings} together)</span>}
        </dd>
        <dt className="text-white/60">Community contributions</dt>
        <dd className="text-right font-mono">{stats.challengeContributions}</dd>
        <dt className="text-white/60">Missions completed</dt>
        <dd className="text-right font-mono">{stats.missionsCompleted}</dd>
        <dt className="text-white/60">Distance walked</dt>
        <dd className="text-right font-mono">{(stats.distanceWalked / 1000).toFixed(2)} km</dd>
        <dt className="text-white/60">Places visited</dt>
        <dd className="text-right font-mono">
          {stats.placesVisited.filter((p) => PLACES.includes(p)).length}/{PLACES.length}
          <span className="text-white/50"> · Eri Karai {stats.placesVisited.filter((p) => ERI_PLACES.includes(p)).length}/{ERI_PLACES.length}</span>
        </dd>
      </dl>
    </div>
  );
}
