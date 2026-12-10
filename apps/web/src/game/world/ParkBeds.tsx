"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CylinderCollider, RigidBody } from "@react-three/rapier";
import type { Group } from "three";
import { treeGrowth, type AreaTreeSpot } from "@civic/shared";
import { useSharedWorld } from "../net/world";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { bedPrompt, plantedAt, toggleBed, useParkDrive } from "../missions/planting";
import { activeWorld } from "./active";
import { Diamond } from "./Markers";

const LEAF = "#4f8f3a";
/** Full-grown size, matching the park's existing trees. */
const FULL = 1.15;

/** A young tree that grows from a sapling to full size as time passes. */
function GrowingTree({ plantedAt }: { plantedAt: number }) {
  const tree = useRef<Group>(null);
  useFrame(() => {
    const g = treeGrowth(plantedAt, Date.now());
    // Ease out: fast early growth, settling into its final size.
    const s = FULL * (0.18 + 0.82 * (1 - (1 - g) ** 2));
    tree.current?.scale.setScalar(s);
  });
  return (
    <group ref={tree} scale={0.2}>
      <mesh position={[0, 2.3, 0]} scale={[1.1, 4.6, 1.1]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 1, 7]} />
        <meshStandardMaterial color="#6b4f3a" roughness={1} />
      </mesh>
      <mesh position={[0, 5.5, 0]} scale={[2.6, 1.5, 2.6]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color={LEAF} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.7, 6.4, -0.4]} scale={[1.6, 1.1, 1.6]} rotation={[0.4, 1, 0]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#5f9c40" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

/** A sapling half in the ground, rising as it is planted (progress 0–1). */
function Sapling({ progress }: { progress: number }) {
  const h = 0.15 + 0.65 * progress;
  return (
    <group>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.03, 0.04, h, 6]} />
        <meshStandardMaterial color="#6b4f3a" />
      </mesh>
      <mesh position={[0, h + 0.1, 0]} scale={0.18 + 0.2 * progress}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#7cb342" flatShading />
      </mesh>
    </group>
  );
}

function Bed({ spot, missionId }: { spot: AreaTreeSpot; missionId: string }) {
  const at = useSharedWorld((s) => plantedAt(s, spot.id));
  const progress = useSharedWorld((s) => s.planting[spot.id]?.progress ?? 0);
  const planted = at !== undefined;
  const active = useProgress((s) => s.missions[missionId] === "active");
  const base = activeWorld().groundY(spot.x, spot.z);
  const item = useMemo(
    () => ({
      id: `bed-${spot.id}`,
      x: spot.x,
      y: base + 0.4,
      z: spot.z,
      radius: 2,
      label: () => bedPrompt(spot.id),
      onInteract: () => toggleBed(spot.id),
    }),
    [spot, base],
  );
  useInteractable(item, active && !planted);

  return (
    <group position={[spot.x, base, spot.z]}>
      {/* Brick edging and turned soil */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[1.05, 1.1, 0.1, 16]} />
        <meshStandardMaterial color="#a1887f" roughness={1} />
      </mesh>
      <mesh position={[0, 0.07, 0]} receiveShadow>
        <cylinderGeometry args={[0.9, 0.9, 0.1, 16]} />
        <meshStandardMaterial color={planted ? "#4e342e" : "#6d4c41"} roughness={1} />
      </mesh>
      <group position={[0, 0.1, 0]}>
        {planted ? <GrowingTree plantedAt={at} /> : progress > 0 && <Sapling progress={progress} />}
      </group>
      {active && !planted && progress === 0 && <Diamond x={0} y={1.6} z={0} size={0.14} color="#7cb342" />}
      {planted && (
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[1.5, 0.28]} position={[0, 1.6, 0]} />
        </RigidBody>
      )}
    </group>
  );
}

/** The park's planting beds: empty, being planted, or growing trees, as the area's shared world says. */
export function ParkBeds() {
  const drive = useParkDrive((s) => s.drive);
  if (!drive) return null;
  return (
    <>
      {drive.spots.map((spot) => (
        <Bed key={spot.id} spot={spot} missionId={drive.def.id} />
      ))}
    </>
  );
}
