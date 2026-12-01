export function Key({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <kbd
      className={`inline-flex h-7 items-center justify-center rounded-md border border-white/25 bg-white/10 px-2 font-mono text-[12px] font-semibold text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.35)] ${wide ? "min-w-14" : "min-w-7"}`}
    >
      {children}
    </kbd>
  );
}

export const CONTROLS: { keys: string[]; action: string; wide?: boolean }[] = [
  { keys: ["W", "A", "S", "D"], action: "Move" },
  { keys: ["Mouse"], action: "Look around", wide: true },
  { keys: ["Shift"], action: "Sprint", wide: true },
  { keys: ["Space"], action: "Jump", wide: true },
  { keys: ["E"], action: "Interact" },
  { keys: ["Tab"], action: "Map", wide: true },
  { keys: ["Esc"], action: "Pause and settings", wide: true },
];

export function ControlsList({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={compact ? "space-y-1.5" : "space-y-2.5"}>
      {CONTROLS.map((c) => (
        <li key={c.action} className="flex items-center gap-3">
          <span className="flex gap-1">
            {c.keys.map((k) => (
              <Key key={k} wide={c.wide}>
                {k}
              </Key>
            ))}
          </span>
          <span className="text-sm text-white/80">{c.action}</span>
        </li>
      ))}
    </ul>
  );
}
