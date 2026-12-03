import { Controller, Get } from "@nestjs/common";
import type { CommunityStats } from "@civic/shared";
import { Db } from "../db/db.service.js";

@Controller("city")
export class CityController {
  constructor(private readonly db: Db) {}

  /** Neighbourhood-wide totals across every player. Public. */
  @Get()
  async community(): Promise<CommunityStats> {
    const row = await this.db.one<{ players: string; litter: string; missions: string; streets: string }>(
      `SELECT count(*) AS players,
              coalesce(sum((data->'stats'->>'litterSorted')::int), 0) AS litter,
              coalesce(sum((data->'stats'->>'missionsCompleted')::int), 0) AS missions,
              count(*) FILTER (WHERE (data->'world'->>'bharathiClean')::boolean) AS streets
         FROM player_progress`,
    );
    return {
      players: Number(row?.players ?? 0),
      litterSorted: Number(row?.litter ?? 0),
      missionsCompleted: Number(row?.missions ?? 0),
      streetsCleaned: Number(row?.streets ?? 0),
    };
  }
}
