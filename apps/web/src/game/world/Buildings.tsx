"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { MeshStandardMaterial, type Material } from "three";
import { CITY, LAYOUT, type Building, type Side } from "./layout";
import { tiledBox, windowTexture } from "./textures";
import { InstancedParts, type Part } from "./Instanced";

const BASE = CITY.curb;
const materialCache = new Map<string, Material[]>();
let roofMaterial: MeshStandardMaterial | null = null;

function buildingMaterials(color: string): Material[] {
  const hit = materialCache.get(color);
  if (hit) return hit;
  roofMaterial ??= new MeshStandardMaterial({ color: "#d9d4ca", roughness: 0.95 });
  const wall = new MeshStandardMaterial({ color, map: windowTexture(), roughness: 0.85 });
  const mats = [wall, wall, roofMaterial, roofMaterial, wall, wall];
  materialCache.set(color, mats);
  return mats;
}

function BuildingMesh({ b }: { b: Building }) {
  const geometry = useMemo(() => tiledBox(b.w, b.h, b.d, 3, 3.2), [b]);
  return (
    <mesh
      geometry={geometry}
      material={buildingMaterials(b.color)}
      position={[b.x, BASE + b.h / 2, b.z]}
      castShadow={!b.backdrop}
      receiveShadow
    />
  );
}

const SIDE_NORMAL: Record<Side, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

function shopParts(buildings: Building[]) {
  const shutters: Part[] = [];
  const awnings: Part[] = [];
  const signs: Part[] = [];
  const tanks: Part[] = [];
  const headrooms: Part[] = [];

  for (const b of buildings) {
    for (const side of b.shopSides) {
      const [nx, nz] = SIDE_NORMAL[side];
      const faceW = nx === 0 ? b.w : b.d;
      const off = nx === 0 ? b.d / 2 : b.w / 2;
      const rot = Math.atan2(nx, nz);
      const at = (o: number, y: number): [number, number, number] => [b.x + nx * (off + o), BASE + y, b.z + nz * (off + o)];
      shutters.push({ p: at(0.06, 1.3), r: [0, rot, 0], s: [faceW * 0.86, 2.6, 0.12], c: b.id.charCodeAt(b.id.length - 1) % 2 ? "#5b6670" : "#6b4a33" });
      awnings.push({ p: at(0.62, 2.88), r: [0.3, rot, 0, "YXZ"], s: [faceW * 0.92, 0.07, 1.3], c: b.awning });
      signs.push({ p: at(0.09, 3.5), r: [0, rot, 0], s: [faceW * 0.7, 0.7, 0.1], c: b.sign });
    }
    if (b.roofTank) {
      tanks.push({ p: [b.x + b.w * 0.22, BASE + b.h + 0.65, b.z - b.d * 0.22], s: [1, 1, 1] });
      headrooms.push({ p: [b.x - b.w * 0.2, BASE + b.h + 1.1, b.z + b.d * 0.18], s: [2.6, 2.2, 2.6], c: b.color });
    }
  }
  return { shutters, awnings, signs, tanks, headrooms };
}

export function Buildings() {
  const parts = useMemo(() => shopParts(LAYOUT.buildings), []);
  const solid = useMemo(() => LAYOUT.buildings.filter((b) => !b.backdrop), []);

  return (
    <group>
      {LAYOUT.buildings.map((b) => (
        <BuildingMesh key={b.id} b={b} />
      ))}

      <InstancedParts parts={parts.shutters}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.6} metalness={0.2} />
      </InstancedParts>
      <InstancedParts parts={parts.awnings}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} />
      </InstancedParts>
      <InstancedParts parts={parts.signs}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </InstancedParts>
      <InstancedParts parts={parts.tanks}>
        <cylinderGeometry args={[0.65, 0.65, 1.3, 14]} />
        <meshStandardMaterial color="#1e1f22" roughness={0.6} />
      </InstancedParts>
      <InstancedParts parts={parts.headrooms}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </InstancedParts>

      <RigidBody type="fixed" colliders={false}>
        {solid.map((b) => (
          <CuboidCollider key={b.id} args={[b.w / 2, b.h / 2, b.d / 2]} position={[b.x, BASE + b.h / 2, b.z]} />
        ))}
      </RigidBody>
    </group>
  );
}
