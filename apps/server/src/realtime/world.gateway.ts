import { Inject, Logger } from "@nestjs/common";
import { WebSocketGateway, type OnGatewayConnection, type OnGatewayDisconnect } from "@nestjs/websockets";
import type { IncomingMessage } from "node:http";
import type { WebSocket } from "ws";
import { CONFIG, type Config } from "../config.js";
import { SessionService } from "../auth/session.service.js";
import { WorldRoom } from "./world-room.service.js";

/**
 * Native WebSocket endpoint for the shared neighbourhood: ws(s)://<api>/v1/ws.
 * The Auth.js session cookie identifies signed-in players; without one you
 * join as a guest.
 */
@WebSocketGateway({ path: "/v1/ws" })
export class WorldGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(WorldGateway.name);

  constructor(
    private readonly sessions: SessionService,
    private readonly room: WorldRoom,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  async handleConnection(socket: WebSocket, req: IncomingMessage) {
    // Browsers always send Origin. Cookies authenticate the socket, so refuse
    // other sites' pages (cross-site WebSocket hijacking).
    if (req.headers.origin !== this.config.webOrigin) {
      this.logger.warn(`Refused WebSocket from origin ${req.headers.origin ?? "(none)"}`);
      socket.close(1008, "Origin not allowed");
      return;
    }
    try {
      const user = await this.sessions.userFromCookie(req.headers.cookie);
      if (socket.readyState !== socket.OPEN) return;
      await this.room.join(socket, user);
    } catch (err) {
      this.logger.error(`Join failed: ${(err as Error).message}`);
      socket.close(1011, "Server error");
    }
  }

  handleDisconnect(socket: WebSocket) {
    this.room.leave(socket);
  }
}
