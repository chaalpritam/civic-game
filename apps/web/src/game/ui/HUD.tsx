"use client";

import { useEffect, useRef, useState } from "react";
import { useGame, type Toast } from "../core/store";
import { ATTRIBUTION, levelForXp, xpForLevel } from "@civic/shared";
import { useRealWorld } from "../real/store";
import { useProgress } from "../core/progress";
import { Key } from "./Key";
import { MissionTracker } from "./MissionTracker";
import { MiniMap } from "./MiniMap";
import { PresencePill } from "./Presence";
import { ChallengeBar } from "./ChallengeBar";

export function HUD() {
  return (
    <div className="pointer-events-none absolute inset-0 text-white">
      <Location />
      <PresencePill />
      <ChallengeBar />
      <XpBar />
      <MissionTracker />
      <p className="absolute right-6 bottom-3 text-[10px] text-white/70 drop-shadow">
        Map data {ATTRIBUTION}
      </p>
      <MiniMap />
      <Toasts />
      <BannerView />
      <Prompt />
      <DialogPanel />
      <ControlsHint />
      <Fps />
      <LocklessHint />
    </div>
  );
}

function Location() {
  const location = useGame((s) => s.location);
  const placeName = useRealWorld((s) => s.place.name);
  const district = useGame((s) => s.district) || placeName;
  return (
    <div className="absolute top-5 left-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
      <p className="text-[11px] font-semibold tracking-[0.3em] text-amber-300 uppercase">
        {district}
      </p>
      <p
        key={location}
        className="animate-[fadeIn_0.4s_ease-out] text-lg font-bold"
      >
        {location}
      </p>
    </div>
  );
}

function XpBar() {
  const xp = useProgress((s) => s.xp);
  const level = levelForXp(xp);
  const floor = xpForLevel(level);
  const ceil = xpForLevel(level + 1);
  const pct = ((xp - floor) / (ceil - floor)) * 100;
  return (
    <div className="absolute top-5 right-6 flex items-center gap-3 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
      <div className="text-right">
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-amber-400 transition-[width] duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-1 font-mono text-[11px] text-white/75">
          {xp} / {ceil} XP
        </p>
      </div>
      <div className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-amber-400 bg-black/50 leading-none">
        <span className="text-[8px] font-bold tracking-widest text-amber-300">
          LVL
        </span>
        <span key={level} className="animate-[fadeIn_0.4s] text-lg font-black">
          {level}
        </span>
      </div>
    </div>
  );
}

function Prompt() {
  const prompt = useGame((s) => s.prompt);
  const dialog = useGame((s) => s.dialog);
  if (!prompt || dialog) return null;
  return (
    <div className="absolute bottom-28 left-1/2 flex -translate-x-1/2 animate-[fadeIn_0.15s_ease-out] items-center gap-3 rounded-full bg-black/60 py-2 pr-5 pl-2 backdrop-blur">
      <Key>E</Key>
      <span className="text-sm font-semibold">{prompt}</span>
    </div>
  );
}

function DialogPanel() {
  const dialog = useGame((s) => s.dialog);
  if (!dialog) return null;
  return (
    <div className="absolute bottom-10 left-1/2 w-[min(92vw,560px)] -translate-x-1/2 animate-[rise_0.25s_ease-out] rounded-2xl border border-white/10 bg-[#13201b]/90 p-6 shadow-2xl backdrop-blur">
      <h3 className="text-xs font-semibold tracking-[0.3em] text-amber-300 uppercase">
        {dialog.title}
      </h3>
      <div className="mt-3 space-y-2 text-[15px] leading-relaxed text-white/90">
        {dialog.body.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      <p className="mt-5 flex items-center gap-2 text-xs text-white/60">
        <Key>E</Key> Close
      </p>
    </div>
  );
}

function ControlsHint() {
  const [expanded, setExpanded] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setExpanded(false), 14000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="absolute bottom-5 left-6 rounded-xl bg-black/40 px-3 py-2 text-xs text-white/80 backdrop-blur-sm">
      {expanded ? (
        <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5">
          <span className="flex gap-0.5">
            <Key>W</Key>
            <Key>A</Key>
            <Key>S</Key>
            <Key>D</Key>
          </span>
          <span>Move</span>
          <Key wide>Shift</Key>
          <span>Sprint</span>
          <Key wide>Space</Key>
          <span>Jump</span>
          <Key>E</Key>
          <span>Interact</span>
          <Key wide>Tab</Key>
          <span>Map</span>
          <Key wide>Esc</Key>
          <span>Menu</span>
        </div>
      ) : (
        <span className="flex items-center gap-2">
          <Key wide>Tab</Key> Map <Key wide>Esc</Key> Menu
        </span>
      )}
    </div>
  );
}

function Fps() {
  const show = useGame((s) => s.settings.showFps);
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!show) return;
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      frames++;
      if (now - last >= 500) {
        if (el.current)
          el.current.textContent = `${Math.round((frames * 1000) / (now - last))} FPS`;
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [show]);
  if (!show) return null;
  return (
    <span
      ref={el}
      className="absolute right-6 bottom-5 font-mono text-xs text-white/80"
    />
  );
}

function LocklessHint() {
  const lockless = useGame((s) => s.lockless);
  if (!lockless) return null;
  return (
    <div className="absolute top-5 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-4 py-1.5 text-xs text-white/85 backdrop-blur">
      Drag to look · click the world to capture the mouse
    </div>
  );
}

const TONE: Record<Toast["tone"], string> = {
  info: "border-white/15",
  good: "border-emerald-400/60",
  warn: "border-amber-400/70",
};

function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="absolute top-16 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useGame((s) => s.dismissToast);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(toast.id), 3200);
    return () => clearTimeout(timer);
  }, [toast.id, dismiss]);
  return (
    <div
      className={`animate-[fadeIn_0.2s_ease-out] rounded-full border bg-black/65 px-4 py-1.5 text-sm font-semibold backdrop-blur ${TONE[toast.tone]}`}
    >
      {toast.text}
    </div>
  );
}

function BannerView() {
  const banner = useGame((s) => s.banners[0]);
  const next = useGame((s) => s.nextBanner);
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(next, 4200);
    return () => clearTimeout(timer);
  }, [banner, next]);
  if (!banner) return null;
  return (
    <div
      key={banner.title}
      className="absolute top-[22%] left-1/2 w-max max-w-[90vw] -translate-x-1/2 animate-[pop_0.45s_cubic-bezier(.2,1.4,.4,1)] text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
    >
      <p className="text-sm font-bold tracking-[0.4em] text-amber-300 uppercase">
        {banner.kicker}
      </p>
      <p className="mt-1 text-5xl font-black tracking-tight">{banner.title}</p>
      {banner.detail && (
        <p className="mt-2 text-lg text-white/85">{banner.detail}</p>
      )}
    </div>
  );
}
