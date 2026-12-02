"use client";

import { useGame } from "../core/store";
import { NEIGHBOURHOOD } from "../world/layout";
import { ControlsList } from "./Key";
import { resumeGame } from "./useInput";

export function TitleScreen() {
  const ready = useGame((s) => s.ready);
  return (
    <div className="absolute inset-0 flex items-end bg-gradient-to-r from-black/80 via-black/45 to-transparent sm:items-center">
      <div className="w-full max-w-xl px-8 pb-12 sm:px-16 sm:pb-0">
        <p className="mb-3 text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">{NEIGHBOURHOOD} · Chennai</p>
        <h1 className="text-7xl leading-none font-black tracking-tight text-white sm:text-8xl">CIVIC</h1>
        <p className="mt-4 max-w-sm text-lg text-white/80">Explore the neighbourhood. Leave it better than you found it.</p>

        <button
          type="button"
          disabled={!ready}
          onClick={() => void resumeGame()}
          className="group mt-10 inline-flex items-center gap-4 rounded-xl bg-amber-400 px-8 py-4 text-lg font-bold text-black shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-200/60 disabled:cursor-wait disabled:bg-white/20 disabled:text-white/60 disabled:shadow-none"
        >
          {ready ? "Play" : "Loading city…"}
          {ready && <span className="transition group-hover:translate-x-1">→</span>}
        </button>

        <div className="mt-10 hidden sm:block">
          <ControlsList compact />
        </div>
        <p className="mt-8 text-xs text-white/40">Desktop browser with keyboard and mouse recommended.</p>
      </div>
    </div>
  );
}
