"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { neighbourhoodById } from "@civic/shared";
import { useInteractable } from "../core/interactions";
import { BUS_STOPS, ROUTE, stopLabel, takeBus, type BusStop } from "../missions/travel";
import { CITY } from "./layout";
import { signTexture } from "./textures";

const BASE = CITY.curb;
const WIDTH = 3.4;

function Stop({ stop }: { stop: BusStop }) {
  const item = useMemo(
    () => ({ id: stop.id, x: stop.x, y: BASE + 1, z: stop.z, radius: 2.4, label: () => stopLabel(stop), onInteract: () => takeBus(stop) }),
    [stop],
  );
  useInteractable(item);
  const sign = useMemo(() => signTexture(`${ROUTE} · ${neighbourhoodById(stop.neighbourhood)?.name ?? ""}`), [stop]);

  return (
    <group position={[stop.x, BASE, stop.z]} rotation-y={stop.rot}>
      {/* Back wall, roof, bench and posts; the open side faces the road (+z) */}
      <mesh position={[0, 1.2, -0.6]} castShadow>
        <boxGeometry args={[WIDTH, 2.2, 0.08]} />
        <meshStandardMaterial color="#90caf9" transparent opacity={0.45} roughness={0.1} />
      </mesh>
      <mesh position={[0, 2.4, -0.05]} castShadow>
        <boxGeometry args={[WIDTH + 0.4, 0.12, 1.5]} />
        <meshStandardMaterial color="#1565c0" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * WIDTH) / 2, 1.2, -0.6]} castShadow>
          <boxGeometry args={[0.1, 2.4, 0.1]} />
          <meshStandardMaterial color="#455a64" metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.45, -0.35]} castShadow>
        <boxGeometry args={[WIDTH - 0.6, 0.08, 0.4]} />
        <meshStandardMaterial color="#6d4c41" />
      </mesh>
      {/* Route sign on a pole */}
      <mesh position={[WIDTH / 2 + 0.5, 1.4, 0.4]}>
        <cylinderGeometry args={[0.04, 0.04, 2.8, 6]} />
        <meshStandardMaterial color="#455a64" metalness={0.5} />
      </mesh>
      <mesh position={[WIDTH / 2 + 0.5, 2.6, 0.43]}>
        <planeGeometry args={[1.4, 0.45]} />
        <meshStandardMaterial map={sign} />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[WIDTH / 2, 1.2, 0.08]} position={[0, 1.2, -0.6]} />
      </RigidBody>
    </group>
  );
}

/** Bus shelters, one per neighbourhood: press E to ride to the other. */
export function BusStops() {
  return (
    <>
      {BUS_STOPS.map((s) => (
        <Stop key={s.id} stop={s} />
      ))}
    </>
  );
}
