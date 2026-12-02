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
  label: string;
  onInteract: () => void;
}

export const interactables = new Map<string, Interactable>();

export function useInteractable(item: Interactable) {
  useEffect(() => {
    interactables.set(item.id, item);
    return () => {
      interactables.delete(item.id);
    };
  }, [item]);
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
