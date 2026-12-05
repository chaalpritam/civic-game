import { Injectable, Logger, type OnModuleInit } from "@nestjs/common";
import {
  COMMUNITY_CHALLENGE,
  PLANTING,
  plantingRate,
  treeSpotById,
  type PlantingState,
  type SharedWorld,
} from "@civic/shared";
import { Db } from "../db/db.service.js";
import type { Broadcaster, Client } from "./client.js";

const WORLD_ID = "thiru-nagar";
/** Extra metres allowed beyond PLANTING.range for network lag. */
const RANGE_SLACK = 0.8;

interface Planting {
  progress: number;
  planters: Set<Client>;
}

/**
 * The parts of the neighbourhood every player shares. Server-authoritative:
 * clients ask to plant; the server checks they are standing at the bed,
 * advances progress at a rate set by how many are helping, and persists the
 * result.
 */
@Injectable()
export class SharedWorldService implements OnModuleInit {
  private readonly logger = new Logger(SharedWorldService.name);
  private out: Broadcaster | null = null;
  private readonly planted = new Map<string, number>();
  private readonly planting = new Map<string, Planting>();

  constructor(private readonly db: Db) {}

  async onModuleInit() {
    try {
      const rows = await this.db.query<{ spot_id: string; planted_at: Date }>(
        "SELECT spot_id, planted_at FROM world_trees WHERE world_id = $1",
        [WORLD_ID],
      );
      for (const r of rows) this.planted.set(r.spot_id, r.planted_at.getTime());
    } catch (err) {
      // The world still runs in memory; changes just won't persist.
      this.logger.error(`Could not load the shared world: ${(err as Error).message}`);
    }
  }

  attach(out: Broadcaster) {
    this.out = out;
  }

  async snapshotFor(_client: Client): Promise<SharedWorld> {
    return {
      planted: Object.fromEntries(this.planted),
      planting: Object.fromEntries([...this.planting].map(([spot, p]) => [spot, this.view(p)])),
      challenge: { id: COMMUNITY_CHALLENGE.id, progress: 0, goal: COMMUNITY_CHALLENGE.goal, completedAt: null, yours: 0 },
    };
  }

  private view(p: Planting): PlantingState {
    return { progress: Math.round(p.progress * 1000) / 1000, planters: [...p.planters].map((c) => c.player.id) };
  }

  private near(client: Client, spotId: string): boolean {
    const spot = treeSpotById(spotId);
    if (!spot || !client.state) return false;
    const [x, , z] = client.state.p;
    return Math.hypot(x - spot.x, z - spot.z) <= PLANTING.range + RANGE_SLACK;
  }

  /** A player starts or stops planting at a bed. */
  setPlanting(client: Client, spot: string, active: boolean) {
    if (!treeSpotById(spot) || this.planted.has(spot)) return;
    let p = this.planting.get(spot);
    if (active) {
      if (!this.near(client, spot)) return;
      // One bed at a time per player.
      for (const [other, op] of this.planting) if (other !== spot && op.planters.delete(client)) this.publish(other, op);
      if (!p) this.planting.set(spot, (p = { progress: 0, planters: new Set() }));
      p.planters.add(client);
    } else if (!p || !p.planters.delete(client)) {
      return;
    }
    this.publish(spot, p);
  }

  private publish(spot: string, p: Planting) {
    this.out?.broadcast({ event: "planting", data: { spot, state: this.view(p) } });
  }

  tick(dt: number) {
    for (const [spot, p] of this.planting) {
      let changed = false;
      for (const c of p.planters) {
        if (!this.near(c, spot)) {
          p.planters.delete(c);
          changed = true;
        }
      }
      if (p.planters.size === 0) {
        // Half-planted beds keep their progress for whoever comes next.
        if (changed) this.publish(spot, p);
        continue;
      }
      p.progress += plantingRate(p.planters.size) * dt;
      if (p.progress >= 1) this.complete(spot, p);
      else this.publish(spot, p);
    }
  }

  private complete(spot: string, p: Planting) {
    const at = Date.now();
    const helpers = [...p.planters];
    this.planting.delete(spot);
    this.planted.set(spot, at);
    this.out?.broadcast({ event: "planted", data: { spot, at, by: helpers.map((c) => c.player.id) } });
    this.out?.broadcast({ event: "planting", data: { spot, state: null } });

    const userIds = [...new Set(helpers.map((c) => c.userId).filter((id): id is number => id !== null))];
    this.db
      .query(
        `INSERT INTO world_trees (world_id, spot_id, planted_at, planted_by)
              VALUES ($1, $2, to_timestamp($3 / 1000.0), $4)
         ON CONFLICT DO NOTHING`,
        [WORLD_ID, spot, at, userIds],
      )
      .catch((err: Error) => this.logger.error(`Could not save tree ${spot}: ${err.message}`));
  }

  /** A client disconnected. */
  release(client: Client) {
    for (const [spot, p] of this.planting) if (p.planters.delete(client)) this.publish(spot, p);
  }
}
