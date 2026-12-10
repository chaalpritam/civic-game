import { INTERPOLATION_DELAY_MS, fromRow, type NetAction, type SnapshotRow } from "@civic/shared";

/**
 * Remote players' recent states, kept outside React and sampled every frame.
 * Each is drawn INTERPOLATION_DELAY_MS in the past, blending the two
 * snapshots either side of that moment, so motion stays smooth at 10 Hz.
 */

interface Sample {
  /** Server time, epoch ms. */
  t: number;
  x: number;
  y: number;
  z: number;
  f: number;
  s: number;
  a: NetAction;
}

export interface RemoteView {
  x: number;
  y: number;
  z: number;
  facing: number;
  speed: number;
  action: NetAction;
}

const MAX_SAMPLES = 20;
const buffers = new Map<string, Sample[]>();
/** Smoothed (local clock − server clock − latency), so server times map onto local time. */
let clockOffset: number | null = null;

/** Rows arrive in the room's local metres; `shift` moves them into the game's. */
export function pushSnapshot(t: number, rows: SnapshotRow[], selfId: string | null, shift: [number, number] = [0, 0]) {
  const offset = Date.now() - t;
  clockOffset = clockOffset === null ? offset : clockOffset + (offset - clockOffset) * 0.1;
  for (const row of rows) {
    const { id, state } = fromRow(row);
    if (id === selfId) continue;
    let buf = buffers.get(id);
    if (!buf) buffers.set(id, (buf = []));
    if (buf.length && buf[buf.length - 1].t >= t) continue;
    buf.push({ t, x: state.p[0] + shift[0], y: state.p[1], z: state.p[2] + shift[1], f: state.f, s: state.s, a: state.a });
    if (buf.length > MAX_SAMPLES) buf.shift();
  }
}

export function forgetRemote(id: string) {
  buffers.delete(id);
}

export function clearRemotes() {
  buffers.clear();
  clockOffset = null;
}

function lerpAngle(a: number, b: number, t: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/** Where a remote player should be drawn now; false if nothing has arrived yet. */
export function sampleRemote(id: string, out: RemoteView): boolean {
  const buf = buffers.get(id);
  if (!buf?.length || clockOffset === null) return false;
  const renderAt = Date.now() - clockOffset - INTERPOLATION_DELAY_MS;

  let a = buf[0];
  let b = buf[0];
  for (let i = buf.length - 1; i >= 0; i--) {
    if (buf[i].t <= renderAt) {
      a = buf[i];
      b = buf[i + 1] ?? buf[i];
      break;
    }
  }
  const span = b.t - a.t;
  const k = span > 0 ? Math.min(1, Math.max(0, (renderAt - a.t) / span)) : 1;
  out.x = a.x + (b.x - a.x) * k;
  out.y = a.y + (b.y - a.y) * k;
  out.z = a.z + (b.z - a.z) * k;
  out.facing = lerpAngle(a.f, b.f, k);
  out.speed = a.s + (b.s - a.s) * k;
  out.action = k < 0.5 ? a.a : b.a;
  return true;
}
