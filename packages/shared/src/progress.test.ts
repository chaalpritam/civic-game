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
    stats: { litterSorted: 3.7, distanceWalked: Infinity, placesVisited: ["Bharathi Street", "  Hensman Road ", 7, "", "x".repeat(200)] },
    achievements: ["first-pickup", "hacked"],
    extra: "ignored",
  }, ["first-pickup"])!;
  assert.equal(p.xp, 0);
  assert.deepEqual(p.missions, { "clean-bharathi": "complete" });
  assert.equal(p.world.bharathiClean, false);
  assert.equal(p.stats.litterSorted, 3);
  assert.equal(p.stats.distanceWalked, 0);
  assert.deepEqual(p.stats.placesVisited, ["Bharathi Street", "Hensman Road"]);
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

test("multiplayer stats default to zero for older saves and are clamped", () => {
  const old = { schema: 1, xp: 10, stats: { litterSorted: 3 } };
  const parsed = parseProgress(old)!;
  assert.equal(parsed.stats.saplingsPlanted, 0);
  assert.equal(parsed.stats.coopPlantings, 0);
  const bad = parseProgress({ schema: 1, stats: { saplingsPlanted: -4, challengeContributions: 2.9 } })!;
  assert.equal(bad.stats.saplingsPlanted, 0);
  assert.equal(bad.stats.challengeContributions, 2);
});

test("keeps generated missions for real places and drops unknown ones", () => {
  const p = parseProgress({
    schema: 1,
    missions: { "47374-30373-clean": "complete", "47374-30373-cross": "active", "clean-bharathi": "complete", "made-up": "complete", "1-2-hack": "complete" },
    stats: { areasVisited: ["47374-30373", "32745-21791", "../etc"] },
    cleanup: { mission: "47374-30373-clean", collected: ["l1"] },
  })!;
  assert.deepEqual(Object.keys(p.missions).sort(), ["47374-30373-clean", "47374-30373-cross", "clean-bharathi"]);
  assert.deepEqual(p.stats.areasVisited, ["47374-30373", "32745-21791"]);
  assert.equal(p.cleanup.mission, "47374-30373-clean");
});
