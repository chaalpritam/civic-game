"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { useInteractable } from "../core/interactions";
import { BIKE_STANDS, rideParked, takeFromStand, useRide, type BikeStand } from "../missions/bikes";
import { Bicycle } from "../player/Bicycle";
import { CITY } from "./layout";

const BASE = CITY.curb;
const BIKE_COLOURS = ["#2e7d32", "#1565c0", "#c62828"];

function Stand({ stand }: { stand: BikeStand }) {
  const item = useMemo(
    () => ({
      id: stand.id,
      x: stand.x,
      y: BASE + 0.6,
      z: stand.z,
      radius: 2.2,
      label: "Take a bicycle",
      onInteract: takeFromStand,
    }),
    [stand],
  );
  useInteractable(item);
  return (
    <group position={[stand.x, BASE, stand.z]}>
      {/* Rack rail and a sign post */}
      <mesh position={[0, 0.35, -0.55]}>
        <boxGeometry args={[2.6, 0.06, 0.06]} />
        <meshStandardMaterial color="#607d8b" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[1.5, 1, -0.55]}>
        <cylinderGeometry args={[0.04, 0.04, 2, 6]} />
        <meshStandardMaterial color="#607d8b" metalness={0.5} />
      </mesh>
      <mesh position={[1.5, 1.85, -0.55]}>
        <boxGeometry args={[0.5, 0.35, 0.04]} />
        <meshStandardMaterial color="#2e7d32" />
      </mesh>
      {BIKE_COLOURS.map((c, i) => (
        <group key={c} position={[(i - 1) * 0.85, 0, 0]}>
          <Bicycle color={c} />
        </group>
      ))}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1.3, 0.5, 0.7]} position={[0, 0.5, 0]} />
      </RigidBody>
    </group>
  );
}

/** The player's own bicycle, where they last got off it. */
function ParkedBike() {
  const parked = useRide((s) => s.parked);
  const item = useMemo(
    () =>
      parked && {
        id: "parked-bike",
        x: parked.x,
        y: BASE + 0.6,
        z: parked.z,
        radius: 1.8,
        label: "Ride your bicycle",
        onInteract: rideParked,
      },
    [parked],
  );
  useInteractable(item ?? { id: "parked-bike", x: 0, y: 0, z: 0, radius: 0, label: "", onInteract: () => {} }, Boolean(item));
  if (!parked) return null;
  return (
    <group position={[parked.x, BASE, parked.z]} rotation-y={parked.facing}>
      <group rotation-z={0.12}>
        <Bicycle />
      </group>
    </group>
  );
}

export function BikeStands() {
  return (
    <>
      {BIKE_STANDS.map((s) => (
        <Stand key={s.id} stand={s} />
      ))}
      <ParkedBike />
    </>
  );
}
