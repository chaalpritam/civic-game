import type { WebSocket } from "ws";
import type { NetPlayer, NetState, ServerMessage } from "@civic/shared";
import type { AreaRoom } from "./area-room.js";

/** One connection to the game. */
export interface Client {
  socket: WebSocket;
  player: NetPlayer;
  /** Signed-in user id, or null for a guest. */
  userId: number | null;
  /** The area the player is in; null until they have joined one. */
  room: AreaRoom | null;
  /** Last reported state in the current room's local metres; null until the first move there. */
  state: NetState | null;
  /** Message rate limiting: count within the current one-second window. */
  window: { start: number; count: number };
  lastContributionAt: number;
  lastEnterAt: number;
}

export function send(socket: WebSocket, msg: ServerMessage) {
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(msg));
}

/** Sends to the clients in one room; implemented by the room. */
export interface Broadcaster {
  broadcast(msg: ServerMessage, except?: Client): void;
  clients(): Iterable<Client>;
}
