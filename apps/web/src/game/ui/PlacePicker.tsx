"use client";

import { useEffect, useRef, useState } from "react";
import { ATTRIBUTION, PLAY_CITIES, type PlaceResult } from "@civic/shared";
import { api } from "../core/api";
import { useRealWorld } from "../real/store";
import { placeAt, type RealPlace } from "../real/place";
import { deviceLocation, LOCATION_PROBLEM, type LocationProblem } from "../real/deviceLocation";
import { NEIGHBOURHOOD } from "../world/layout";

const SEARCH_DELAY_MS = 450;

type Search = { status: "idle" } | { status: "searching" } | { status: "done"; results: PlaceResult[] } | { status: "error"; message: string };

function useSearch(query: string): Search {
  const [search, setSearch] = useState<Search>({ status: "idle" });
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSearch({ status: "idle" });
      return;
    }
    const abort = new AbortController();
    // Wait for typing to pause, so each search costs one request.
    const timer = setTimeout(() => {
      setSearch({ status: "searching" });
      api
        .searchPlaces(q, abort.signal)
        .then((r) => setSearch({ status: "done", results: r.results }))
        .catch(() => {
          if (!abort.signal.aborted) setSearch({ status: "error", message: "Search isn't available right now. Pick a city instead, or try again shortly." });
        });
    }, SEARCH_DELAY_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query]);
  return search;
}

/** Where to play: the player's own location, a searched place, one of the cities, or the story city. */
export function PlacePicker({ onClose, onChosen }: { onClose: () => void; onChosen?: () => void }) {
  const current = useRealWorld((s) => s.place);
  const [query, setQuery] = useState("");
  const search = useSearch(query);
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const choose = (place: RealPlace | null) => {
    useRealWorld.getState().choose(place);
    onClose();
    onChosen?.();
  };

  const useMyLocation = () => {
    setLocating(true);
    setProblem(null);
    deviceLocation()
      .then(choose)
      .catch((p: LocationProblem) => setProblem(LOCATION_PROBLEM[p] ?? LOCATION_PROBLEM.unavailable))
      .finally(() => setLocating(false));
  };

  const isCurrent = (lat: number, lon: number) => current !== null && Math.abs(current.lat - lat) < 1e-4 && Math.abs(current.lon - lon) < 1e-4;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Choose where to play"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#141a18]/95 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 pt-5 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">Choose a place</p>
            <h2 className="mt-1 text-2xl font-black">Where do you want to play?</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm text-white/70 hover:bg-white/10 hover:text-white">
            Close
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5">
          <section>
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="flex w-full items-center gap-4 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-left transition hover:bg-amber-400/20 disabled:cursor-wait disabled:opacity-70"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-lg text-black">◎</span>
              <span>
                <span className="block font-bold">{locating ? "Finding you…" : "Use my location"}</span>
                <span className="block text-sm text-white/65">Play on your own streets. Your exact location stays on this device.</span>
              </span>
            </button>
            {problem && <p className="mt-2 text-sm text-amber-200">{problem}</p>}
          </section>

          <section>
            <label htmlFor="place-search" className="text-xs font-semibold tracking-[0.25em] text-white/60 uppercase">
              Search for a place
            </label>
            <input
              id="place-search"
              ref={input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="A neighbourhood, street or landmark: Mylapore, Shoreditch, Marina Beach…"
              autoComplete="off"
              className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base placeholder:text-white/35 focus:border-amber-300 focus:outline-none"
            />
            <SearchResults search={search} onPick={(r) => choose(placeAt(r, r.name, r.detail.split(",")[0]?.trim() || r.name, "search"))} />
          </section>

          <section>
            <p className="text-xs font-semibold tracking-[0.25em] text-white/60 uppercase">Or pick a city</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => choose(null)}
                className={`rounded-xl border px-3 py-2.5 text-left transition hover:border-amber-300/70 hover:bg-white/5 ${current === null ? "border-amber-300 bg-amber-300/10" : "border-white/10"}`}
              >
                <span className="block font-bold">{NEIGHBOURHOOD} · story</span>
                <span className="block text-xs text-white/60">Hand-built Chennai, with missions</span>
              </button>
              {PLAY_CITIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => choose(placeAt(c, c.start, c.name, "city"))}
                  className={`rounded-xl border px-3 py-2.5 text-left transition hover:border-amber-300/70 hover:bg-white/5 ${isCurrent(c.lat, c.lon) ? "border-amber-300 bg-amber-300/10" : "border-white/10"}`}
                >
                  <span className="block font-bold">{c.name}</span>
                  <span className="block text-xs text-white/60">
                    {c.start}, {c.country}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <p className="border-t border-white/10 px-6 py-3 text-xs text-white/45">
          Real places are built from map data {ATTRIBUTION}. The first visit to a new place can take up to a minute.
        </p>
      </div>
    </div>
  );
}

function SearchResults({ search, onPick }: { search: Search; onPick: (r: PlaceResult) => void }) {
  if (search.status === "idle") return null;
  if (search.status === "searching") return <p className="mt-2 text-sm text-white/60">Searching…</p>;
  if (search.status === "error") return <p className="mt-2 text-sm text-amber-200">{search.message}</p>;
  if (search.results.length === 0) return <p className="mt-2 text-sm text-white/60">No places found. Try adding the city, like &ldquo;Adyar, Chennai&rdquo;.</p>;
  return (
    <ul className="mt-2 divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10">
      {search.results.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onPick(r)} className="w-full px-4 py-2.5 text-left transition hover:bg-white/5">
            <span className="block font-semibold">{r.name}</span>
            {r.detail && <span className="block text-xs text-white/55">{r.detail}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
