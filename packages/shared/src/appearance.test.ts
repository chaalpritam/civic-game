import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_APPEARANCE, parseAppearance } from "./appearance";

test("accepts a valid appearance", () => {
  const a = { style: "saree", hairStyle: "bun", skin: 5, hair: 0, top: 11, bottom: 7 };
  assert.deepEqual(parseAppearance(a), a);
  assert.deepEqual(parseAppearance(DEFAULT_APPEARANCE), DEFAULT_APPEARANCE);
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
  ]) {
    assert.equal(parseAppearance(bad), null, JSON.stringify(bad));
  }
});
