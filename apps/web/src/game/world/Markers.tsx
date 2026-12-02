"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, type Group, type Mesh } from "three";

/** Tall soft light column: marks a mission giver from across the neighbourhood. */
export function Beacon({ x, y, z, color = "#ffc94a" }: { x: number; y: number; z: number; color?: string }) {
  const beam = useRef<Mesh>(null);
  useFrame((state) => {
    const m = beam.current;
    if (!m) return;
    const mat = m.material as { opacity: number };
    mat.opacity = 0.22 + Math.sin(state.clock.elapsedTime * 2.2) * 0.06;
  });
  return (
    <mesh ref={beam} position={[x, y + 15, z]} renderOrder={3}>
      <cylinderGeometry args={[0.35, 0.6, 30, 16, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={0.25} depthWrite={false} blending={AdditiveBlending} side={2} fog={false} />
    </mesh>
  );
}

/** Bobbing, spinning diamond above an objective. */
export function Diamond({
  x,
  y,
  z,
  color = "#ffc94a",
  size = 0.22,
}: {
  x: number;
  y: number;
  z: number;
  color?: string;
  size?: number;
}) {
  const g = useRef<Group>(null);
  const phase = useRef(Math.random() * Math.PI * 2);
  useFrame((state) => {
    const m = g.current;
    if (!m) return;
    const t = state.clock.elapsedTime + phase.current;
    m.position.y = y + Math.sin(t * 2.4) * 0.12;
    m.rotation.y = t * 1.6;
  });
  return (
    <group ref={g} position={[x, y, z]}>
      <mesh scale={[size, size * 1.5, size]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}
