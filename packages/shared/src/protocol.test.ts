import { test } from "node:test";
import assert from "node:assert/strict";
import { fromRow, parseAreaRoom, parseClientMessage, toRow } from "./protocol";

const move = (data: unknown) => JSON.stringify({ event: "move", data });

test("accepts a valid move and clamps it to the area", () => {
  const msg = parseClientMessage(move({ p: [500, 2, -300], f: 1, s: 30, a: "run" }));
  assert.deepEqual(msg, { event: "move", data: { p: [500, 2, -40], f: 1, s: 12, a: "run" } });
  const far = parseClientMessage(move({ p: [9000, 2, 9000], f: 1, s: 1, a: "walk" }));
  assert.deepEqual(far?.data, { p: [660, 2, 660], f: 1, s: 1, a: "walk" });
});

test("rooms are real zoom-16 areas", () => {
  assert.deepEqual(parseAreaRoom("47374-30373"), { z: 16, x: 47374, y: 30373 });
  for (const bad of ["47374", "47374-99999", "-1-2", "1-2-3", "a-b", "47374-30373 "]) assert.equal(parseAreaRoom(bad), null, bad);
  assert.deepEqual(parseClientMessage(JSON.stringify({ event: "enter", data: { area: "47374-30374" } })), {
    event: "enter",
    data: { area: "47374-30374" },
  });
  assert.equal(parseClientMessage(JSON.stringify({ event: "enter", data: { area: "../x" } })), null);
});

test("rejects malformed messages", () => {
  for (const raw of [
    "not json",
    JSON.stringify({ event: "move" }),
    move({ p: [1, 2], f: 0, s: 0, a: "idle" }),
    move({ p: [1, 2, Number.NaN], f: 0, s: 0, a: "idle" }),
    move({ p: [1, 2, 3], f: 0, s: 0, a: "fly" }),
    JSON.stringify({ event: "plant", data: { spot: "../x", active: true } }),
    JSON.stringify({ event: "teleport", data: {} }),
    "x".repeat(5000),
  ]) {
    assert.equal(parseClientMessage(raw), null, raw.slice(0, 60));
  }
});

test("accepts plant and contribute", () => {
  assert.deepEqual(parseClientMessage(JSON.stringify({ event: "plant", data: { spot: "t3", active: true } })), {
    event: "plant",
    data: { spot: "t3", active: true },
  });
  assert.ok(parseClientMessage(JSON.stringify({ event: "contribute", data: { challenge: "swachh-1" } })));
});

test("validates appearance messages", () => {
  const ok = { style: "veshti", hairStyle: "short", skin: 1, hair: 2, top: 3, bottom: 0, build: "broad", height: 2, facialHair: "moustache" };
  assert.deepEqual(parseClientMessage(JSON.stringify({ event: "appearance", data: ok })), { event: "appearance", data: ok });
  assert.equal(parseClientMessage(JSON.stringify({ event: "appearance", data: { ...ok, top: 99 } })), null);
});

test("snapshot rows round-trip", () => {
  const { id, state } = fromRow(toRow("7", { p: [1.234, 0.2, -5], f: 3.14159, s: 4.5, a: "walk" }));
  assert.equal(id, "7");
  assert.deepEqual(state, { p: [1.23, 0.2, -5], f: 3.14, s: 4.5, a: "walk" });
});
