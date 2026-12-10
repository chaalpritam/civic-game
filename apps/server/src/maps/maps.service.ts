import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  MAP_FORMAT_VERSION,
  convertOverpass,
  overpassQuery,
  tileBounds,
  tileKey,
  type MapAreaData,
  type TileId,
} from "@civic/shared";
import { CONFIG, type Config } from "../config.js";
import { Db } from "../db/db.service.js";
import { OverpassClient, OverpassUnavailable } from "./overpass.client.js";

/**
 * Real-world map areas: served from the Postgres cache when fresh, otherwise
 * fetched from OpenStreetMap through Overpass, converted and stored. Players
 * asking for the same area at once share one fetch; if Overpass is down, a
 * stale copy is better than nothing.
 */
@Injectable()
export class MapsService {
  private readonly logger = new Logger(MapsService.name);
  private readonly inFlight = new Map<string, Promise<MapAreaData>>();

  constructor(
    private readonly db: Db,
    private readonly overpass: OverpassClient,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  async area(tile: TileId): Promise<MapAreaData> {
    const cached = await this.db.one<{ data: MapAreaData; fresh: boolean }>(
      `SELECT data, fetched_at > now() - make_interval(days => $5) AS fresh
         FROM map_areas WHERE z = $1 AND x = $2 AND y = $3 AND version = $4`,
      [tile.z, tile.x, tile.y, MAP_FORMAT_VERSION, this.config.mapCacheDays],
    );
    if (cached?.fresh) return cached.data;

    try {
      return await this.fetchOnce(tile);
    } catch (err) {
      if (cached && err instanceof OverpassUnavailable) {
        this.logger.warn(`Serving stale ${tileKey(tile)}: ${err.message}`);
        return cached.data;
      }
      throw err;
    }
  }

  /** The cached copy of an area, however old, or null; never fetches. */
  async cachedArea(tile: TileId): Promise<MapAreaData | null> {
    const row = await this.db.one<{ data: MapAreaData }>(
      "SELECT data FROM map_areas WHERE z = $1 AND x = $2 AND y = $3 AND version = $4",
      [tile.z, tile.x, tile.y, MAP_FORMAT_VERSION],
    );
    return row?.data ?? null;
  }

  private fetchOnce(tile: TileId): Promise<MapAreaData> {
    const key = tileKey(tile);
    let pending = this.inFlight.get(key);
    if (!pending) {
      pending = this.fetch(tile).finally(() => this.inFlight.delete(key));
      this.inFlight.set(key, pending);
    }
    return pending;
  }

  private async fetch(tile: TileId): Promise<MapAreaData> {
    const raw = await this.overpass.query(overpassQuery(tileBounds(tile)));
    const data = convertOverpass(raw, tile);
    await this.db.query(
      `INSERT INTO map_areas (z, x, y, version, data, fetched_at) VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (z, x, y) DO UPDATE SET version = EXCLUDED.version, data = EXCLUDED.data, fetched_at = now()`,
      [tile.z, tile.x, tile.y, MAP_FORMAT_VERSION, JSON.stringify(data)],
    );
    this.logger.log(
      `Fetched ${tileKey(tile)}: ${data.roads.length} roads, ${data.buildings.length} buildings, ${data.areas.length} areas, ${data.pois.length} points`,
    );
    return data;
  }
}
