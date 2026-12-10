/**
 * The multiplayer protocol: JSON messages over a native WebSocket at /v1/ws.
 * Every message is { event, data } (the NestJS WsAdapter convention). The
 * server is authoritative for the shared world; clients only report their
 * own movement and intentions, which the server validates.
 *
 * Players share a room per map area (one zoom-16 tile, ~600 m across), named
 * "<tile x>-<tile y>". Positions are local metres from that area's north-west
 * corner, so the server never needs anyone's latitude and longitude.
 */

import { parseAppearance, type Appearance } from "./appearance";
import { AREA_ZOOM, isValidTile, type TileId } from "./geo";

// Append only: snapshot rows send the index.
export const NET_ACTIONS = ["idle", "walk", "run", "jump", "fall", "interact", "ride"] as const;
export type NetAction = (typeof NET_ACTIONS)[number];

/** How often clients send their state, and the server broadcasts snapshots. */
export const SEND_HZ = 10;
export const SNAPSHOT_HZ = 10;
/** Remote players are drawn this far in the past, so there are two snapshots to blend between. */
export const INTERPOLATION_DELAY_MS = 150;
/** Most players in one area at once. */
export const MAX_PLAYERS_PER_WORLD = 50;

/** A room: one map area, "<tile x>-<tile y>" at AREA_ZOOM. */
export const AREA_ROOM_ID = /^\d{1,7}-\d{1,7}$/;
export const areaRoomId = (tile: TileId) => `${tile.x}-${tile.y}`;

export function parseAreaRoom(id: string): TileId | null {
  if (!AREA_ROOM_ID.test(id)) return null;
  const [x, y] = id.split("-").map(Number);
  const tile = { z: AREA_ZOOM, x, y };
  return isValidTile(tile) ? tile : null;
}

/** How far outside its area a reported position may stray (m); an area is at most ~612 m across. */
const AREA_MIN = -40;
const AREA_MAX = 660;

/** Who a player is. Never includes an email address. */
export interface NetPlayer {
  id: string;
  name: string;
  /** Seed for a default outfit, used until the player shares their appearance. */
  look: number;
  /** The player's chosen look, once they have sent it. */
  appearance: Appearance | null;
  guest: boolean;
}

/** Where a player is and what they are doing. */
export interface NetState {
  /** Feet position. */
  p: [number, number, number];
  /** Facing angle about y; 0 faces +z. */
  f: number;
  /** Ground speed, m/s (drives the walk/run animation). */
  s: number;
  a: NetAction;
}

/** Compact snapshot row: [id, x, y, z, facing, speed, actionIndex]. */
export type SnapshotRow = [string, number, number, number, number, number, number];

export interface PlantingState {
  /** 0–1 while being planted. */
  progress: number;
  /** Ids of the players planting it right now. */
  planters: string[];
}

export interface ChallengeState {
  id: string;
  progress: number;
  goal: number;
  /** Epoch ms, or null while open. */
  completedAt: number | null;
  /** This player's contributions so far (in messages sent to that player). */
  yours: number;
}

/** The parts of the neighbourhood every player shares. */
export interface SharedWorld {
  /** Planted trees by spot id: epoch ms when planted. */
  planted: Record<string, number>;
  /** Spots being planted right now. */
  planting: Record<string, PlantingState>;
  challenge: ChallengeState;
}

export type ClientMessage =
  /** Move to another area's room (the player walked over its edge). */
  | { event: "enter"; data: { area: string } }
  | { event: "move"; data: NetState }
  /** Start (active) or stop planting at a spot. */
  | { event: "plant"; data: { spot: string; active: boolean } }
  /** Report one correctly sorted item toward the community challenge. */
  | { event: "contribute"; data: { challenge: string } }
  /** How this player looks (sent on joining and whenever it changes). */
  | { event: "appearance"; data: Appearance };

export type ServerMessage =
  /** Sent on joining an area's room, including after "enter". */
  | { event: "welcome"; data: { area: string; you: NetPlayer; players: NetPlayer[]; world: SharedWorld } }
  | { event: "joined"; data: NetPlayer }
  | { event: "left"; data: { id: string } }
  | { event: "snapshot"; data: { t: number; rows: SnapshotRow[] } }
  | { event: "planting"; data: { spot: string; state: PlantingState | null } }
  /** A tree was planted; `by` lists everyone who helped. */
  | { event: "planted"; data: { spot: string; at: number; by: string[] } }
  | { event: "challenge"; data: ChallengeState }
  | { event: "appearance"; data: { id: string; appearance: Appearance } }
  | { event: "notice"; data: { message: string } };

export type ServerEvent = ServerMessage["event"];
export type ServerData<E extends ServerEvent> = Extract<ServerMessage, { event: E }>["data"];

// ---- Validation -----------------------------------------------------------

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const ID = /^[a-z0-9-]{1,40}$/;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function parseNetState(v: unknown): NetState | null {
  if (!isObject(v) || !Array.isArray(v.p) || v.p.length !== 3 || !v.p.every(finite)) return null;
  if (!finite(v.f) || !finite(v.s) || !NET_ACTIONS.includes(v.a as NetAction)) return null;
  const [x, y, z] = v.p as number[];
  return {
    p: [clamp(x, AREA_MIN, AREA_MAX), clamp(y, -5, 40), clamp(z, AREA_MIN, AREA_MAX)],
    f: v.f % (Math.PI * 2),
    s: clamp(v.s, 0, 12),
    a: v.a as NetAction,
  };
}

/** Parse and validate a raw message from a client; null if it is malformed. */
export function parseClientMessage(raw: string): ClientMessage | null {
  if (raw.length > 2048) return null;
  let msg: unknown;
  try {
    msg = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(msg) || !isObject(msg.data)) return null;
  const d = msg.data;
  switch (msg.event) {
    case "enter":
      return typeof d.area === "string" && parseAreaRoom(d.area) ? { event: "enter", data: { area: d.area } } : null;
    case "move": {
      const state = parseNetState(d);
      return state ? { event: "move", data: state } : null;
    }
    case "plant":
      return typeof d.spot === "string" && ID.test(d.spot) && typeof d.active === "boolean"
        ? { event: "plant", data: { spot: d.spot, active: d.active } }
        : null;
    case "contribute":
      return typeof d.challenge === "string" && ID.test(d.challenge)
        ? { event: "contribute", data: { challenge: d.challenge } }
        : null;
    case "appearance": {
      const appearance = parseAppearance(d);
      return appearance ? { event: "appearance", data: appearance } : null;
    }
    default:
      return null;
  }
}

export function toRow(id: string, s: NetState): SnapshotRow {
  const r = (n: number) => Math.round(n * 100) / 100;
  return [id, r(s.p[0]), r(s.p[1]), r(s.p[2]), r(s.f), r(s.s), NET_ACTIONS.indexOf(s.a)];
}

export function fromRow(row: SnapshotRow): { id: string; state: NetState } {
  const [id, x, y, z, f, s, a] = row;
  return { id, state: { p: [x, y, z], f, s, a: NET_ACTIONS[a] ?? "idle" } };
}
