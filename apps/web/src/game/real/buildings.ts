import { fillStreets, type MapAreaData, type MapBuilding } from "@civic/shared";

const cache = new WeakMap<MapAreaData, MapBuilding[]>();

/** An area's mapped buildings plus generated filler, worked out once and shared by the scene and the maps. */
export function areaBuildings(area: MapAreaData): MapBuilding[] {
  let all = cache.get(area);
  if (!all) {
    all = [...area.buildings, ...fillStreets(area)];
    cache.set(area, all);
  }
  return all;
}
