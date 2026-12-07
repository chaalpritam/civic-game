"use client";

import { useEffect, useState } from "react";
import { CITY_GOALS, CURRENT_CITY, cityProgress, neighbourhoodById, type CommunityStats, type NeighbourhoodDef } from "@civic/shared";
import { useShallow } from "zustand/react/shallow";
import { sharedProgress, useSharedWorld } from "../net/world";
import { useNet } from "../net/store";
import { api } from "../core/api";
import { useProgress } from "../core/progress";

/** The player's share of each neighbourhood's improvement, plus totals from every player. */
export function NeighbourhoodPanel() {
  const online = useNet((s) => s.status === "online");
  const [community, setCommunity] = useState<CommunityStats | null>(null);

  useEffect(() => {
    let live = true;
    api
      .city()
      .then((c) => live && setCommunity(c))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="w-64 space-y-5 rounded-2xl border border-white/10 bg-black/45 p-4 text-sm text-white">
      {CURRENT_CITY.neighbourhoods.map((id) => {
        const n = neighbourhoodById(id);
        return n ? <Goals key={id} n={n} /> : null;
      })}
      {!online && <p className="text-[11px] text-white/50">Offline: shared goals update when you reconnect.</p>}
      {community && community.players > 0 && (
        <div className="border-t border-white/10 pt-3 text-xs text-white/70">
          <p className="mb-1 font-semibold text-white/85">Everyone in {CURRENT_CITY.name}</p>
          <p>
            {community.players} {community.players === 1 ? "citizen" : "citizens"} · {community.litterSorted} items sorted ·{" "}
            {community.streetsCleaned} {community.streetsCleaned === 1 ? "street" : "streets"} cleaned
          </p>
        </div>
      )}
    </div>
  );
}

function Goals({ n }: { n: NeighbourhoodDef }) {
  const world = useProgress((s) => s.world);
  const shared = useSharedWorld(useShallow(sharedProgress));
  const { done, total } = cityProgress(world, shared, n.id);
  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.3em] text-amber-300 uppercase">{n.name}</p>
      <div className="mt-2 flex items-baseline justify-between">
        <span className="font-bold">Neighbourhood</span>
        <span className="font-mono text-xs text-white/70">
          {done}/{total} improved
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-emerald-400" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <ul className="mt-3 space-y-1.5">
        {CITY_GOALS.filter((g) => g.neighbourhood === n.id).map((g) => {
          const complete = g.done(world, shared);
          return (
            <li key={g.id} className={`flex items-center gap-2 ${g.available ? "" : "opacity-45"}`}>
              <span className={`h-3 w-3 shrink-0 rounded-full ${complete ? "bg-emerald-400" : "border border-white/40"}`} />
              <span className={complete ? "text-white/60 line-through" : ""}>{g.title}</span>
              {!g.available && <span className="ml-auto text-[10px] tracking-wider text-white/50 uppercase">Soon</span>}
              {g.available && g.shared && !complete && (
                <span className="ml-auto text-[10px] tracking-wider text-sky-300 uppercase">Together</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
