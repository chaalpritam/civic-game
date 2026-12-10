"use client";

import { Physics } from "@react-three/rapier";
import { Environment } from "./world/Environment";
import { RealWorld } from "./real/RealWorld";
import { useRealWorld } from "./real/store";
import { placeKey } from "./real/place";

export function Scene() {
  const place = useRealWorld((s) => s.place);
  return (
    <>
      <Environment />
      <Physics timeStep={1 / 60} interpolate gravity={[0, -26, 0]}>
        {/* A new place remounts its world, so everything (player included) starts fresh there. */}
        <RealWorld key={placeKey(place)} />
      </Physics>
    </>
  );
}
