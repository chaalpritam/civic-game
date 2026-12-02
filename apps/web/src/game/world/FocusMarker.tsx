"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";
import { runtime } from "../core/runtime";

/** Pulsing ring on the ground under whatever E would interact with. */
export function FocusMarker() {
  const ring = useRef<Mesh>(null);
  useFrame((state) => {
    const m = ring.current;
    if (!m) return;
    const f = runtime.focus;
    m.visible = f.active;
    if (!f.active) return;
    m.position.set(f.x, f.y + 0.03, f.z);
    const s = 1 + Math.sin(state.clock.elapsedTime * 5) * 0.08;
    m.scale.set(s, s, s);
    m.rotation.z = state.clock.elapsedTime * 0.8;
  });
  return (
    <mesh ref={ring} rotation-x={-Math.PI / 2} renderOrder={2} visible={false}>
      <ringGeometry args={[0.55, 0.68, 32, 1, 0, Math.PI * 1.7]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthWrite={false} />
    </mesh>
  );
}
