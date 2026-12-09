"use client";

import { useState } from "react";
import { useGame } from "../core/store";
import { ControlsList } from "./Key";
import { ProfilePanel } from "./ProfilePanel";
import { Wardrobe } from "./Wardrobe";
import { PlacePicker } from "./PlacePicker";
import { resumeGame } from "./useInput";

type Tab = "profile" | "character" | "settings" | "controls";

export function PauseMenu() {
  const [tab, setTab] = useState<Tab>("profile");
  const settings = useGame((s) => s.settings);
  const update = useGame((s) => s.updateSettings);
  const [picking, setPicking] = useState(false);

  return (
    // The character tab keeps the world clear so you can see your character change.
    <div className={`absolute inset-0 flex ${tab === "character" ? "" : "bg-black/55 backdrop-blur-sm"}`}>
      <div className="flex w-full max-w-lg flex-col gap-10 overflow-y-auto [&>*]:shrink-0 bg-gradient-to-r from-black/70 to-transparent px-10 py-14 sm:px-16">
        <div>
          <p className="text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">Paused</p>
          <h2 className="mt-2 text-5xl font-black text-white">CIVIC</h2>
        </div>

        <nav className="flex flex-col items-start gap-1">
          <MenuButton primary onClick={() => void resumeGame()}>
            Resume
          </MenuButton>
          <MenuButton active={tab === "profile"} onClick={() => setTab("profile")}>
            Profile
          </MenuButton>
          <MenuButton active={tab === "character"} onClick={() => setTab("character")}>
            Character
          </MenuButton>
          <MenuButton active={tab === "settings"} onClick={() => setTab("settings")}>
            Settings
          </MenuButton>
          <MenuButton active={tab === "controls"} onClick={() => setTab("controls")}>
            Controls
          </MenuButton>
          <MenuButton onClick={() => setPicking(true)}>Change place</MenuButton>
        </nav>

        <section className="min-h-64 text-white">
          {tab === "profile" ? (
            <ProfilePanel />
          ) : tab === "character" ? (
            <Wardrobe />
          ) : tab === "settings" ? (
            <div className="space-y-6">
              <label className="block">
                <span className="flex justify-between text-sm text-white/80">
                  Mouse sensitivity <span className="font-mono text-white">{settings.sensitivity.toFixed(1)}</span>
                </span>
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.1}
                  value={settings.sensitivity}
                  onChange={(e) => update({ sensitivity: Number(e.target.value) })}
                  className="mt-2 w-full accent-amber-400"
                />
              </label>
              <Toggle label="Invert vertical look" checked={settings.invertY} onChange={(v) => update({ invertY: v })} />
              <Toggle label="Show mini-map" checked={!settings.hideMinimap} onChange={(v) => update({ hideMinimap: !v })} />
              <Toggle label="Show FPS" checked={settings.showFps} onChange={(v) => update({ showFps: v })} />
            </div>
          ) : (
            <ControlsList />
          )}
        </section>
        <p className="text-xs text-white/40">If Resume does nothing, wait a second and try again: the browser briefly blocks re-locking the mouse after Esc.</p>
      </div>
      {/* After choosing, the title screen shows the new place loading and Play starts there. */}
      {picking && <PlacePicker onClose={() => setPicking(false)} onChosen={() => useGame.getState().setMode("title")} />}
    </div>
  );
}

function MenuButton({
  children,
  onClick,
  primary = false,
  active = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex items-center gap-3 py-1.5 text-2xl font-bold transition focus:outline-none focus-visible:text-amber-300 ${
        primary ? "text-amber-400 hover:text-amber-300" : active ? "text-white" : "text-white/50 hover:text-white"
      }`}
    >
      <span className={`h-0.5 bg-amber-400 transition-all ${active || primary ? "w-6" : "w-0 group-hover:w-6"}`} />
      {children}
    </button>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-sm text-white/80">
      {label}
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-11 rounded-full bg-white/20 transition peer-checked:bg-amber-400 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-200 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}
