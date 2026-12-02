"use client";

import { useEffect, useRef, useState } from "react";
import { useGame } from "../core/store";
import { NEIGHBOURHOOD } from "../world/layout";
import { Key } from "./Key";

export function HUD() {
  return (
    <div className="pointer-events-none absolute inset-0 text-white">
      <Location />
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
  return (
    <div className="absolute top-5 left-6 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
      <p className="text-[11px] font-semibold tracking-[0.3em] text-amber-300 uppercase">{NEIGHBOURHOOD}</p>
      <p key={location} className="animate-[fadeIn_0.4s_ease-out] text-lg font-bold">
        {location}
      </p>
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
      <h3 className="text-xs font-semibold tracking-[0.3em] text-amber-300 uppercase">{dialog.title}</h3>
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
        if (el.current) el.current.textContent = `${Math.round((frames * 1000) / (now - last))} FPS`;
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [show]);
  if (!show) return null;
  return <span ref={el} className="absolute top-5 right-6 font-mono text-xs text-white/80" />;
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
