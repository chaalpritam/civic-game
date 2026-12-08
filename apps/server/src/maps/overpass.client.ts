import { Inject, Injectable, Logger } from "@nestjs/common";
import { overpassFailure } from "@civic/shared";
import { CONFIG, type Config } from "../config.js";

/** Raised when Overpass can't answer (busy, timed out, or down). */
export class OverpassUnavailable extends Error {}

/** A little longer than the query's own 90 s limit. */
const TIMEOUT_MS = 100_000;
/** Pause between requests: the public Overpass service asks clients to be gentle. */
const MIN_GAP_MS = 1_000;
const RETRY_STATUS = new Set([429, 502, 503, 504]);

/**
 * Talks to an Overpass API server. Requests run one at a time with a short
 * gap, and are retried once after a back-off when the server is busy.
 * Identifies itself generically: no personal or player data is sent, only
 * the query (an area's bounding box).
 */
@Injectable()
export class OverpassClient {
  private readonly logger = new Logger(OverpassClient.name);
  private queue: Promise<unknown> = Promise.resolve();
  private last = 0;

  constructor(@Inject(CONFIG) private readonly config: Config) {}

  query(ql: string): Promise<unknown> {
    const run = this.queue.then(() => this.send(ql));
    // Keep the queue going whether this request succeeds or fails.
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Try each configured server in turn; the first complete answer wins. */
  private async send(ql: string): Promise<unknown> {
    let lastError: Error = new OverpassUnavailable("No Overpass servers configured");
    for (const url of this.config.overpassUrls) {
      try {
        return await this.sendTo(url, ql);
      } catch (err) {
        if (!(err instanceof OverpassUnavailable)) throw err;
        this.logger.warn(`${new URL(url).host}: ${err.message}`);
        lastError = err;
      }
    }
    throw lastError;
  }

  private async sendTo(url: string, ql: string, attempt = 0): Promise<unknown> {
    const wait = this.last + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    this.last = Date.now();

    const started = Date.now();
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "civic-game/0.1 (map areas)" },
        body: new URLSearchParams({ data: ql }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new OverpassUnavailable(`Overpass request failed: ${(err as Error).message}`);
    }
    if (RETRY_STATUS.has(res.status) && attempt === 0) {
      this.logger.warn(`Overpass busy (${res.status}); retrying shortly`);
      await new Promise((r) => setTimeout(r, 5_000));
      return this.sendTo(url, ql, 1);
    }
    if (!res.ok) throw new OverpassUnavailable(`Overpass answered ${res.status}`);
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      // Busy mirrors sometimes answer 200 with an XML or HTML error page.
      throw new OverpassUnavailable("Overpass answered with something other than JSON");
    }
    // A partial answer must not be cached as if it were the whole area.
    const failure = overpassFailure(json);
    if (failure) throw new OverpassUnavailable(`Overpass gave an incomplete answer: ${failure}`);
    this.logger.log(`Overpass answered in ${Date.now() - started} ms`);
    return json;
  }
}
