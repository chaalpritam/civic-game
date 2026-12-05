"use client";

import { useEffect } from "react";
import type { ClientMessage } from "@civic/shared";
import { useNet } from "./store";
import { WorldSocket, worldSocketUrl } from "./socket";

/** The live connection, for code outside React (missions, the player). */
export let worldSocket: WorldSocket | null = null;

export function sendToWorld(msg: ClientMessage) {
  worldSocket?.send(msg);
}

/** Connect to the neighbourhood server while the game is open. */
export function useNetwork() {
  useEffect(() => {
    const socket = new WorldSocket(worldSocketUrl(), (status) => {
      useNet.setState(status === "online" ? { status } : { status, players: {} });
    });
    worldSocket = socket;

    const offs = [
      socket.on("welcome", ({ you, players }) => {
        useNet.setState({ you, players: Object.fromEntries(players.map((p) => [p.id, p])) });
      }),
      socket.on("joined", (player) => {
        useNet.setState((s) => ({ players: { ...s.players, [player.id]: player } }));
      }),
      socket.on("left", ({ id }) => {
        useNet.setState((s) => {
          const players = { ...s.players };
          delete players[id];
          return { players };
        });
      }),
    ];

    socket.connect();
    return () => {
      offs.forEach((off) => off());
      socket.close();
      worldSocket = null;
    };
  }, []);
}
