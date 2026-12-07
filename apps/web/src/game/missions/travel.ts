import { neighbourhoodById } from "@civic/shared";
import { runtime } from "../core/runtime";
import { useGame } from "../core/store";
import { dismount } from "./bikes";

/**
 * Buses between neighbourhoods: a stop in each, and a ride from one to the
 * other. The route registry is per city, so a new neighbourhood only needs a
 * stop here to join the network.
 */

export interface BusStop {
  id: string;
  neighbourhood: string;
  name: string;
  x: number;
  z: number;
  /** Rotation of the shelter; passengers step off facing along the footpath. */
  rot: number;
}

export const BUS_STOPS: readonly BusStop[] = [
  { id: "stop-thiru", neighbourhood: "thiru-nagar", name: "Thiru Nagar Park stop", x: 18.6, z: -5, rot: Math.PI / 2 },
  { id: "stop-eri", neighbourhood: "eri-karai", name: "Eri Karai Bus Stand", x: 145.5, z: 68.6, rot: 0 },
];

/** Route number painted on the shelters. */
export const ROUTE = "21G";

export function otherStops(from: BusStop) {
  return BUS_STOPS.filter((s) => s.id !== from.id);
}

export function stopLabel(from: BusStop) {
  const to = otherStops(from)[0];
  return `Take the ${ROUTE} to ${neighbourhoodById(to.neighbourhood)?.name ?? to.name}`;
}

/** Ride to the next stop on the route; you step off just in front of its shelter. */
export function takeBus(from: BusStop) {
  const to = otherStops(from)[0];
  if (!to) return;
  dismount();
  const out = 1.3; // in front of the shelter, towards the road
  runtime.travel = {
    x: to.x + Math.sin(to.rot) * out,
    z: to.z + Math.cos(to.rot) * out,
    facing: to.rot + Math.PI / 2,
  };
  useGame.getState().notify(`You rode the ${ROUTE} to ${to.name}.`, "good");
}
