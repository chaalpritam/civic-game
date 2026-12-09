import assert from "node:assert/strict";
import { test } from "node:test";
import { AREA_MISSION_ID, generateAreaMissions } from "./areamissions";
import { FOOTPATH_WIDTH } from "./areaquery";
import type { MapAreaData } from "./mapdata";

// A 300 m area with two long named streets crossing, and a mapped zebra crossing.
const area: MapAreaData = {
  version: 1,
  tile: { z: 16, x: 47374, y: 30373 },
  size: [300, 300],
  roads: [
    { id: 1, highway: "residential", kind: "street", name: "Bharathi Street", width: 6, points: [[20, 100], [280, 100]] },
    { id: 2, highway: "primary", kind: "major", name: "Usman Road", width: 10, points: [[150, 20], [150, 280]] },
  ],
  buildings: [],
  areas: [],
  waterways: [],
  pois: [{ id: 9, kind: "crossing", at: [150, 200] }, { id: 10, kind: "shop", name: "Saravana Stores", at: [158, 205] }],
  attribution: "© OpenStreetMap contributors",
  fetchedAt: "2026-12-14T00:00:00.000Z",
};

test("generates all three missions from real streets near the start", () => {
  const m = generateAreaMissions(area, [], [60, 104]);
  assert.equal(m.cleanup?.def.title, "Clean up Bharathi Street", "the nearest named street");
  assert.equal(m.cleanup?.litter.length, 12);
  assert.equal(m.cleanup?.stations.length, 2);
  assert.equal(m.footpaths?.def.title, "Clear the footpaths on Usman Road", "a different street");
  assert.ok((m.crossings?.elders.length ?? 0) >= 1);
  for (const def of [m.cleanup!.def, m.footpaths!.def, m.crossings!.def]) assert.match(def.id, AREA_MISSION_ID);
  assert.deepEqual(generateAreaMissions(area, [], [60, 104]), m, "the same on every visit");
});

test("keeps litter on the street and obstructions on its footpaths", () => {
  const m = generateAreaMissions(area, [], [60, 104]);
  for (const l of m.cleanup!.litter) {
    const off = Math.abs(l.z - 100);
    assert.ok(off >= 2.5 && off <= 3 + FOOTPATH_WIDTH, `litter ${off} m from the centre line`);
  }
  const fixtures = [m.cleanup!.host, ...m.cleanup!.stations.flatMap((s) => [s.wet, s.dry, s.sign])];
  for (const l of m.cleanup!.litter) for (const f of fixtures) assert.ok(Math.hypot(l.x - f.x, l.z - f.z) >= 3.5, "litter clear of bins and Meena");
  for (const o of m.footpaths!.obstructions) {
    const h = m.footpaths!.host;
    assert.ok(Math.hypot(o.x - h.x, o.z - h.z) <= 160, "obstructions within sight of Selvi");
  }
  for (const o of m.footpaths!.obstructions) assert.ok(Math.abs(Math.abs(o.x - 150) - (5 + FOOTPATH_WIDTH / 2)) < 0.01);
});

test("the mapped crossing comes first, heading somewhere real", () => {
  const m = generateAreaMissions(area, [], [150, 190]);
  const first = m.crossings!.elders[0];
  assert.equal(Math.round((first.start.z + first.dest.z) / 2), 200, "at the mapped zebra crossing");
  assert.equal(first.where, "Saravana Stores");
});

test("an area without streets has no missions", () => {
  const m = generateAreaMissions({ ...area, roads: [], pois: [] }, [], [10, 10]);
  assert.deepEqual(m, { cleanup: null, footpaths: null, crossings: null });
});
