"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Scene } from "./Scene";
import { Overlay } from "./ui/Overlay";

export default function Game() {
  return (
    <main className="fixed inset-0 overflow-hidden bg-black select-none">
      <div id="civic-canvas" className="absolute inset-0">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ fov: 65, near: 0.1, far: 900, position: [0, 6, 30] }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>
      <Overlay />
    </main>
  );
}
