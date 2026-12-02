import { CITY, LAYOUT } from "../world/layout";

/**
 * Pedestrian navigation graph. Nodes sit at the corners of each block's
 * footpath; edges run along the footpath and across the road at the zebra
 * crossings between neighbouring blocks.
 */

export interface NavNode {
  id: number;
  x: number;
  z: number;
  links: number[];
}

/** Distance from block centre to the walking line, mid-footpath. */
const RING = CITY.block / 2 - 1.6;
const CORNERS: [number, number][] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

function build(): NavNode[] {
  const nodes: NavNode[] = [];
  const at = new Map<string, number>();
  const key = (col: number, row: number, sx: number, sz: number) => `${col},${row},${sx},${sz}`;

  for (const b of LAYOUT.blocks) {
    for (const [sx, sz] of CORNERS) {
      at.set(key(b.col, b.row, sx, sz), nodes.length);
      nodes.push({ id: nodes.length, x: b.cx + sx * RING, z: b.cz + sz * RING, links: [] });
    }
  }
  const link = (a: number | undefined, b: number | undefined) => {
    if (a === undefined || b === undefined) return;
    nodes[a].links.push(b);
    nodes[b].links.push(a);
  };

  for (const b of LAYOUT.blocks) {
    // Around the block.
    for (let i = 0; i < 4; i++) {
      const [ax, az] = CORNERS[i];
      const [bx, bz] = CORNERS[(i + 1) % 4];
      link(at.get(key(b.col, b.row, ax, az)), at.get(key(b.col, b.row, bx, bz)));
    }
    // Zebra crossings to the block east (+x) and south (+z).
    for (const s of [-1, 1]) {
      link(at.get(key(b.col, b.row, 1, s)), at.get(key(b.col + 1, b.row, -1, s)));
      link(at.get(key(b.col, b.row, s, 1)), at.get(key(b.col, b.row + 1, s, -1)));
    }
  }
  return nodes;
}

export const NAV: NavNode[] = build();
