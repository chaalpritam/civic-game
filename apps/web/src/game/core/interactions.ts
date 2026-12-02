import { useEffect } from "react";

/**
 * Registry of things the player can interact with (press E). World objects
 * register themselves; the player picks the nearest one in range each frame.
 */

export interface Interactable {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Prompt text. A function lets the prompt reflect current state (e.g. what you are carrying). */
  label: string | (() => string);
  onInteract: () => void;
}

export function labelOf(item: Interactable): string {
  return typeof item.label === "function" ? item.label() : item.label;
}

export const interactables = new Map<string, Interactable>();

/** Register an interactable while mounted. Pass enabled = false to hide it (e.g. before a mission starts). */
export function useInteractable(item: Interactable, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    interactables.set(item.id, item);
    return () => {
      interactables.delete(item.id);
    };
  }, [item, enabled]);
}

export function nearestInteractable(x: number, z: number): Interactable | null {
  let best: Interactable | null = null;
  let bestDist = Infinity;
  for (const item of interactables.values()) {
    const d = Math.hypot(item.x - x, item.z - z);
    if (d <= item.radius && d < bestDist) {
      best = item;
      bestDist = d;
    }
  }
  return best;
}
