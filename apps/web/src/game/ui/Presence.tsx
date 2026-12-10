"use client";

import { useNet } from "../net/store";
import { useGame } from "../core/store";

/** Connection, and how many people are in this area. */
export function PresencePill() {
  const status = useNet((s) => s.status);
  const others = useNet((s) => Object.keys(s.players).length);
  const you = useNet((s) => s.you);
  const district = useGame((s) => s.district);

  const dot = status === "online" ? "bg-emerald-400" : status === "connecting" ? "bg-amber-400 animate-pulse" : "bg-white/40";
  const text =
    status === "online"
      ? others === 0
        ? `Only you in ${district || "this area"}`
        : `${others + 1} citizens here`
      : status === "connecting"
        ? "Connecting…"
        : "Offline · playing solo";

  return (
    <div className="absolute top-[4.5rem] left-6 flex items-center gap-2 rounded-full bg-black/45 px-3 py-1 text-xs text-white/85 backdrop-blur-sm">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      <span>{text}</span>
      {status === "online" && you && <span className="text-white/50">· you are {you.name}</span>}
    </div>
  );
}
