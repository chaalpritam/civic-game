import assert from "node:assert/strict";
import { test } from "node:test";
import { pointInRing } from "./areaquery";
import { fillStreets } from "./fill";
import type { MapAreaData, MapBuilding } from "./mapdata";

const area = (over: Partial<MapAreaData> = {}): MapAreaData => ({
  version: 1,
  tile: { z: 16, x: 47374, y: 30373 },
  size: [200, 200],
  roads: [{ id: 1, highway: "residential", kind: "street", width: 6, points: [[0, 100], [200, 100]] }],
  buildings: [],
  areas: [],
  waterways: [],
  pois: [],
  attribution: "© OpenStreetMap contributors",
  fetchedAt: "2026-12-14T00:00:00.000Z",
  ...over,
});

const centre = (b: MapBuilding) => b.footprint.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);

test("lines both sides of an empty street, clear of the road and footpath", () => {
  const fill = fillStreets(area());
  const north = fill.filter((b) => centre(b)[1] < 100);
  const south = fill.filter((b) => centre(b)[1] > 100);
  assert.ok(north.length >= 8 && south.length >= 8, `${north.length} north, ${south.length} south`);
  for (const b of fill) for (const [, z] of b.footprint) assert.ok(Math.abs(z - 100) >= 3 + 2.4, `lot at z=${z} is on the footpath`);
  assert.deepEqual(fillStreets(area()), fill, "deterministic");
});

test("leaves mapped buildings and parks alone", () => {
  const mapped: MapBuilding = { id: 9, footprint: [[0, 60], [200, 60], [200, 94], [0, 94]], height: 10, minHeight: 0, kind: "yes" };
  const fill = fillStreets(area({ buildings: [mapped], areas: [{ id: 2, kind: "park", rings: [[[0, 106], [200, 106], [200, 200], [0, 200]]] }] }));
  assert.equal(fill.length, 0);
});

test("pointInRing", () => {
  assert.ok(pointInRing(5, 5, [[0, 0], [10, 0], [10, 10], [0, 10]]));
  assert.ok(!pointInRing(15, 5, [[0, 0], [10, 0], [10, 10], [0, 10]]));
});
