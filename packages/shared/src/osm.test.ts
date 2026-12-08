import assert from "node:assert/strict";
import { test } from "node:test";
import { projection, tileCorner, tileFor } from "./geo";
import { assembleRings, buildingHeight, clipLine, convertOverpass, overpassFailure, parseMetres, roadWidth } from "./osm";

const tile = tileFor({ lat: 13.0418, lon: 80.2341 });
const proj = projection(tileCorner(tile));
/** A lat/lon at (x, z) metres inside the test tile. */
const at = (x: number, z: number) => proj.toLatLon(x, z);
const square = (x: number, z: number, s: number) => [at(x, z), at(x + s, z), at(x + s, z + s), at(x, z + s), at(x, z)];

test("reads metres and road widths from tags", () => {
  assert.equal(parseMetres("12"), 12);
  assert.equal(parseMetres("12.5 m"), 12.5);
  assert.equal(parseMetres("40'"), undefined);
  assert.equal(roadWidth({ highway: "residential" }), 6.5);
  assert.equal(roadWidth({ highway: "primary", lanes: "4" }), 13.8);
  assert.equal(roadWidth({ highway: "footway", width: "3" }), 3);
});

test("building heights come from tags, then levels, then typical heights", () => {
  assert.equal(buildingHeight(1, { building: "yes", height: "20" }).height, 20);
  assert.equal(buildingHeight(1, { building: "yes", "building:levels": "4" }).height, 13.4);
  const guess = buildingHeight(7, { building: "apartments" }).height;
  assert.ok(guess >= 12 && guess <= 21);
  assert.equal(buildingHeight(7, { building: "apartments" }).height, guess, "deterministic");
  const canopy = buildingHeight(3, { building: "roof", height: "5" });
  assert.ok(canopy.minHeight > 4 && canopy.minHeight < 5);
});

test("lines are clipped to the area", () => {
  const pieces = clipLine([[-10, 5], [10, 5], [10, 30], [50, 30]], { minX: 0, minZ: 0, maxX: 20, maxZ: 20 });
  assert.deepEqual(pieces, [[[0, 5], [10, 5], [10, 20]]]);
});

test("relation members join into rings", () => {
  const rings = assembleRings([[[0, 0], [10, 0], [10, 10]], [[0, 0], [0, 10], [10, 10]]]);
  assert.equal(rings.length, 1);
  assert.equal(rings[0].length, 4);
});

test("converts an Overpass response", () => {
  const data = convertOverpass(
    {
      elements: [
        { type: "way", id: 1, tags: { highway: "residential", name: "Usman Road" }, geometry: [at(-50, 100), at(300, 100)] },
        { type: "way", id: 2, tags: { highway: "footway", tunnel: "yes" }, geometry: [at(10, 10), at(20, 20)] },
        { type: "way", id: 3, tags: { building: "apartments", "building:levels": "5", name: "Ganga Flats" }, geometry: square(100, 120, 20) },
        { type: "way", id: 4, tags: { building: "yes" }, geometry: square(-40, 50, 10) },
        { type: "way", id: 5, tags: { leisure: "park", name: "Natesan Park" }, geometry: square(200, 200, 80) },
        { type: "node", id: 6, tags: { amenity: "bench" }, ...at(210, 210) },
        { type: "node", id: 7, tags: { amenity: "bench" }, ...at(-5, 210) },
        {
          type: "relation", id: 8, tags: { type: "multipolygon", natural: "water", name: "Tank" },
          members: [
            { type: "way", role: "outer", geometry: [at(400, 400), at(450, 400), at(450, 450)] },
            { type: "way", role: "outer", geometry: [at(450, 450), at(400, 450), at(400, 400)] },
          ],
        },
        { type: "bogus", id: 9 },
      ],
    },
    tile,
    "2026-12-14T00:00:00.000Z",
  );

  assert.equal(data.roads.length, 1, "tunnels are dropped");
  assert.equal(data.roads[0].name, "Usman Road");
  assert.equal(data.roads[0].points[0][0], -2, "clipped to the area plus its margin");
  assert.equal(data.buildings.length, 1, "buildings belong to the area holding their centre");
  assert.equal(data.buildings[0].height, 16.6);
  assert.equal(data.buildings[0].footprint.length, 4, "rings are stored open");
  assert.deepEqual(data.areas.map((a) => [a.kind, a.name]), [["park", "Natesan Park"], ["water", "Tank"]]);
  assert.deepEqual(data.pois.map((p) => p.id), [6], "points outside the area are left to their own");
  assert.equal(data.attribution, "© OpenStreetMap contributors");
});

test("spots Overpass answers cut short by a timeout", () => {
  assert.match(overpassFailure({ remark: "runtime error: Query timed out in \"query\" at line 3 after 26 seconds." }) ?? "", /timed out/);
  assert.equal(overpassFailure({ elements: [] }), null);
});
