import assert from "node:assert/strict";
import { test } from "node:test";
import { pendingAchievements } from "./achievements";
import { emptyProgress } from "./progress";

test("a new player has no pending achievements", () => {
  assert.deepEqual(pendingAchievements(emptyProgress()), []);
});

test("awards each achievement once", () => {
  const p = emptyProgress();
  p.stats.litterCollected = 1;
  assert.deepEqual(pendingAchievements(p).map((a) => a.id), ["first-pickup"]);
  p.achievements.push("first-pickup");
  assert.deepEqual(pendingAchievements(p), []);
});

test("explorer needs ten streets and places", () => {
  const p = emptyProgress();
  const places = Array.from({ length: 10 }, (_, i) => `Street ${i + 1}`);
  p.stats.placesVisited = places.slice(1);
  assert.equal(pendingAchievements(p).some((a) => a.id === "explorer"), false);
  p.stats.placesVisited = places;
  assert.equal(pendingAchievements(p).some((a) => a.id === "explorer"), true);
});
