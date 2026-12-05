import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import type { WebSocket } from "ws";
import {
  MAX_PLAYERS_PER_WORLD,
  SNAPSHOT_HZ,
  parseClientMessage,
  toRow,
  type NetPlayer,
  type Profile,
  type ServerMessage,
  type SnapshotRow,
} from "@civic/shared";
import { send, type Broadcaster, type Client } from "./client.js";
import { SharedWorldService } from "./shared-world.service.js";

/** Messages a client may send per second before the rest are dropped. */
const MAX_MESSAGES_PER_SECOND = 30;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * One neighbourhood's live players. Keeps everyone's latest state in memory,
 * broadcasts snapshots at a fixed rate, and routes intentions to the shared
 * world. A single API instance hosts the room; scaling out later means one
 * room per neighbourhood with sticky routing.
 */
@Injectable()
export class WorldRoom implements Broadcaster, OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WorldRoom.name);
  private readonly byId = new Map<WebSocket, Client>();
  private timer: ReturnType<typeof setInterval> | undefined;
  private seq = 0;
  private lastTick = Date.now();

  constructor(private readonly world: SharedWorldService) {}

  onModuleInit() {
    this.world.attach(this);
    this.timer = setInterval(() => this.tick(), 1000 / SNAPSHOT_HZ);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  clients(): Iterable<Client> {
    return this.byId.values();
  }

  get size() {
    return this.byId.size;
  }

  private makePlayer(user: Profile | null): NetPlayer {
    const id = `p${++this.seq}`;
    if (!user) return { id, name: `Guest ${1000 + Math.floor(Math.random() * 9000)}`, look: hash(id + Math.random()), appearance: null, guest: true };
    // Display the account name only; never an email address.
    const name = user.name?.trim().slice(0, 24) || `Citizen ${1000 + (hash(user.id) % 9000)}`;
    return { id, name, look: hash(`user:${user.id}`), appearance: null, guest: false };
  }

  async join(socket: WebSocket, user: Profile | null) {
    if (this.byId.size >= MAX_PLAYERS_PER_WORLD) {
      send(socket, { event: "notice", data: { message: "Thiru Nagar is full right now. Try again soon." } });
      socket.close(1013, "World full");
      return;
    }
    const client: Client = {
      socket,
      player: this.makePlayer(user),
      userId: user ? Number(user.id) : null,
      state: null,
      window: { start: Date.now(), count: 0 },
      lastContributionAt: 0,
    };
    const others = [...this.byId.values()].map((c) => c.player);
    this.byId.set(socket, client);
    socket.on("message", (raw) => this.onMessage(client, raw.toString()));

    send(socket, { event: "welcome", data: { you: client.player, players: others, world: await this.world.snapshotFor(client) } });
    this.broadcast({ event: "joined", data: client.player }, client);
    this.logger.log(`${client.player.name} joined (${this.byId.size} online)`);
  }

  leave(socket: WebSocket) {
    const client = this.byId.get(socket);
    if (!client) return;
    this.byId.delete(socket);
    this.world.release(client);
    this.broadcast({ event: "left", data: { id: client.player.id } });
    this.logger.log(`${client.player.name} left (${this.byId.size} online)`);
  }

  broadcast(msg: ServerMessage, except?: Client) {
    const text = JSON.stringify(msg);
    for (const c of this.byId.values()) {
      if (c !== except && c.socket.readyState === c.socket.OPEN) c.socket.send(text);
    }
  }

  private onMessage(client: Client, raw: string) {
    const now = Date.now();
    if (now - client.window.start >= 1000) client.window = { start: now, count: 0 };
    if (++client.window.count > MAX_MESSAGES_PER_SECOND) return;

    const msg = parseClientMessage(raw);
    if (!msg) return;
    switch (msg.event) {
      case "move":
        client.state = msg.data;
        break;
      case "plant":
        this.world.setPlanting(client, msg.data.spot, msg.data.active);
        break;
      case "contribute":
        void this.world.contribute(client, msg.data.challenge);
        break;
      case "appearance":
        client.player.appearance = msg.data;
        this.broadcast({ event: "appearance", data: { id: client.player.id, appearance: msg.data } }, client);
        break;
    }
  }

  private tick() {
    const now = Date.now();
    this.world.tick((now - this.lastTick) / 1000);
    this.lastTick = now;

    const rows: SnapshotRow[] = [];
    for (const c of this.byId.values()) if (c.state) rows.push(toRow(c.player.id, c.state));
    if (rows.length) this.broadcast({ event: "snapshot", data: { t: now, rows } });
  }
}
