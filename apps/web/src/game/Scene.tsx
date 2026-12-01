"use client";

import { Environment } from "./world/Environment";

export function Scene() {
  return (
    <>
      <Environment />
      <mesh position={[0, 1, 0]} rotation={[0.4, 0.6, 0]} castShadow>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color="#f3c34b" />
      </mesh>
    </>
  );
}
