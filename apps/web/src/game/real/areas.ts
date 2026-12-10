import { areaRoomId, parseAreaRoom, projection, tileCorner, tileFor, tileOffset, type TileId } from "@civic/shared";
import { useRealWorld } from "./store";

/**
 * The game's coordinates are metres from the north-west corner of the home
 * area (the map area the chosen place is in). Every other area has its own
 * local metres, from its own corner; these convert between the two, so
 * multiplayer rooms and neighbouring areas line up with the home area.
 */

export const homeTile = (): TileId => useRealWorld.getState().place.tile;

/** The area (zoom-16 tile) a point of the game world is in. */
export function tileAt(x: number, z: number): TileId {
  const home = homeTile();
  return tileFor(projection(tileCorner(home)).toLatLon(x, z), home.z);
}

/** The room id of the area a point is in. */
export const roomAt = (x: number, z: number) => areaRoomId(tileAt(x, z));

/** Where an area's north-west corner is, in game metres. */
export function areaOffset(tile: TileId): [number, number] {
  return tileOffset(homeTile(), tile);
}

/** A room's offset, in game metres; [0, 0] for anything unparseable. */
export function roomOffset(room: string): [number, number] {
  const tile = parseAreaRoom(room);
  return tile ? areaOffset(tile) : [0, 0];
}
