"use client";

import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { useNeighbours } from "./neighbours";
import { useRealWorld } from "./store";

const HEIGHT = 10;

interface Wall {
  key: string;
  args: [number, number, number];
  position: [number, number, number];
}

/**
 * Invisible walls around the loaded map: on each side of an area with
 * nothing loaded beyond it. They open as neighbouring areas arrive.
 */
export function AreaEdges() {
  const home = useRealWorld((s) => s.area);
  const loaded = useNeighbours((s) => s.loaded);
  if (!home) return null;

  const areas = [
    { tile: home.tile, offset: [0, 0] as [number, number], size: home.size },
    ...Object.values(loaded).map((a) => ({ tile: a.tile, offset: a.offset, size: a.data.size })),
  ];
  const has = (x: number, y: number) => areas.some((a) => a.tile.x === x && a.tile.y === y);
  const walls: Wall[] = [];
  for (const { tile, offset: [ox, oz], size: [w, h] } of areas) {
    const id = `${tile.x}-${tile.y}`;
    if (!has(tile.x, tile.y - 1)) walls.push({ key: `${id}n`, args: [w / 2 + 1, HEIGHT, 0.5], position: [ox + w / 2, HEIGHT, oz - 0.5] });
    if (!has(tile.x, tile.y + 1)) walls.push({ key: `${id}s`, args: [w / 2 + 1, HEIGHT, 0.5], position: [ox + w / 2, HEIGHT, oz + h + 0.5] });
    if (!has(tile.x - 1, tile.y)) walls.push({ key: `${id}w`, args: [0.5, HEIGHT, h / 2 + 1], position: [ox - 0.5, HEIGHT, oz + h / 2] });
    if (!has(tile.x + 1, tile.y)) walls.push({ key: `${id}e`, args: [0.5, HEIGHT, h / 2 + 1], position: [ox + w + 0.5, HEIGHT, oz + h / 2] });
  }

  // Rebuilt whenever the set of walls changes.
  return (
    <RigidBody key={walls.map((w) => w.key).join(",")} type="fixed" colliders={false}>
      {walls.map((w) => (
        <CuboidCollider key={w.key} args={w.args} position={w.position} />
      ))}
    </RigidBody>
  );
}
