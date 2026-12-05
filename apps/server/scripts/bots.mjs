#!/usr/bin/env node
/**
 * Development helper: join the neighbourhood with simulated players so you
 * can test multiplayer alone.
 *
 *   pnpm --filter @civic/server bots              # 3 bots strolling around the park
 *   pnpm --filter @civic/server bots -- 5 --plant # 5 bots, who also help plant saplings
 *   pnpm --filter @civic/server bots -- 2 --sort  # 2 bots contributing to the community challenge
 *
 * WS_URL (default ws://localhost:4000/v1/ws) and ORIGIN (default
 * http://localhost:3000) can be overridden. Bots join as guests.
 */
import WebSocket from "ws";
import { PLANTING, TREE_SPOTS } from "@civic/shared";

const args = process.argv.slice(2).filter((a) => a !== "--");
const count = Number(args.find((a) => /^\d+$/.test(a)) ?? 3);
const plant = args.includes("--plant");
const sort = args.includes("--sort");
const URL = process.env.WS_URL ?? "ws://localhost:4000/v1/ws";
const ORIGIN = process.env.ORIGIN ?? "http://localhost:3000";
const HZ = 10;

// A loop around the park's inner paths.
const RING = [
  [0, 13], [12, 12], [13, 0], [12, -12], [0, -13], [-12, -12], [-13, 0], [-12, 12],
];

function bot(index) {
  const ws = new WebSocket(URL, { headers: { origin: ORIGIN } });
  let me = null;
  let world = null;
  let target = index % RING.length;
  let pos = [...RING[target], 0];
  let facing = 0;
  let plantingSpot = null;

  ws.on("message", (raw) => {
    const { event, data } = JSON.parse(raw.toString());
    if (event === "welcome") {
      me = data.you;
      world = data.world;
      console.log(`${me.name} joined as ${me.id}`);
    } else if (event === "planted") {
      world.planted[data.spot] = data.at;
      if (data.spot === plantingSpot) plantingSpot = null;
    } else if (event === "challenge") {
      world.challenge = data;
    } else if (event === "notice") {
      console.log(`notice: ${data.message}`);
    }
  });
  ws.on("close", (code) => console.log(`${me?.name ?? `bot ${index}`} disconnected (${code})`));

  const send = (event, data) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ event, data }));

  setInterval(() => {
    if (!me) return;
    let goal = RING[target];
    let action = "walk";
    if (plant && world) {
      const spot = TREE_SPOTS.find((s) => !world.planted[s.id]);
      // Bots stand around the bed so several can help at once.
      const angle = (index / count) * Math.PI * 2;
      const r = PLANTING.range * 0.6;
      if (spot) goal = [spot.x + Math.cos(angle) * r, spot.z + Math.sin(angle) * r];
      if (spot && Math.hypot(pos[0] - goal[0], pos[1] - goal[1]) < 0.5) {
        action = "interact";
        if (plantingSpot !== spot.id) {
          plantingSpot = spot.id;
          send("plant", { spot: spot.id, active: true });
        }
      }
    }
    const dx = goal[0] - pos[0];
    const dz = goal[1] - pos[1];
    const dist = Math.hypot(dx, dz);
    const speed = action === "interact" ? 0 : 2.2;
    if (dist < 0.4 && action !== "interact") {
      target = (target + 1) % RING.length;
    } else if (dist > 0.01 && speed > 0) {
      const step = Math.min(dist, speed / HZ);
      pos[0] += (dx / dist) * step;
      pos[1] += (dz / dist) * step;
      facing = Math.atan2(dx, dz);
    }
    send("move", { p: [pos[0], 0.2, pos[1]], f: facing, s: action === "interact" || dist < 0.01 ? 0 : speed, a: action === "interact" ? "interact" : "walk" });
  }, 1000 / HZ);

  if (sort) {
    setInterval(() => {
      if (world && !world.challenge.completedAt) send("contribute", { challenge: world.challenge.id });
    }, 2500 + index * 300);
  }
}

console.log(`Starting ${count} bot(s) → ${URL}${plant ? " (planting)" : ""}${sort ? " (sorting)" : ""}. Ctrl+C to stop.`);
for (let i = 0; i < count; i++) setTimeout(() => bot(i), i * 400);
