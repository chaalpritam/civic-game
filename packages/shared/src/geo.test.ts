import assert from "node:assert/strict";
import { test } from "node:test";
import { projection, tileBounds, tileCorner, tileFor, tileOffset } from "./geo";

const CHENNAI = { lat: 13.0418, lon: 80.2341 };

test("a point lies inside its tile", () => {
  const t = tileFor(CHENNAI);
  const b = tileBounds(t);
  assert.ok(CHENNAI.lat <= b.north && CHENNAI.lat >= b.south);
  assert.ok(CHENNAI.lon >= b.west && CHENNAI.lon <= b.east);
  assert.equal(t.z, 16);
});

test("a zoom-16 tile is about 600 m across in Chennai", () => {
  const t = tileFor(CHENNAI);
  const [w, h] = tileOffset(t, { ...t, x: t.x + 1, y: t.y + 1 });
  assert.ok(w > 560 && w < 620, `width ${w}`);
  assert.ok(h > 560 && h < 620, `height ${h}`);
});

test("projection round-trips and points north to -z", () => {
  const p = projection(tileCorner(tileFor(CHENNAI)));
  const [x, z] = p.toLocal(CHENNAI);
  assert.ok(x > 0 && z > 0, "inside the tile is east and south of its corner");
  const back = p.toLatLon(x, z);
  assert.ok(Math.abs(back.lat - CHENNAI.lat) < 1e-9 && Math.abs(back.lon - CHENNAI.lon) < 1e-9);
  const [, zNorth] = p.toLocal({ lat: CHENNAI.lat + 0.001, lon: CHENNAI.lon });
  assert.ok(zNorth < z);
});
