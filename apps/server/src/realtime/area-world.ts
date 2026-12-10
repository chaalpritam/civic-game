import type { Logger } from "@nestjs/common";
import {
  PLANTING,
  areaChallenge,
  plantingRate,
  type AreaPlanting,
  type AreaTreeSpot,
  type ChallengeDef,
  type ChallengeState,
  type PlantingState,
  type SharedWorld,
} from "@civic/shared";
import type { Db } from "../db/db.service.js";
import type { Broadcaster, Client } from "./client.js";

/** Fewest milliseconds between one player's challenge contributions (sorting takes longer). */
const CONTRIBUTION_INTERVAL_MS = 800;
/** Extra metres allowed beyond PLANTING.range for network lag. */
const RANGE_SLACK = 0.8;

interface Planting {
  progress: number;
  planters: Set<Client>;
}

/**
 * The parts of one map area every player there shares: its park's planting
 * beds and its community challenge. Server-authoritative: clients ask to
 * plant; the server checks they are standing at the bed, advances progress
 * at a rate set by how many are helping, and persists the result. Positions
 * are the area's local metres, as players report them in this room.
 */
export class AreaWorld {
  private readonly planted = new Map<string, number>();
  private readonly planting = new Map<string, Planting>();
  private readonly spots: Map<string, AreaTreeSpot>;
  private readonly challengeDef: ChallengeDef;
  private challenge = { progress: 0, completedAt: null as number | null };
  /** Contributions per player (signed-in: `u<id>`, guest: connection id). */
  private readonly contributions = new Map<string, number>();

  constructor(
    private readonly area: string,
    plan: AreaPlanting | null,
    private readonly db: Db,
    private readonly logger: Logger,
    private readonly out: Broadcaster,
  ) {
    this.spots = new Map((plan?.spots ?? []).map((s) => [s.id, s]));
    this.challengeDef = areaChallenge(area);
  }

  /** Read this area's trees and challenge from the database. */
  async load() {
    try {
      const rows = await this.db.query<{ spot_id: string; planted_at: Date }>(
        "SELECT spot_id, planted_at FROM world_trees WHERE world_id = $1",
        [this.area],
      );
      for (const r of rows) if (this.spots.has(r.spot_id)) this.planted.set(r.spot_id, r.planted_at.getTime());

      const c = this.challengeDef;
      await this.db.query("INSERT INTO community_challenges (id, goal) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING", [c.id, c.goal]);
      const row = await this.db.one<{ progress: number; completed_at: Date | null }>(
        "SELECT progress, completed_at FROM community_challenges WHERE id = $1",
        [c.id],
      );
      if (row) this.challenge = { progress: row.progress, completedAt: row.completed_at?.getTime() ?? null };
    } catch (err) {
      // The area still runs in memory; changes just won't persist.
      this.logger.error(`Could not load area ${this.area}: ${(err as Error).message}`);
    }
  }

  private key(client: Client) {
    return client.userId !== null ? `u${client.userId}` : client.player.id;
  }

  private async loadContribution(client: Client): Promise<number> {
    const key = this.key(client);
    const cached = this.contributions.get(key);
    if (cached !== undefined) return cached;
    let amount = 0;
    if (client.userId !== null) {
      const row = await this.db
        .one<{ amount: number }>("SELECT amount FROM challenge_contributions WHERE challenge_id = $1 AND user_id = $2", [
          this.challengeDef.id,
          client.userId,
        ])
        .catch(() => null);
      amount = row?.amount ?? 0;
    }
    this.contributions.set(key, amount);
    return amount;
  }

  private challengeFor(client: Client): ChallengeState {
    return {
      id: this.challengeDef.id,
      goal: this.challengeDef.goal,
      progress: this.challenge.progress,
      completedAt: this.challenge.completedAt,
      yours: this.contributions.get(this.key(client)) ?? 0,
    };
  }

