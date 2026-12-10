import { create } from "zustand";
import { runtime } from "../core/runtime";

/**
 * The player's own bicycle: get on, ride, and get off anywhere; it stays
 * parked there until you ride it again. (The story city's public cycle
 * stands are gone with it; real places don't have any yet.)
 */

interface RideStore {
  riding: boolean;
  /** Where the player left their bicycle, if anywhere. */
  parked: { x: number; z: number; facing: number } | null;
}

export const useRide = create<RideStore>()(() => ({ riding: false, parked: null }));

/** Get on a bicycle facing `facing`. */
export function mount(facing: number) {
  const p = runtime.player;
  p.riding = true;
  p.rideSpeed = 0;
  p.facing = facing;
  p.channel = null;
  useRide.setState({ riding: true, parked: null });
}

export function rideParked() {
  const { parked } = useRide.getState();
  if (!parked) return;
  mount(parked.facing);
}

/** Get off and park the bicycle where you stand. */
export function dismount() {
  const p = runtime.player;
  if (!p.riding) return;
  p.riding = false;
  p.rideSpeed = 0;
  useRide.setState({ riding: false, parked: { x: p.position.x, z: p.position.z, facing: p.facing } });
}
