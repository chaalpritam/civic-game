import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_APPEARANCE, parseAppearance } from "./appearance";

test("accepts a valid appearance", () => {
  const a = { style: "saree", hairStyle: "braid", skin: 5, hair: 0, top: 11, bottom: 7, build: "slim", height: 0, facialHair: "none" };
  assert.deepEqual(parseAppearance(a), a);
  assert.deepEqual(parseAppearance(DEFAULT_APPEARANCE), DEFAULT_APPEARANCE);
});

test("older appearances get the default body", () => {
  const old = { style: "veshti", hairStyle: "short", skin: 1, hair: 2, top: 3, bottom: 0 };
  assert.deepEqual(parseAppearance(old), { ...old, build: "average", height: 1, facialHair: "none" });
});

test("rejects out-of-range or unknown values", () => {
  const base = { ...DEFAULT_APPEARANCE };
  for (const bad of [
    null,
    "shirt",
    { ...base, style: "cape" },
    { ...base, hairStyle: "mohawk" },
    { ...base, skin: 6 },
    { ...base, top: -1 },
    { ...base, bottom: 1.5 },
    { ...base, hair: "#fff" },
    { ...base, build: "giant" },
    { ...base, height: 3 },
    { ...base, facialHair: "sideburns" },
  ]) {
    assert.equal(parseAppearance(bad), null, JSON.stringify(bad));
  }
});
