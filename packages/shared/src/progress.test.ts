import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyProgress, parseProgress } from "./progress";

test("rejects non-progress input", () => {
  assert.equal(parseProgress(null), null);
  assert.equal(parseProgress("hi"), null);
  assert.equal(parseProgress({ xp: 10 }), null); // missing schema
});

test("round-trips an empty snapshot", () => {
  assert.deepEqual(parseProgress(emptyProgress()), emptyProgress());
});

test("clamps numbers and drops unknown values", () => {
  const p = parseProgress({
    schema: 1,
    xp: -50,
    missions: { "clean-bharathi": "complete", "made-up": "complete", other: 3 },
    world: { bharathiClean: "yes" },
    stats: { litterSorted: 3.7, distanceWalked: Infinity, placesVisited: ["Bharathi Street", "Mars"] },
    achievements: ["first-pickup", "hacked"],
    extra: "ignored",
  }, ["first-pickup"])!;
  assert.equal(p.xp, 0);
  assert.deepEqual(p.missions, { "clean-bharathi": "complete" });
  assert.equal(p.world.bharathiClean, false);
  assert.equal(p.stats.litterSorted, 3);
  assert.equal(p.stats.distanceWalked, 0);
  assert.deepEqual(p.stats.placesVisited, ["Bharathi Street"]);
  assert.deepEqual(p.achievements, ["first-pickup"]);
  assert.equal("extra" in p, false);
});

test("only carries collected items, at most four", () => {
  const p = parseProgress({
    schema: 1,
    cleanup: { collected: ["l1", "l2", "l3", "l4", "l5"], carried: ["l1", "l9", "l2", "l3", "l4", "l5"], sorted: 99 },
  })!;
  assert.deepEqual(p.cleanup.carried, ["l1", "l2", "l3", "l4"]);
  assert.equal(p.cleanup.sorted, 5);
});
