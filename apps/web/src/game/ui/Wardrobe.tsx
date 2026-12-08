"use client";

import { useEffect } from "react";
import {
  BUILDS,
  FACIAL_HAIR,
  BOTTOM_COLOURS,
  HAIR_COLOURS,
  HAIR_STYLES,
  SKIN_TONES,
  STYLES,
  TOP_COLOURS,
  DEFAULT_APPEARANCE,
  type Appearance,
} from "@civic/shared";
import { useProgress } from "../core/progress";
import { runtime } from "../core/runtime";

const STYLE_LABEL = { shirt: "Shirt & trousers", veshti: "Veshti", saree: "Saree" } as const;
const HAIR_LABEL = { short: "Short", bun: "Bun", braid: "Braid", wavy: "Wavy", bald: "Bald" } as const;
const BUILD_LABEL = { slim: "Slim", average: "Average", broad: "Broad" } as const;
const FACIAL_LABEL = { none: "None", moustache: "Moustache", beard: "Beard" } as const;
const HEIGHT_OPTIONS = ["0", "1", "2"] as const;
const HEIGHT_LABEL = { "0": "Short", "1": "Average", "2": "Tall" } as const;

function Swatches({
  label,
  colours,
  value,
  onPick,
}: {
  label: string;
  colours: readonly string[];
  value: number;
  onPick: (i: number) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-[0.25em] text-white/60 uppercase">{label}</p>
      <div className="flex flex-wrap gap-2">
        {colours.map((c, i) => (
          <button
            key={c}
            aria-label={`${label} ${i + 1}`}
            aria-pressed={value === i}
            onClick={() => onPick(i)}
            className={`h-8 w-8 rounded-full border-2 transition ${value === i ? "scale-110 border-amber-300" : "border-white/20 hover:border-white/60"}`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  names,
  value,
  onPick,
}: {
  label: string;
  options: readonly T[];
  names: Record<T, string>;
  value: T;
  onPick: (v: T) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold tracking-[0.25em] text-white/60 uppercase">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            aria-pressed={value === o}
            onClick={() => onPick(o)}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${value === o ? "bg-amber-400 text-black" : "bg-white/10 hover:bg-white/20"}`}
          >
            {names[o]}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Character customisation. The camera swings round to face the player while
 * this is open, so changes show on the character itself; they save with
 * progress and other players see them.
 */
export function Wardrobe() {
  const a = useProgress((s) => s.appearance);
  const set = (patch: Partial<Appearance>) => useProgress.getState().setAppearance({ ...a, ...patch });

  useEffect(() => {
    const cam = runtime.camera;
    const saved = { yaw: cam.yaw, pitch: cam.pitch };
    cam.yaw = runtime.player.facing;
    cam.pitch = 0.05;
    cam.closeUp = true;
    return () => {
      cam.yaw = saved.yaw;
      cam.pitch = saved.pitch;
      cam.closeUp = false;
    };
  }, []);

  const accentLabel = a.style === "saree" ? "Pallu" : a.style === "veshti" ? "(not used with a veshti)" : "Trousers";

  return (
    <div className="space-y-5">
      <Choice label="Build" options={BUILDS} names={BUILD_LABEL} value={a.build} onPick={(build) => set({ build })} />
      <Choice
        label="Height"
        options={HEIGHT_OPTIONS}
        names={HEIGHT_LABEL}
        value={String(a.height) as (typeof HEIGHT_OPTIONS)[number]}
        onPick={(h) => set({ height: Number(h) })}
      />
      <Choice label="Clothes" options={STYLES} names={STYLE_LABEL} value={a.style} onPick={(style) => set({ style })} />
      <Swatches label={a.style === "saree" ? "Saree" : "Shirt"} colours={TOP_COLOURS} value={a.top} onPick={(top) => set({ top })} />
      {a.style !== "veshti" && <Swatches label={accentLabel} colours={BOTTOM_COLOURS} value={a.bottom} onPick={(bottom) => set({ bottom })} />}
      <Swatches label="Skin" colours={SKIN_TONES} value={a.skin} onPick={(skin) => set({ skin })} />
      <Choice label="Hair" options={HAIR_STYLES} names={HAIR_LABEL} value={a.hairStyle} onPick={(hairStyle) => set({ hairStyle })} />
      <Swatches label="Hair colour" colours={HAIR_COLOURS} value={a.hair} onPick={(hair) => set({ hair })} />
      <Choice label="Facial hair" options={FACIAL_HAIR} names={FACIAL_LABEL} value={a.facialHair} onPick={(facialHair) => set({ facialHair })} />
      <button
        onClick={() => useProgress.getState().setAppearance({ ...DEFAULT_APPEARANCE })}
        className="text-sm text-white/60 underline-offset-4 hover:text-white hover:underline"
      >
        Reset to default
      </button>
    </div>
  );
}
