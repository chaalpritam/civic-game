import { create } from "zustand";
import { areaRoomId, type MapAreaData, type TileId } from "@civic/shared";
import { api } from "../core/api";
import { areaOffset, homeTile, tileAt } from "./areas";

/**
 * Neighbouring map areas, loaded as the player walks toward them so the
 * streets carry on past the home area's edge. Areas within LOOK_AHEAD metres
 * of the player load one at a time; areas more than one area away are dropped,
 * so no more than the eight around the player are ever kept.
 */

export interface LoadedArea {
  /** Room id, "<tile x>-<tile y>". */
  id: string;
  tile: TileId;
  /** The area's north-west corner, in game metres. */
  offset: [number, number];
  data: MapAreaData;
}

export const useNeighbours = create<{ loaded: Record<string, LoadedArea> }>()(() => ({ loaded: {} }));

/** Start loading an area when the player is this close to it. */
const LOOK_AHEAD = 140;
/** Wait this long before asking again for an area that failed to load. */
const RETRY_MS = 20_000;

const failedAt = new Map<string, number>();
let loading: string | null = null;
/** Bumped on reset, so answers for a place the player has left are ignored. */
let generation = 0;

export function resetNeighbours() {
  generation++;
  loading = null;
  failedAt.clear();
  useNeighbours.setState({ loaded: {} });
}

/** The loaded neighbour containing a game-world point, if any. */
export function neighbourAt(x: number, z: number): LoadedArea | undefined {
  const t = tileAt(x, z);
  return useNeighbours.getState().loaded[areaRoomId(t)];
}

/** Load areas the player is nearing and drop those far behind. Call a couple of times a second. */
export function streamNeighbours(x: number, z: number) {
  const home = homeTile();
  const here = tileAt(x, z);
  const wanted = new Map<string, TileId>();
  for (const dx of [-LOOK_AHEAD, 0, LOOK_AHEAD]) {
    for (const dz of [-LOOK_AHEAD, 0, LOOK_AHEAD]) {
      const t = tileAt(x + dx, z + dz);
      if (t.x !== home.x || t.y !== home.y) wanted.set(areaRoomId(t), t);
    }
  }

  const { loaded } = useNeighbours.getState();
  const near = (t: TileId) => Math.abs(t.x - here.x) <= 1 && Math.abs(t.y - here.y) <= 1;
  const kept = Object.values(loaded).filter((a) => wanted.has(a.id) || near(a.tile));
  if (kept.length !== Object.keys(loaded).length) useNeighbours.setState({ loaded: Object.fromEntries(kept.map((a) => [a.id, a])) });

  if (loading) return;
  for (const [id, tile] of wanted) {
    if (useNeighbours.getState().loaded[id] || Date.now() - (failedAt.get(id) ?? 0) < RETRY_MS) continue;
    loading = id;
    const gen = generation;
    api
      .mapArea(tile)
      .then((data) => {
        if (gen !== generation) return;
        useNeighbours.setState((s) => ({ loaded: { ...s.loaded, [id]: { id, tile, offset: areaOffset(tile), data } } }));
      })
      .catch(() => failedAt.set(id, Date.now()))
      .finally(() => {
        if (gen === generation) loading = null;
      });
    return;
  }
}
