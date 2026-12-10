import type { ClientMessage, ServerData, ServerEvent, ServerMessage } from "@civic/shared";

export type NetStatus = "connecting" | "online" | "offline";

/**
 * The game server's WebSocket URL for joining an area's room. By default the
 * same origin as the page (/api/v1/ws, proxied to the API like the REST
 * calls), so the session cookie identifies the player. NEXT_PUBLIC_WS_URL
 * overrides the base. Only the area's tile id is sent, never a location.
 */
export function worldSocketUrl(area: string): string {
  const scheme = location.protocol === "https:" ? "wss:" : "ws:";
  const base = process.env.NEXT_PUBLIC_WS_URL || `${scheme}//${location.host}/api/v1/ws`;
  return `${base}?area=${encodeURIComponent(area)}`;
}

type Handler = (data: never) => void;

/** A native WebSocket that reconnects with backoff and dispatches typed server messages. */
export class WorldSocket {
  private ws: WebSocket | null = null;
  private readonly handlers = new Map<ServerEvent, Set<Handler>>();
  private attempt = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stopped = false;

  constructor(
    /** Worked out on each (re)connect, so a dropped player rejoins the area they are in now. */
    private readonly url: () => string,
    private readonly onStatus: (status: NetStatus) => void,
  ) {}

  connect() {
    this.stopped = false;
    this.onStatus("connecting");
    const ws = new WebSocket(this.url());
    this.ws = ws;
    ws.onopen = () => {
      this.attempt = 0;
      this.onStatus("online");
    };
    ws.onmessage = (e) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(e.data as string) as ServerMessage;
      } catch {
        return;
      }
      for (const h of this.handlers.get(msg.event) ?? []) (h as (d: unknown) => void)(msg.data);
    };
    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.onStatus("offline");
      if (this.stopped) return;
      // A full world (1013) retries slowly; otherwise back off 1 s, 2 s, 4 s … up to 15 s.
      const base = e.code === 1013 ? 30_000 : Math.min(15_000, 1000 * 2 ** this.attempt++);
      this.timer = setTimeout(() => this.connect(), base + Math.random() * 500);
    };
  }

  get open() {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  send(msg: ClientMessage) {
    if (this.open) this.ws!.send(JSON.stringify(msg));
  }

  on<E extends ServerEvent>(event: E, fn: (data: ServerData<E>) => void): () => void {
    let set = this.handlers.get(event);
    if (!set) this.handlers.set(event, (set = new Set()));
    set.add(fn as Handler);
    return () => set.delete(fn as Handler);
  }

  close() {
    this.stopped = true;
    clearTimeout(this.timer);
    this.ws?.close();
    this.ws = null;
  }
}
