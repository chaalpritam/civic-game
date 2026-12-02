"use client";

import { useProgress } from "../core/progress";
import { CARRY_LIMIT, CLEANUP_ID, CLEANUP_TITLE, LITTER, LITTER_TYPES, litterById, useCleanup } from "../missions/cleanup";

function Objective({ done, text, count }: { done: boolean; text: string; count?: string }) {
  return (
    <li className={`flex items-center gap-2 ${done ? "text-white/45 line-through" : ""}`}>
      <span className={`h-3 w-3 shrink-0 rounded-sm border ${done ? "border-emerald-400 bg-emerald-400" : "border-white/60"}`} />
      <span className="flex-1">{text}</span>
      {count && <span className="font-mono text-xs text-white/70">{count}</span>}
    </li>
  );
}

/** Compact current-mission panel under the XP bar. */
export function MissionTracker() {
  const status = useProgress((s) => s.missions[CLEANUP_ID] ?? "available");
  const collected = useCleanup((s) => s.collected.length);
  const sorted = useCleanup((s) => s.sorted);
  const carried = useCleanup((s) => s.carried);

  if (status === "complete") return null;

  return (
    <div className="absolute top-20 right-6 w-72 rounded-xl bg-black/45 p-4 text-sm backdrop-blur-sm drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
      <p className="text-[10px] font-bold tracking-[0.3em] text-amber-300 uppercase">
        {status === "available" ? "New mission" : "Mission"}
      </p>
      <p className="mt-0.5 font-bold">{CLEANUP_TITLE}</p>
      <ul className="mt-2.5 space-y-1.5">
        {status === "available" ? (
          <Objective done={false} text="Talk to Meena by the park" />
        ) : (
          <>
            <Objective done={collected === LITTER.length} text="Pick up litter" count={`${collected}/${LITTER.length}`} />
            <Objective done={sorted === LITTER.length} text="Sort it into the right bins" count={`${sorted}/${LITTER.length}`} />
          </>
        )}
      </ul>
      {status === "active" && (
        <div className="mt-3 border-t border-white/10 pt-2.5">
          <p className="text-[11px] text-white/60">
            Carrying {carried.length}/{CARRY_LIMIT}
          </p>
          {carried.length > 0 ? (
            <ol className="mt-1 space-y-0.5">
              {carried.map((id, i) => (
                <li key={id} className={i === 0 ? "font-semibold" : "text-white/70"}>
                  {i === 0 ? "▸ " : "  "}
                  {LITTER_TYPES[litterById(id).type].name}
                  {i === 0 && <span className="ml-1 text-[11px] font-normal text-white/50">(next)</span>}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-1 text-white/50">Nothing yet</p>
          )}
        </div>
      )}
    </div>
  );
}
