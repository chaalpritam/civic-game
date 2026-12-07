import { create } from "zustand";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";

/**
 * Public cycle stands and the player's own bicycle. Take a bicycle from any
 * stand; get off anywhere and it stays parked there until you ride it again
 * or take another from a stand.
 */

export interface BikeStand {
  id: string;
  x: number;
  z: number;
}

/** On footpaths, clear of lamps, trees and litter. Bicycles face the road (+z). */
export const BIKE_STANDS: readonly BikeStand[] = [
  { id: "stand-park", x: -16.8, z: 18.4 },
  { id: "stand-market", x: 110.5, z: 18.4 },
  { id: "stand-lake", x: 160.5, z: 18.4 },
];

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

/** Stand bicycles point at the road (+z), so you ride straight off the footpath. */
export function takeFromStand() {
  mount(0);
  useGame.getState().notify("You took a bicycle. W/S pedal and brake, A/D steer, E to get off.");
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