  /**
   * Count one correctly sorted item toward the area's challenge. Each player
   * is capped (perPlayerCap) and rate-limited, so the goal needs several people.
   */
  async contribute(client: Client, challengeId: string) {
    const def = this.challengeDef;
    if (challengeId !== def.id || this.challenge.completedAt !== null) return;
    const now = Date.now();
    if (now - client.lastContributionAt < CONTRIBUTION_INTERVAL_MS) return;
    client.lastContributionAt = now;

    const had = await this.loadContribution(client);
    if (had >= def.perPlayerCap || this.challenge.completedAt !== null) return;
    this.contributions.set(this.key(client), had + 1);
    this.challenge.progress = Math.min(def.goal, this.challenge.progress + 1);
    if (this.challenge.progress >= def.goal) this.challenge.completedAt = now;

    for (const c of this.out.clients()) {
      if (c.socket.readyState === c.socket.OPEN) c.socket.send(JSON.stringify({ event: "challenge", data: this.challengeFor(c) }));
    }

    try {
      await this.db.transaction(async (tx) => {
        if (client.userId !== null) {
          await tx.query(
            `INSERT INTO challenge_contributions (challenge_id, user_id, amount) VALUES ($1, $2, 1)
             ON CONFLICT (challenge_id, user_id)
               DO UPDATE SET amount = LEAST($3, challenge_contributions.amount + 1), updated_at = now()`,
            [def.id, client.userId, def.perPlayerCap],
          );
        }
        await tx.query(
          `UPDATE community_challenges
              SET progress = LEAST(goal, progress + 1),
                  completed_at = CASE WHEN progress + 1 >= goal THEN coalesce(completed_at, now()) ELSE completed_at END
            WHERE id = $1`,
          [def.id],
        );
      });
    } catch (err) {
      this.logger.error(`Could not save contribution: ${(err as Error).message}`);
    }
  }

  async snapshotFor(client: Client): Promise<SharedWorld> {
    await this.loadContribution(client);
    return {
      planted: Object.fromEntries(this.planted),
      planting: Object.fromEntries([...this.planting].map(([spot, p]) => [spot, this.view(p)])),
      challenge: this.challengeFor(client),
    };
  }

  private view(p: Planting): PlantingState {
    return { progress: Math.round(p.progress * 1000) / 1000, planters: [...p.planters].map((c) => c.player.id) };
  }

  private near(client: Client, spotId: string): boolean {
    const spot = this.spots.get(spotId);
    if (!spot || !client.state) return false;
    const [x, , z] = client.state.p;
    return Math.hypot(x - spot.x, z - spot.z) <= PLANTING.range + RANGE_SLACK;
  }

  /** A player starts or stops planting at a bed. */
  setPlanting(client: Client, spot: string, active: boolean) {
    if (!this.spots.has(spot) || this.planted.has(spot)) return;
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
    this.out.broadcast({ event: "planting", data: { spot, state: this.view(p) } });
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
    this.out.broadcast({ event: "planted", data: { spot, at, by: helpers.map((c) => c.player.id) } });
    this.out.broadcast({ event: "planting", data: { spot, state: null } });

    const userIds = [...new Set(helpers.map((c) => c.userId).filter((id): id is number => id !== null))];
    this.db
      .query(
        `INSERT INTO world_trees (world_id, spot_id, planted_at, planted_by)
              VALUES ($1, $2, to_timestamp($3 / 1000.0), $4)
         ON CONFLICT DO NOTHING`,
        [this.area, spot, at, userIds],
      )
      .catch((err: Error) => this.logger.error(`Could not save tree ${spot} in ${this.area}: ${err.message}`));
  }

  /** A client left this area (disconnected or walked into another). */
  release(client: Client) {
    // Guests' contributions are per connection; signed-in totals stay cached.
    if (client.userId === null) this.contributions.delete(client.player.id);
    for (const [spot, p] of this.planting) if (p.planters.delete(client)) this.publish(spot, p);
  }
}
