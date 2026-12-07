/**
 * Lane loops for ambient traffic. Each loop runs round one city block in the
 * lane nearest it, with the block on the driver's left (Chennai drives on the
 * left), and rounded corners. Positions are looked up by distance along the
 * loop, so a vehicle is just a number that grows.
 */

export interface LanePoint {
  x: number;
  z: number;
  /** Heading as a y rotation: 0 faces +z. */
  rot: number;
}

export interface LaneLoop {
  id: string;
  length: number;
  at: (s: number) => LanePoint;
}

const CORNER_STEPS = 6;

/** A loop round the block centred on (cx, cz): `half` from the centre to the lane, corners of radius `r`. */
export function blockLoop(id: string, cx: number, cz: number, half: number, r: number): LaneLoop {
  // Corners in driving order (south edge eastward, then north, west, south again), as arc centres.
  const h = half - r;
  const corners = [
    { x: cx + h, z: cz + h, from: 0 },
    { x: cx + h, z: cz - h, from: Math.PI / 2 },
    { x: cx - h, z: cz - h, from: Math.PI },
    { x: cx - h, z: cz + h, from: (3 * Math.PI) / 2 },
  ];
  const pts: { x: number; z: number }[] = [];
  for (const c of corners) {
    // Sweep a quarter turn round each corner, turning left from the driver's view.
    for (let i = 0; i <= CORNER_STEPS; i++) {
      const a = c.from + (i / CORNER_STEPS) * (Math.PI / 2);
      pts.push({ x: c.x + Math.sin(a) * r, z: c.z + Math.cos(a) * r });
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const length = cum[cum.length - 1];

  return {
    id,
    length,
    at(s) {
      const d = ((s % length) + length) % length;
      let i = 1;
      while (cum[i] < d) i++;
      const a = pts[i - 1];
      const b = pts[i % pts.length];
      const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, rot: Math.atan2(b.x - a.x, b.z - a.z) };
    },
  };
}
