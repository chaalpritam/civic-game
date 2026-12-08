/**
 * Real-world geography. The world is cut into Web Mercator map tiles (the
 * same grid as OpenStreetMap's slippy maps); one zoom-16 tile, about 600 m
 * across, is one playable area. Inside an area, positions are metres from
 * the tile's north-west corner: x east, z south, matching the game, where
 * north is -z.
 */

export interface LatLon {
  lat: number;
  lon: number;
}

export interface TileId {
  z: number;
  x: number;
  y: number;
}

/** The zoom level of a playable area. */
export const AREA_ZOOM = 16;

const EARTH_METRES_PER_DEGREE = 111_320;
const MAX_LAT = 85.0511;

/** The tile containing a point. Sending this instead of exact coordinates rounds a location to ~600 m. */
export function tileFor({ lat, lon }: LatLon, z = AREA_ZOOM): TileId {
  const n = 2 ** z;
  const clampedLat = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat));
  const r = (clampedLat * Math.PI) / 180;
  const x = Math.floor(((lon + 180) / 360) * n);
  const y = Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n);
  return { z, x: Math.min(n - 1, Math.max(0, x)), y: Math.min(n - 1, Math.max(0, y)) };
}

/** The north-west corner of a tile. */
export function tileCorner({ z, x, y }: TileId): LatLon {
  const n = 2 ** z;
  const lon = (x / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  return { lat, lon };
}

export interface TileBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export function tileBounds(t: TileId): TileBounds {
  const nw = tileCorner(t);
  const se = tileCorner({ z: t.z, x: t.x + 1, y: t.y + 1 });
  return { south: se.lat, west: nw.lon, north: nw.lat, east: se.lon };
}

export const tileKey = (t: TileId) => `${t.z}/${t.x}/${t.y}`;

export function isValidTile(t: TileId) {
  const n = 2 ** t.z;
  return [t.z, t.x, t.y].every(Number.isInteger) && t.z >= 0 && t.z <= 20 && t.x >= 0 && t.x < n && t.y >= 0 && t.y < n;
}

/**
 * A local flat projection around an origin: accurate to well under a metre
 * across a few kilometres, which is all a play session covers.
 */
export function projection(origin: LatLon) {
  const kx = EARTH_METRES_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180);
  const kz = EARTH_METRES_PER_DEGREE;
  return {
    toLocal: (p: LatLon): [number, number] => [(p.lon - origin.lon) * kx, (origin.lat - p.lat) * kz],
    toLatLon: (x: number, z: number): LatLon => ({ lat: origin.lat - z / kz, lon: origin.lon + x / kx }),
  };
}

/** Where tile `t` sits, in metres, relative to the north-west corner of `origin`. */
export function tileOffset(origin: TileId, t: TileId): [number, number] {
  return projection(tileCorner(origin)).toLocal(tileCorner(t));
}
