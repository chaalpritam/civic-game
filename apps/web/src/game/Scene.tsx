"use client";

import { Physics } from "@react-three/rapier";
import { Environment } from "./world/Environment";
import { Streets } from "./world/Streets";
import { Buildings } from "./world/Buildings";

export function Scene() {
  return (
    <>
      <Environment />
      <Physics timeStep={1 / 60} interpolate gravity={[0, -26, 0]}>
        <Streets />
        <Buildings />
      </Physics>
    </>
  );
}
