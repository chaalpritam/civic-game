import { Injectable } from "@nestjs/common";
import { COMMUNITY_CHALLENGE, type SharedWorld } from "@civic/shared";
import type { Broadcaster, Client } from "./client.js";

/** The parts of the neighbourhood every player shares. Server-authoritative. */
@Injectable()
export class SharedWorldService {
  private out: Broadcaster | null = null;

  attach(out: Broadcaster) {
    this.out = out;
  }

  async snapshotFor(_client: Client): Promise<SharedWorld> {
    return {
      planted: {},
      planting: {},
      challenge: { id: COMMUNITY_CHALLENGE.id, progress: 0, goal: COMMUNITY_CHALLENGE.goal, completedAt: null, yours: 0 },
    };
  }

  /** Advance time-based world state (called by the room each tick). */
  tick(_dt: number) {}

  /** A client disconnected. */
  release(_client: Client) {}
}
