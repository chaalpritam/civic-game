import type { TileId } from "./geo";

/**
 * One playable area of the real world, converted from OpenStreetMap into the
 * game's own terms. Coordinates are metres from the area's north-west corner
 * (x east, z south), rounded to 10 cm. Data © OpenStreetMap contributors,
 * available under the Open Database Licence: the game must show ATTRIBUTION.
 */

export const MAP_FORMAT_VERSION = 1;
export const ATTRIBUTION = "© OpenStreetMap contributors";

export type Point = [number, number];

/** How a road is drawn and used: driven on (major, street, service) or walked (path, steps, cycleway). */
export type RoadKind = "major" | "street" | "service" | "path" | "steps" | "cycleway";

export interface MapRoad {
  id: number;
  /** The OpenStreetMap highway value, e.g. "residential". */
  highway: string;
  kind: RoadKind;
  name?: string;
  /** Carriageway width in metres. */
  width: number;
  oneway?: boolean;
  bridge?: boolean;
  layer?: number;
  points: Point[];
}

export interface MapBuilding {
  id: number;
  /** Outer ring, not closed (the last point is not repeated). */
  footprint: Point[];
  holes?: Point[][];
  /** Roof height and the height its walls start at (raised for canopies and overhangs), in metres. */
  height: number;
  minHeight: number;
  levels?: number;
  /** The OpenStreetMap building value, e.g. "apartments". */
  kind: string;
  name?: string;
  colour?: string;
}

export type AreaKind = "park" | "grass" | "wood" | "water" | "pitch" | "playground" | "parking" | "cemetery" | "plaza";

export interface MapArea {
  id: number;
  kind: AreaKind;
  name?: string;
  /** The first ring is the outline; any others are holes. */
  rings: Point[][];
}

export interface MapWaterway {
  id: number;
  kind: string;
  name?: string;
  width: number;
  points: Point[];
}

export type PoiKind =
  | "bench"
  | "waste_basket"
  | "bicycle_parking"
  | "bus_stop"
  | "crossing"
  | "traffic_signals"
  | "place_of_worship"
  | "marketplace"
  | "school"
  | "hospital"
  | "shop"
  | "food"
  | "drinking_water"
  | "attraction";

export interface MapPoi {
  id: number;
  kind: PoiKind;
  name?: string;
  at: Point;
}

export interface MapAreaData {
  version: number;
  tile: TileId;
  /** Width (east) and height (south) of the area in metres. */
  size: [number, number];
  roads: MapRoad[];
  buildings: MapBuilding[];
  areas: MapArea[];
  waterways: MapWaterway[];
  pois: MapPoi[];
  attribution: string;
  /** When the data was fetched from OpenStreetMap (ISO time). */
  fetchedAt: string;
}
