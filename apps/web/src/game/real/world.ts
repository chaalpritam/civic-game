import { nearestRoad, pointInRing, projection, tileCorner, type MapAreaData } from "@civic/shared";
import type { ActiveWorld } from "../world/active";
import type { RealPlace } from "./place";
import { neighbourAt } from "./neighbours";

/** Feet sit this far above the ground, as in the story city. */
const SPAWN_LIFT = 1.2;
/** A road name is used when the player is within this many metres of it. */
const NAME_RANGE = 22;

/** Where a place's lat/lon falls in its area, in metres from the area's corner. */
export function placeInArea(place: RealPlace): [number, number] {
  return projection(tileCorner(place.tile)).toLocal(place);
}

/** Names within one area (its local metres): the park or square you are in, else the nearest named road, else null. */
function areaLocator(area: MapAreaData) {
  const named = area.roads.filter((r) => r.name);
  const namedAreas = area.areas.filter((a) => a.name && a.rings[0]);
  return (x: number, z: number): string | null => {
    const inside = namedAreas.find((a) => pointInRing(x, z, a.rings[0]));
    if (inside?.name) return inside.name;
    const road = nearestRoad(named, x, z);
    return road && road.d < NAME_RANGE && road.road.name ? road.road.name : null;
  };
}

const locators = new WeakMap<MapAreaData, ReturnType<typeof areaLocator>>();
function locatorFor(area: MapAreaData) {
  let l = locators.get(area);
  if (!l) locators.set(area, (l = areaLocator(area)));
  return l;
}

/**
 * The ActiveWorld for a real place: spawn on the street nearest the chosen
 * point (so nobody starts inside a building), flat ground, and place names
 * from the nearest named road or the park or square the player is in, in
 * the home area or whichever neighbouring area has loaded around them.
 */
export function realWorld(place: RealPlace, area: MapAreaData): ActiveWorld {
  const [w, h] = area.size;
  const [px, pz] = placeInArea(place);
  const walkable = area.roads.filter((r) => r.kind !== "steps");
  const start = nearestRoad(walkable, px, pz);
  const spawn = start ? { x: start.x, y: SPAWN_LIFT, z: start.z } : { x: w / 2, y: SPAWN_LIFT, z: h / 2 };
  const district = { name: place.name, tagline: place.city };

  return {
    spawn,
    groundY: () => 0,
    locate(x, z) {
      if (x >= 0 && z >= 0 && x <= w && z <= h) return locatorFor(area)(x, z) ?? place.name;
      const n = neighbourAt(x, z);
      return (n && locatorFor(n.data)(x - n.offset[0], z - n.offset[1])) ?? place.name;
    },
    district: () => district,
    bounds: { minX: 0, maxX: w, minZ: 0, maxZ: h },
  };
}
