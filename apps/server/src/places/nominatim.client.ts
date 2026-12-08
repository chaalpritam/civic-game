import { Inject, Injectable, Logger } from "@nestjs/common";
import { PLACE_RESULTS_MAX, parseNominatim, type PlaceResult } from "@civic/shared";
import { CONFIG, type Config } from "../config.js";

/** Raised when the geocoder can't answer. */
export class GeocoderUnavailable extends Error {}

/** Nominatim's usage policy: at most one request a second. */
const MIN_GAP_MS = 1_100;
const TIMEOUT_MS = 10_000;
/** Searches remembered, and for how long. */
const CACHE_SIZE = 2_000;
const CACHE_MS = 7 * 24 * 3600 * 1000;

/**
 * Looks place names up with Nominatim (OpenStreetMap's geocoder). Requests
 * run one at a time at most once a second, identical searches are answered
 * from memory, and only the typed text is sent, under a generic name: no
 * player data.
 */
@Injectable()
export class NominatimClient {
  private readonly logger = new Logger(NominatimClient.name);
  private queue: Promise<unknown> = Promise.resolve();
  private last = 0;
  private readonly cache = new Map<string, { at: number; results: PlaceResult[] }>();
  private readonly inflight = new Map<string, Promise<PlaceResult[]>>();

  constructor(@Inject(CONFIG) private readonly config: Config) {}

  /** Search for a normalised query (see normalisePlaceQuery). */
  search(query: string): Promise<PlaceResult[]> {
    const hit = this.cache.get(query);
    if (hit && Date.now() - hit.at < CACHE_MS) return Promise.resolve(hit.results);
    const pending = this.inflight.get(query);
    if (pending) return pending;

    const run = this.queue.then(() => this.send(query));
    this.queue = run.catch(() => undefined);
    const tracked = run
      .then((results) => {
        this.remember(query, results);
        return results;
      })
      .finally(() => this.inflight.delete(query));
    this.inflight.set(query, tracked);
    return tracked;
  }

  private remember(query: string, results: PlaceResult[]) {
    this.cache.delete(query);
    this.cache.set(query, { at: Date.now(), results });
    // Maps keep insertion order: drop the oldest beyond the limit.
    while (this.cache.size > CACHE_SIZE) this.cache.delete(this.cache.keys().next().value!);
  }

  private async send(query: string): Promise<PlaceResult[]> {
    const wait = this.last + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.last = Date.now();

    const url = new URL(this.config.nominatimUrl);
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", String(PLACE_RESULTS_MAX + 2));
    url.searchParams.set("accept-language", "en");
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { "user-agent": "civic-game/0.1 (place search)", accept: "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new GeocoderUnavailable(`Nominatim unreachable: ${(err as Error).message}`);
    }
    if (!res.ok) throw new GeocoderUnavailable(`Nominatim answered ${res.status}`);
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new GeocoderUnavailable("Nominatim answered with something other than JSON");
    }
    const results = parseNominatim(json);
    this.logger.log(`Search answered with ${results.length} places`);
    return results;
  }
}
