import type { Logger } from "@nestjs/common";
import { MAX_PLAYERS_PER_WORLD, toRow, type ServerMessage, type SnapshotRow } from "@civic/shared";
import { send, type Broadcaster, type Client } from "./client.js";
import type { AreaWorld } from "./area-world.js";

/**
 * Everyone in one map area right now: their latest states, broadcast as
 * snapshots at a fixed rate, and the area's shared world.
 */
export class AreaRoom implements Broadcaster {
  private readonly members = new Set<Client>();
  /** When the last player left (epoch ms), so idle rooms can be closed. */
  emptySince = Date.now();
  world!: AreaWorld;

  constructor(
    readonly id: string,
    private readonly logger: Logger,
  ) {}

  clients(): Iterable<Client> {
    return this.members;
  }

  get size() {
    return this.members.size;
  }

  get full() {
    return this.members.size >= MAX_PLAYERS_PER_WORLD;
  }

  async add(client: Client) {
    const others = [...this.members].map((c) => c.player);
    this.members.add(client);
    client.room = this;
    client.state = null;
    const world = await this.world.snapshotFor(client);
    if (client.room !== this) return;
    send(client.socket, { event: "welcome", data: { area: this.id, you: client.player, players: others, world } });
    this.broadcast({ event: "joined", data: client.player }, client);
    this.logger.log(`${client.player.name} entered ${this.id} (${this.members.size} here)`);
  }

  remove(client: Client) {
    if (!this.members.delete(client)) return;
    if (client.room === this) client.room = null;
    this.world.release(client);
    this.broadcast({ event: "left", data: { id: client.player.id } });
    if (this.members.size === 0) this.emptySince = Date.now();
    this.logger.log(`${client.player.name} left ${this.id} (${this.members.size} here)`);
  }

  broadcast(msg: ServerMessage, except?: Client) {
    const text = JSON.stringify(msg);
    for (const c of this.members) {
      if (c !== except && c.socket.readyState === c.socket.OPEN) c.socket.send(text);
    }
  }

  tick(dt: number, now: number) {
    this.world.tick(dt);
    const rows: SnapshotRow[] = [];
    for (const c of this.members) if (c.state) rows.push(toRow(c.player.id, c.state));
    if (rows.length) this.broadcast({ event: "snapshot", data: { t: now, rows } });
  }
}
