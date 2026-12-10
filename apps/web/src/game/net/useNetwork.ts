"use client";

import { useEffect } from "react";
import { useRealWorld } from "../real/store";
import { SEND_HZ, type ClientMessage, type NetState } from "@civic/shared";
import { runtime } from "../core/runtime";
import { useProgress } from "../core/progress";
import { clearRemotes, forgetRemote, pushSnapshot } from "./remotes";
import { useGame } from "../core/store";
import { useNet } from "./store";
import { useSharedWorld } from "./world";
import { onTreePlanted } from "../missions/planting";
import { onChallengeUpdate } from "../missions/community";
import { WorldSocket, worldSocketUrl } from "./socket";
import { placeKey } from "../real/place";
import { roomAt, roomOffset } from "../real/areas";

/** Fewest milliseconds between asking to change rooms (the server allows one a second). */
const ENTER_INTERVAL_MS = 1200;

/** The live connection, for code outside React (missions, the player). */
export let worldSocket: WorldSocket | null = null;

export function sendToWorld(msg: ClientMessage) {
  worldSocket?.send(msg);
}

/** The local player's state as sent to the server: in the local metres of the room's area. */
function localState(room: string): NetState {
  const p = runtime.player;
  const [ox, oz] = roomOffset(room);
  return { p: [p.position.x - ox, p.position.y, p.position.z - oz], f: p.facing, s: p.speed, a: p.action };
}

function changed(a: NetState | null, b: NetState) {
  if (!a) return true;
  return (
    Math.abs(a.p[0] - b.p[0]) + Math.abs(a.p[1] - b.p[1]) + Math.abs(a.p[2] - b.p[2]) > 0.01 ||
    Math.abs(a.f - b.f) > 0.01 ||
    Math.abs(a.s - b.s) > 0.05 ||
    a.a !== b.a
  );
}

/**
 * Connect to the game server while a place is open: join the room of the area
 * the player is in, move to a neighbouring area's room as they walk into it,
 * and share their movement with everyone there.
 */
export function useNetwork() {
  const place = useRealWorld((s) => placeKey(s.place));
  const ready = useGame((s) => s.ready);
  useEffect(() => {
    if (!ready) return;
    const here = () => roomAt(runtime.player.position.x, runtime.player.position.z);
    const socket = new WorldSocket(
      () => worldSocketUrl(here()),
      (status) => {
        useNet.setState(status === "online" ? { status } : { status, players: {}, area: null });
        if (status !== "online") clearRemotes();
      },
    );
    worldSocket = socket;

    let last: NetState | null = null;
    let lastAt = 0;
    let enteredAt = 0;

    const offs = [
      socket.on("notice", ({ message }) => useGame.getState().notify(message, "warn")),
      // Joined a room: on connecting, or after walking into another area.
      socket.on("welcome", ({ area, you, players, world }) => {
        clearRemotes();
        useNet.setState({ you, area, players: Object.fromEntries(players.map((p) => [p.id, p])) });
        socket.send({ event: "appearance", data: useProgress.getState().appearance });
        useSharedWorld.setState({ known: true, area, ...world });
        last = null;
      }),
      socket.on("planting", ({ spot, state }) => {
        useSharedWorld.setState((s) => {
          const planting = { ...s.planting };
          if (state && state.planters.length + state.progress > 0) planting[spot] = state;
          else delete planting[spot];
          return { planting };
        });
      }),
      socket.on("planted", ({ spot, at, by }) => {
        useSharedWorld.setState((s) => ({ planted: { ...s.planted, [spot]: at } }));
        onTreePlanted(spot, by);
      }),
      socket.on("challenge", (challenge) => {
        const prev = useSharedWorld.getState().challenge;
        useSharedWorld.setState({ challenge });
        onChallengeUpdate(prev, challenge);
      }),
      socket.on("joined", (player) => {
        useNet.setState((s) => ({ players: { ...s.players, [player.id]: player } }));
        useGame.getState().notify(`${player.name} is nearby`);
      }),
      socket.on("appearance", ({ id, appearance }) => {
        useNet.setState((s) => (s.players[id] ? { players: { ...s.players, [id]: { ...s.players[id], appearance } } } : s));
      }),
      socket.on("snapshot", ({ t, rows }) => {
        const { you, area } = useNet.getState();
        if (area) pushSnapshot(t, rows, you?.id ?? null, roomOffset(area));
      }),
      socket.on("left", ({ id }) => {
        forgetRemote(id);
        const name = useNet.getState().players[id]?.name;
        if (name) useGame.getState().notify(`${name} left`);
        useNet.setState((s) => {
          const players = { ...s.players };
          delete players[id];
          return { players };
        });
      }),
    ];

    // Send at SEND_HZ when something changed, and at least once a second so
    // newcomers see players who are standing still.
    const sender = setInterval(() => {
      const { you, area } = useNet.getState();
      if (!socket.open || !you || !area) return;
      // Walked into another area: ask to move to its room.
      const now = performance.now();
      const room = here();
      if (room !== area && now - enteredAt > ENTER_INTERVAL_MS) {
        socket.send({ event: "enter", data: { area: room } });
        enteredAt = now;
      }
      const state = localState(area);
      if (!changed(last, state) && now - lastAt < 1000) return;
      socket.send({ event: "move", data: state });
      last = state;
      lastAt = now;
    }, 1000 / SEND_HZ);

    // Share wardrobe changes (debounced, as players click through swatches).
    let lookTimer: ReturnType<typeof setTimeout> | undefined;
    const offLook = useProgress.subscribe((s, prev) => {
      if (s.appearance === prev.appearance) return;
      clearTimeout(lookTimer);
      lookTimer = setTimeout(() => socket.send({ event: "appearance", data: useProgress.getState().appearance }), 300);
    });

    socket.connect();
    return () => {
      offLook();
      clearTimeout(lookTimer);
      clearInterval(sender);
      offs.forEach((off) => off());
      socket.close();
      worldSocket = null;
    };
  }, [place, ready]);
}
