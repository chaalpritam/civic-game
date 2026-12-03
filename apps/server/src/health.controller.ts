import { Controller, Get } from "@nestjs/common";
import { Db } from "./db/db.service.js";

@Controller("health")
export class HealthController {
  constructor(private readonly db: Db) {}

  /** Liveness plus a database round trip. */
  @Get()
  async health() {
    const row = await this.db.one<{ ok: number }>("SELECT 1 AS ok");
    return { ok: row?.ok === 1 };
  }
}
