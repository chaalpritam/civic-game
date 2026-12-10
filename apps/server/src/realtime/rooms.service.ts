import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import type { WebSocket } from "ws";
import {
  SNAPSHOT_HZ,
  fillStreets,
  generateAreaPlanting,
  parseAreaRoom,
  parseClientMessage,
  type AreaPlanting,
  type NetPlayer,
  type Profile,
} from "@civic/shared";
import { Db } from "../db/db.service.js";
import { MapsService } from "../maps/maps.service.js";
import { send, type Client } from "./client.js";
import { AreaRoom } from "./area-room.js";
import { AreaWorld } from "./area-world.js";

/** Messages a client may send per second before the rest are dropped. */
const MAX_MESSAGES_PER_SECOND = 30;
/** Fewest milliseconds between one player's room changes. */
const ENTER_INTERVAL_MS = 1000;
/** Rooms nobody has been in for this long are closed (their state is saved as it changes). */
const IDLE_ROOM_MS = 10 * 60_000;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * The live game: one room per map area, opened when someone arrives and
 * closed once it has been empty a while. Players join the area they start in
 * and "enter" neighbouring areas as they walk. A single API instance hosts
 * every room; scaling out later means routing each area to one instance.
 */
@Injectable()
export class RoomsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger("Rooms");
  private readonly rooms = new Map<string, Promise<AreaRoom>>();
  private readonly clients = new Map<WebSocket, Client>();
  private timer: ReturnType<typeof setInterval> | undefined;
  private seq = 0;
  private lastTick = Date.now();

  constructor(
    private readonly db: Db,
    private readonly maps: MapsService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.tick(), 1000 / SNAPSHOT_HZ);
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private makePlayer(user: Profile | null): NetPlayer {
    const id = `p${++this.seq}`;
    if (!user) return { id, name: `Guest ${1000 + Math.floor(Math.random() * 9000)}`, look: hash(id + Math.random()), appearance: null, guest: true };
    // Display the account name only; never an email address.
    const name = user.name?.trim().slice(0, 24) || `Citizen ${1000 + (hash(user.id) % 9000)}`;
    return { id, name, look: hash(`user:${user.id}`), appearance: null, guest: false };
  }

  /** A new connection, starting in `area` (already checked by the gateway). */
  async join(socket: WebSocket, user: Profile | null, area: string) {
    const client: Client = {
      socket,
      player: this.makePlayer(user),
      userId: user ? Number(user.id) : null,
      room: null,
      state: null,
      window: { start: Date.now(), count: 0 },
      lastContributionAt: 0,
      lastEnterAt: 0,
    };
    this.clients.set(socket, client);
    socket.on("message", (raw) => this.onMessage(client, raw.toString()));
    await this.enter(client, area);
  }

  leave(socket: WebSocket) {
    const client = this.clients.get(socket);
    if (!client) return;
    this.clients.delete(socket);
    client.room?.remove(client);
  }

  /** Move a player into an area's room (their first, or a neighbour they walked into). */
  private async enter(client: Client, area: string) {
    if (client.room?.id === area || !parseAreaRoom(area)) return;
    const room = await this.room(area);
    if (!this.clients.has(client.socket) || client.room?.id === area) return;
    if (room.full) {
      send(client.socket, { event: "notice", data: { message: "This area is full right now. Try again soon." } });
      if (!client.room) client.socket.close(1013, "Area full");
      return;
    }
    client.room?.remove(client);
    await room.add(client);
  }

  /** An area's room, opening it (and loading its shared world) if nobody is there yet. */
  private room(area: string): Promise<AreaRoom> {
    let pending = this.rooms.get(area);
    if (!pending) {
      pending = this.open(area);
      this.rooms.set(area, pending);
      pending.catch(() => this.rooms.delete(area));
    }
    return pending;
  }

  private async open(area: string): Promise<AreaRoom> {
    const room = new AreaRoom(area, this.logger);
    room.world = new AreaWorld(area, await this.planting(area), this.db, this.logger, room);
    await room.world.load();
    this.logger.log(`Opened ${area}`);
    return room;
  }

  /**
   * The area's park beds, worked out from its cached map data exactly as the
   * game does. Only cached areas count (players load an area before entering
   * it), so joining a room can never make the server fetch from OpenStreetMap.
   */
  private async planting(area: string): Promise<AreaPlanting | null> {
    const tile = parseAreaRoom(area);
    const data = tile ? await this.maps.cachedArea(tile).catch(() => null) : null;
    return data ? generateAreaPlanting(data, [...data.buildings, ...fillStreets(data)]) : null;
  }

  private onMessage(client: Client, raw: string) {
    const now = Date.now();
    if (now - client.window.start >= 1000) client.window = { start: now, count: 0 };
    if (++client.window.count > MAX_MESSAGES_PER_SECOND) return;

    const msg = parseClientMessage(raw);
    if (!msg) return;
    const room = client.room;
    switch (msg.event) {
      case "enter":
        if (now - client.lastEnterAt < ENTER_INTERVAL_MS) return;
        client.lastEnterAt = now;
        void this.enter(client, msg.data.area).catch((err: Error) => this.logger.error(`Enter failed: ${err.message}`));
        break;
      case "move":
        client.state = msg.data;
        break;
      case "plant":
        room?.world.setPlanting(client, msg.data.spot, msg.data.active);
        break;
      case "contribute":
        if (room) void room.world.contribute(client, msg.data.challenge);
        break;
      case "appearance":
        client.player.appearance = msg.data;
        room?.broadcast({ event: "appearance", data: { id: client.player.id, appearance: msg.data } }, client);
        break;
    }
  }

  private async tick() {
    const now = Date.now();
    const dt = (now - this.lastTick) / 1000;
    this.lastTick = now;
    for (const [area, pending] of this.rooms) {
      const room = await pending.catch(() => null);
      if (!room) continue;
      if (room.size === 0 && now - room.emptySince > IDLE_ROOM_MS) {
        this.rooms.delete(area);
        this.logger.log(`Closed ${area}`);
        continue;
      }
      room.tick(dt, now);
    }
  }

  /** Players online, across every area. */
  get online() {
    return this.clients.size;
  }
}
