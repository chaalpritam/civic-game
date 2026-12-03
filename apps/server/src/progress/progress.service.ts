import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_IDS,
  parseProgress,
  type ProgressResponse,
  type ProgressSnapshot,
  type SaveProgressResponse,
} from "@civic/shared";
import { Db } from "../db/db.service.js";

@Injectable()
export class ProgressService {
  constructor(private readonly db: Db) {}

  async load(userId: string): Promise<ProgressResponse> {
    const row = await this.db.one<{ data: ProgressSnapshot; version: number }>(
      "SELECT data, version FROM player_progress WHERE user_id = $1",
      [userId],
    );
    return row ? { progress: row.data, version: row.version } : { progress: null, version: 0 };
  }

  /**
   * Save a snapshot. The client must name the version it last loaded or saved;
   * a mismatch means another tab or device saved since, and is rejected with
   * 409 instead of silently overwriting newer progress.
   */
  async save(userId: string, body: unknown): Promise<SaveProgressResponse> {
    const input = (body ?? {}) as { progress?: unknown; version?: unknown };
    const progress = parseProgress(input.progress, ACHIEVEMENT_IDS);
    const baseVersion = typeof input.version === "number" ? input.version : -1;
    if (!progress || baseVersion < 0) throw new BadRequestException("Expected { progress, version }");

    return this.db.transaction(async (client) => {
      const current = await client.query<{ version: number }>(
        "SELECT version FROM player_progress WHERE user_id = $1 FOR UPDATE",
        [userId],
      );
      const currentVersion = current.rows[0]?.version ?? 0;
      if (currentVersion !== baseVersion) {
        throw new ConflictException({ message: "Progress was saved elsewhere", version: currentVersion });
      }

      // The server decides achievements: keep earlier unlocks, add any the snapshot now earns.
      const stored = await client.query<{ achievement_id: string }>(
        "SELECT achievement_id FROM player_achievements WHERE user_id = $1",
        [userId],
      );
      const had = new Set(stored.rows.map((r) => r.achievement_id));
      progress.achievements = ACHIEVEMENTS.filter((a) => had.has(a.id) || a.earned(progress)).map((a) => a.id);
      const unlocked = progress.achievements.filter((id) => !had.has(id));

      const version = currentVersion + 1;
      await client.query(
        `INSERT INTO player_progress (user_id, xp, data, version)
              VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id)
           DO UPDATE SET xp = EXCLUDED.xp, data = EXCLUDED.data, version = EXCLUDED.version, updated_at = now()`,
        [userId, progress.xp, progress, version],
      );
      for (const id of unlocked) {
        await client.query(
          "INSERT INTO player_achievements (user_id, achievement_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
          [userId, id],
        );
      }
      return { version, unlocked };
    });
  }
}
