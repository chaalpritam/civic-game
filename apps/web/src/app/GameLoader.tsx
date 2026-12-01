"use client";

import dynamic from "next/dynamic";

// The game touches WebGL, pointer lock and WASM physics: browser only.
const Game = dynamic(() => import("@/game/Game"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-black text-sm tracking-[0.3em] text-white/60 uppercase">
      Loading CIVIC…
    </div>
  ),
});

export function GameLoader() {
  return <Game />;
}
