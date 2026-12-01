"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { MeshStandardMaterial } from "three";
import { CITY, LAYOUT } from "./layout";
import { templeStripeTexture, tiledBox } from "./textures";

const BASE = CITY.curb;
const TIER_COLORS = ["#d94f30", "#f2b134", "#2f7fc1", "#3a9d5d", "#e07a5f"];

/**
 * Temple landmark: a gopuram (gateway tower) you can walk through, a mandapam
 * hall behind it, and red-and-white striped compound walls.
 */
export function Temple() {
  const block = LAYOUT.blocks.find((b) => b.kind === "temple")!;
  const gx = block.cx;
  const gz = block.cz + 10.5;

  const tiers = useMemo(
    () =>
      TIER_COLORS.map((color, k) => ({
        w: 9 - k * 1.45,
        d: 6 - k * 0.85,
        h: 2.1,
        y: 5 + k * 2.1,
        color,
      })),
    [],
  );
  const top = tiers[tiers.length - 1];
  const topY = top.y + top.h;

  const walls = useMemo(() => {
    const segs = [
      { x: gx - 11, z: gz, w: 12, d: 0.5 },
      { x: gx + 11, z: gz, w: 12, d: 0.5 },
      { x: gx - 16.75, z: (gz + block.cz - 5.2) / 2, w: 0.5, d: gz - (block.cz - 5.2) },
      { x: gx + 16.75, z: (gz + block.cz - 5.2) / 2, w: 0.5, d: gz - (block.cz - 5.2) },
    ];
    const tex = templeStripeTexture();
    const mat = new MeshStandardMaterial({ map: tex, roughness: 0.9 });
    const cap = new MeshStandardMaterial({ color: "#f6f1e6", roughness: 0.9 });
    return segs.map((s) => ({ ...s, geo: tiledBox(s.w, 2.2, s.d, 1.6, 2.2), mats: [mat, mat, cap, cap, mat, mat] }));
  }, [gx, gz, block.cz]);

  return (
    <group>
      {/* Gopuram base: two piers and a lintel, leaving a walk-through passage */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[gx + s * 3.25, BASE + 2.5, gz]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 5, 7]} />
          <meshStandardMaterial color="#d6c39c" roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[gx, BASE + 4.25, gz]} castShadow>
        <boxGeometry args={[3, 1.5, 7]} />
        <meshStandardMaterial color="#cdb88e" roughness={0.95} />
      </mesh>
      {/* Passage door frames */}
      {[-1, 1].map((s) => (
        <mesh key={`door${s}`} position={[gx, BASE + 3.4, gz + s * 3.52]}>
          <boxGeometry args={[3.4, 0.25, 0.08]} />
          <meshStandardMaterial color="#8c5a2b" />
        </mesh>
      ))}

      {tiers.map((t, k) => (
        <group key={k}>
          <mesh position={[gx, BASE + t.y + t.h / 2, gz]} castShadow receiveShadow>
            <boxGeometry args={[t.w, t.h, t.d]} />
            <meshStandardMaterial color={t.color} roughness={0.8} />
          </mesh>
          {/* Cornice ledge */}
          <mesh position={[gx, BASE + t.y + 0.1, gz]} castShadow>
            <boxGeometry args={[t.w + 0.4, 0.2, t.d + 0.4]} />
            <meshStandardMaterial color="#f3e9d2" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Barrel-vault crown and kalasams */}
      <mesh position={[gx, BASE + topY + 0.6, gz]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.95, 0.95, top.w, 20, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#d94f30" roughness={0.8} side={2} />
      </mesh>
      {[-1, 0, 1].map((k) => (
        <mesh key={k} position={[gx + k * (top.w / 3), BASE + topY + 1.85, gz]} castShadow>
          <coneGeometry args={[0.22, 0.8, 10]} />
          <meshStandardMaterial color="#e3b23c" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {/* Mandapam */}
      <mesh position={[gx, BASE + 2.2, block.cz - 1]} castShadow receiveShadow>
        <boxGeometry args={[11, 4.4, 6]} />
        <meshStandardMaterial color="#e9dcbc" roughness={0.9} />
      </mesh>
      <mesh position={[gx, BASE + 4.6, block.cz - 1]} castShadow>
        <boxGeometry args={[12, 0.4, 7]} />
        <meshStandardMaterial color="#c8553d" roughness={0.9} />
      </mesh>
      {/* Flag mast (dhwajasthambam) */}
      <mesh position={[gx, BASE + 3.5, block.cz + 4.5]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 7, 10]} />
        <meshStandardMaterial color="#d4a62a" metalness={0.8} roughness={0.3} />
      </mesh>

      {walls.map((w, i) => (
        <mesh key={i} geometry={w.geo} material={w.mats} position={[w.x, BASE + 1.1, w.z]} castShadow receiveShadow />
      ))}

      <RigidBody type="fixed" colliders={false}>
        {[-1, 1].map((s) => (
          <CuboidCollider key={s} args={[1.75, 2.5, 3.5]} position={[gx + s * 3.25, BASE + 2.5, gz]} />
        ))}
        <CuboidCollider args={[1.5, 0.75, 3.5]} position={[gx, BASE + 4.25, gz]} />
        <CuboidCollider args={[4.5, 6, 3]} position={[gx, BASE + 11, gz]} />
        <CuboidCollider args={[5.5, 2.4, 3]} position={[gx, BASE + 2.4, block.cz - 1]} />
        <CuboidCollider args={[0.2, 3.5, 0.2]} position={[gx, BASE + 3.5, block.cz + 4.5]} />
        {walls.map((w, i) => (
          <CuboidCollider key={i} args={[w.w / 2, 1.1, w.d / 2]} position={[w.x, BASE + 1.1, w.z]} />
        ))}
      </RigidBody>
    </group>
  );
}
