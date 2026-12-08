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

/** The live connection, for code outside React (missions, the player). */
export let worldSocket: WorldSocket | null = null;

export function sendToWorld(msg: ClientMessage) {
  worldSocket?.send(msg);
}

/** The local player's state as sent to the server. */
function localState(): NetState {
  const p = runtime.player;
  return { p: [p.position.x, p.position.y, p.position.z], f: p.facing, s: p.speed, a: p.action };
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

/** Connect to the neighbourhood server while the game is open, and share the player's movement. */
export function useNetwork() {
  const real = useRealWorld((s) => s.place !== null);
  useEffect(() => {
    // Real places get multiplayer rooms of their own in a later phase; until then they're single-player.
    if (real) return;
    const socket = new WorldSocket(worldSocketUrl(), (status) => {
      useNet.setState(status === "online" ? { status } : { status, players: {} });
      if (status !== "online") clearRemotes();
    });
    worldSocket = socket;

    const offs = [
      socket.on("notice", ({ message }) => useGame.getState().notify(message, "warn")),
      socket.on("welcome", ({ you, players, world }) => {
        useNet.setState({ you, players: Object.fromEntries(players.map((p) => [p.id, p])) });
        socket.send({ event: "appearance", data: useProgress.getState().appearance });
        useSharedWorld.setState({ known: true, ...world });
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
        useGame.getState().notify(`${player.name} arrived in Thiru Nagar`);
      }),
      socket.on("appearance", ({ id, appearance }) => {
        useNet.setState((s) => (s.players[id] ? { players: { ...s.players, [id]: { ...s.players[id], appearance } } } : s));
      }),
      socket.on("snapshot", ({ t, rows }) => pushSnapshot(t, rows, useNet.getState().you?.id ?? null)),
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
    let last: NetState | null = null;
    let lastAt = 0;
    const sender = setInterval(() => {
      if (!socket.open || !useNet.getState().you) return;
      const state = localState();
      const now = performance.now();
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
  }, [real]);
}
