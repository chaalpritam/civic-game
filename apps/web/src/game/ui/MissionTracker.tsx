"use client";

import { useCrossings } from "../missions/crossings";
import { useFootpaths } from "../missions/footpaths";
import { useProgress } from "../core/progress";
import { parkKnown, treesPlanted, useParkDrive, usePlanting } from "../missions/planting";
import { useNet } from "../net/store";
import { useSharedWorld } from "../net/world";
import { CARRY_LIMIT, LITTER_TYPES, litterById, useCleanup } from "../missions/cleanup";
import { useAreaMissions } from "../missions/area";

function Objective({ done, text, count }: { done: boolean; text: string; count?: string }) {
  return (
    <li className={`flex items-center gap-2 ${done ? "text-white/45 line-through" : ""}`}>
      <span className={`h-3 w-3 shrink-0 rounded-sm border ${done ? "border-emerald-400 bg-emerald-400" : "border-white/60"}`} />
      <span className="flex-1">{text}</span>
      {count && <span className="font-mono text-xs text-white/70">{count}</span>}
    </li>
  );
}

const PANEL = "w-72 rounded-xl bg-black/45 p-4 text-sm backdrop-blur-sm drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]";

function CleanupTracker() {
  const mission = useAreaMissions((s) => s.missions.cleanup);
  const status = useProgress((s) => (mission ? (s.missions[mission.def.id] ?? "available") : "complete"));
  const collected = useCleanup((s) => s.collected.length);
  const sorted = useCleanup((s) => s.sorted);
  const carried = useCleanup((s) => s.carried);

  if (!mission || status === "complete") return null;
  const total = mission.litter.length;

  return (
    <div className={PANEL}>
      <p className="text-[10px] font-bold tracking-[0.3em] text-amber-300 uppercase">
        {status === "available" ? "New mission" : "Mission"}
      </p>
      <p className="mt-0.5 font-bold">{mission.def.title}</p>
      <ul className="mt-2.5 space-y-1.5">
        {status === "available" ? (
          <Objective done={false} text={`Talk to Meena on ${mission.street}`} />
        ) : (
          <>
            <Objective done={collected === total} text="Pick up litter" count={`${collected}/${total}`} />
            <Objective done={sorted === total} text="Sort it into the right bins" count={`${sorted}/${total}`} />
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

function PlantTracker() {
  const drive = useParkDrive((s) => s.drive);
  const status = useProgress((s) => (drive ? (s.missions[drive.def.id] ?? "available") : "complete"));
  const planted = useSharedWorld((s) => treesPlanted(s));
  const known = useSharedWorld((s) => parkKnown(s));
  const mine = usePlanting((s) => s.spot);
  const helpers = useSharedWorld((s) => (mine ? (s.planting[mine]?.planters.length ?? 0) : 0));
  const progress = useSharedWorld((s) => (mine ? (s.planting[mine]?.progress ?? 0) : 0));
  const online = useNet((s) => s.status === "online");

  // Only once the player has taken it on (or Kavya is offering it and the world is reachable).
  if (!drive || status !== "active") return null;
  const total = drive.spots.length;

  return (
    <div className={PANEL}>
      <p className="text-[10px] font-bold tracking-[0.3em] text-emerald-300 uppercase">Multiplayer mission</p>
      <p className="mt-0.5 font-bold">{drive.def.title}</p>
      <ul className="mt-2.5 space-y-1.5">
        <Objective done={known && planted === total} text={`Plant saplings in ${drive.park}`} count={known ? `${planted}/${total}` : "…"} />
      </ul>
      {mine ? (
        <div className="mt-3 border-t border-white/10 pt-2.5">
          <p className="text-[11px] text-white/70">
            Planting{helpers > 1 ? ` with ${helpers - 1} ${helpers - 1 === 1 ? "neighbour" : "neighbours"}` : " alone"}
          </p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-emerald-400 transition-[width] duration-100" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      ) : (
        <p className="mt-2.5 text-[11px] text-white/55">
          {online ? "Faster with friends: up to three can plant one bed." : "Offline: planting resumes when you reconnect."}
        </p>
      )}
    </div>
  );
}

function FootpathTracker() {
  const mission = useAreaMissions((s) => s.missions.footpaths);
  const status = useProgress((s) => (mission ? (s.missions[mission.def.id] ?? "available") : "complete"));
  const cleared = useFootpaths((s) => s.cleared.length);
  if (!mission || status !== "active") return null;
  const total = mission.obstructions.length;
  return (
    <div className={PANEL}>
      <p className="text-[10px] font-bold tracking-[0.3em] text-amber-300 uppercase">Mission</p>
      <p className="mt-0.5 font-bold">{mission.def.title}</p>
      <ul className="mt-2.5 space-y-1.5">
        <Objective done={cleared === total} text={`Clear the footpaths on ${mission.street}`} count={`${cleared}/${total}`} />
      </ul>
    </div>
  );
}

function CrossingTracker() {
  const mission = useAreaMissions((s) => s.missions.crossings);
  const status = useProgress((s) => (mission ? (s.missions[mission.def.id] ?? "available") : "complete"));
  const helped = useCrossings((s) => s.helped.length);
  const following = useCrossings((s) => mission?.elders.find((e) => e.id === s.following)?.name ?? null);
  const waiting = useCrossings((s) => s.waiting);
  if (!mission || status !== "active") return null;
  const total = mission.elders.length;
  return (
    <div className={PANEL}>
      <p className="text-[10px] font-bold tracking-[0.3em] text-amber-300 uppercase">Mission</p>
      <p className="mt-0.5 font-bold">{mission.def.title}</p>
      <ul className="mt-2.5 space-y-1.5">
        <Objective done={helped === total} text="Help residents across the road" count={`${helped}/${total}`} />
      </ul>
      <p className="mt-2.5 text-[11px] text-white/55">
        {following
          ? waiting
            ? `${following} is waiting for you. Go back!`
            : `${following} is following you. Lead them over the zebra crossing.`
          : "Look for residents waiting at the zebra crossings (blue on the map)."}
      </p>
    </div>
  );
}

/** Active missions, stacked under the XP bar. */
export function MissionTracker() {
  return (
    <div className="absolute top-20 right-6 flex flex-col gap-3">
      <PlantTracker />
      <CleanupTracker />
      <FootpathTracker />
      <CrossingTracker />
    </div>
  );
}
