"use client";

import { useState } from "react";
import { useGame } from "../core/store";
import { NEIGHBOURHOOD } from "../world/layout";
import { ControlsList } from "./Key";
import { resumeGame } from "./useInput";
import { useRealWorld } from "../real/store";
import { hasChosenPlace, placeFromUrl } from "../real/place";
import { PlacePicker } from "./PlacePicker";

export function TitleScreen() {
  const ready = useGame((s) => s.ready);
  const accountStatus = useGame((s) => s.accountStatus);
  const account = useGame((s) => s.account);
  const place = useRealWorld((s) => s.place);
  const status = useRealWorld((s) => s.status);
  const error = useRealWorld((s) => s.error);
  const note = useRealWorld((s) => s.note);
  const loadingLabel = place ? `Loading ${place.name}…` : "Loading city…";
  // First visit (and no shared link): start by asking where to play.
  const [picking, setPicking] = useState(() => !hasChosenPlace() && !placeFromUrl());
  return (
    <div className="absolute inset-0 flex items-end bg-gradient-to-r from-black/80 via-black/45 to-transparent sm:items-center">
      <div className="w-full max-w-xl px-8 pb-12 sm:px-16 sm:pb-0">
        <p className="mb-3 text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">{place ? `${place.name} · ${place.city}` : `${NEIGHBOURHOOD} · Chennai`}</p>
        <h1 className="text-7xl leading-none font-black tracking-tight text-white sm:text-8xl">CIVIC</h1>
        <p className="mt-4 max-w-sm text-lg text-white/80">Explore the neighbourhood. Leave it better than you found it.</p>

        <button
          type="button"
          disabled={!ready}
          onClick={() => void resumeGame()}
          className="group mt-10 inline-flex items-center gap-4 rounded-xl bg-amber-400 px-8 py-4 text-lg font-bold text-black shadow-lg shadow-amber-500/20 transition hover:bg-amber-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-200/60 disabled:cursor-wait disabled:bg-white/20 disabled:text-white/60 disabled:shadow-none"
        >
          {ready ? "Play" : loadingLabel}
          {ready && <span className="transition group-hover:translate-x-1">→</span>}
        </button>

        <p className="mt-4 text-sm text-white/75">
          Playing in <span className="font-semibold text-white">{place ? `${place.name}, ${place.city}` : `${NEIGHBOURHOOD} (story)`}</span>
          {" · "}
          <button type="button" onClick={() => setPicking(true)} className="font-semibold text-amber-300 underline-offset-4 hover:underline">
            Change place
          </button>
        </p>

        {place && status === "loading" && (
          <p className="mt-4 max-w-sm text-sm text-white/60">
            {note ?? "Building the streets from OpenStreetMap. The first visit to a place can take up to a minute."}
          </p>
        )}
        {place && status === "error" && (
          <p className="mt-4 max-w-sm text-sm text-amber-200">
            {error}{" "}
            <button type="button" onClick={() => void useRealWorld.getState().load()} className="font-semibold underline underline-offset-4">
              Try again
            </button>
          </p>
        )}

        <p className="mt-4 h-5 text-sm text-white/70">
          {accountStatus === "signed-in" && (
            <>
              Playing as <span className="font-semibold text-white">{account?.name ?? account?.email}</span>
            </>
          )}
          {accountStatus === "guest" && (
            <>
              Playing as a guest ·{" "}
              <a href="/signin?callbackUrl=/" className="font-semibold text-amber-300 underline-offset-4 hover:underline">
                Sign in to save your progress
              </a>
            </>
          )}
        </p>

        <div className="mt-8 hidden sm:block">
          <ControlsList compact />
        </div>
        <p className="mt-8 text-xs text-white/40">Desktop browser with keyboard and mouse recommended.</p>
      </div>
      {picking && <PlacePicker onClose={() => setPicking(false)} />}
    </div>
  );
}
