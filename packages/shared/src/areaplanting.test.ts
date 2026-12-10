import assert from "node:assert/strict";
import { test } from "node:test";
import { AREA_MISSION_ID } from "./areamissions";
import { TREE_SPOT_ID, generateAreaPlanting } from "./areaplanting";
import type { MapAreaData } from "./mapdata";

// A 300 m area: a 60 m square park crossed by a footpath, a street to its south, and a café in one corner.
const area: MapAreaData = {
  version: 1,
  tile: { z: 16, x: 47374, y: 30373 },
  size: [300, 300],
  roads: [
    { id: 1, highway: "residential", kind: "street", name: "Bharathi Street", width: 6, points: [[20, 200], [280, 200]] },
    { id: 2, highway: "footway", kind: "path", width: 2, points: [[150, 100], [150, 160]] },
  ],
  buildings: [{ id: 3, footprint: [[170, 145], [180, 145], [180, 155], [170, 155]], height: 4, minHeight: 0, kind: "cafe" }],
  areas: [
    { id: 4, kind: "park", name: "Natesan Park", rings: [[[120, 100], [180, 100], [180, 160], [120, 160]]] },
    { id: 5, kind: "grass", rings: [[[20, 20], [100, 20], [100, 90], [20, 90]]] },
  ],
  waterways: [],
  pois: [],
  attribution: "© OpenStreetMap contributors",
  fetchedAt: "2026-12-14T00:00:00.000Z",
};

test("plants beds in the named park, not the bigger patch of grass", () => {
  const p = generateAreaPlanting(area, area.buildings)!;
  assert.equal(p.def.title, "Green Natesan Park");
  assert.match(p.def.id, AREA_MISSION_ID);
  assert.equal(p.def.id, "47374-30373-plant");
  assert.ok(p.spots.length >= 3 && p.spots.length <= 8, `${p.spots.length} beds`);
  for (const s of p.spots) {
    assert.match(s.id, TREE_SPOT_ID);
    assert.ok(s.x > 120 && s.x < 180 && s.z > 100 && s.z < 160, "inside the park");
    assert.ok(Math.abs(s.x - 150) > 2.5, "off the footpath");
    assert.ok(!(s.x > 169 && s.x < 181 && s.z > 144 && s.z < 156), "not in the café");
  }
  for (const a of p.spots) for (const b of p.spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 6, "room to grow");
  for (const s of p.spots) assert.ok(Math.hypot(s.x - p.host.x, s.z - p.host.z) > 2.6, "Kavya clear of the beds");
});

test("the same beds for every player, wherever they start", () => {
  assert.deepEqual(generateAreaPlanting(area, area.buildings), generateAreaPlanting(area, area.buildings));
});

test("falls back to grass, and to nothing without green space", () => {
  const grass = generateAreaPlanting({ ...area, areas: [area.areas[1]] }, [])!;
  assert.equal(grass.park, "the park");
  assert.equal(generateAreaPlanting({ ...area, areas: [] }, []), null);
});
