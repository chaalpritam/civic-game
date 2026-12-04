import type { WebSocket } from "ws";
import type { NetPlayer, NetState, ServerMessage } from "@civic/shared";

/** One connection to the neighbourhood. */
export interface Client {
  socket: WebSocket;
  player: NetPlayer;
  /** Signed-in user id, or null for a guest. */
  userId: number | null;
  /** Last reported state; null until the first move. */
  state: NetState | null;
  /** Message rate limiting: count within the current one-second window. */
  window: { start: number; count: number };
  lastContributionAt: number;
}

export function send(socket: WebSocket, msg: ServerMessage) {
  if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(msg));
}

/** Sends to connected clients; implemented by the room. */
export interface Broadcaster {
  broadcast(msg: ServerMessage, except?: Client): void;
  clients(): Iterable<Client>;
}
