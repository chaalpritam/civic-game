"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { MeshStandardMaterial } from "three";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { binPrompt, cleanupId, deposit, type Station, type WasteKind } from "../missions/cleanup";
import { useAreaMissions } from "../missions/area";
import { activeWorld } from "./active";
import { binLabelTexture, stationSignTexture } from "./textures";

const BIN_COLOR: Record<WasteKind, string> = { wet: "#2f9e44", dry: "#1c7ed6" };

/** Bins and signs face +z in their own frame; rot turns them to face the street. */
function Bin({ id, kind, x, z, rot }: { id: string; kind: WasteKind; x: number; z: number; rot: number }) {
  const active = useProgress((s) => s.missions[cleanupId()] === "active");
  const base = activeWorld().groundY(x, z);
  const interactable = useMemo(
    () => ({ id, x, y: base + 1, z, radius: 1.3, label: () => binPrompt(kind), onInteract: () => deposit(kind) }),
    [id, kind, x, z, base],
  );
  useInteractable(interactable, active);

  const materials = useMemo(() => {
    const body = new MeshStandardMaterial({ color: BIN_COLOR[kind], roughness: 0.55 });
    const label = new MeshStandardMaterial({ map: binLabelTexture(kind), roughness: 0.55 });
    // Box faces: +x, -x, +y, -y, +z (front, toward the street), -z.
    return [body, body, body, body, label, body];
  }, [kind]);
  return (
    <group position={[x, base, z]} rotation-y={rot}>
      <mesh position={[0, 0.55, 0]} material={materials} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.1, 0.8]} />
      </mesh>
      <mesh position={[0, 1.15, -0.02]} rotation-x={-0.12} castShadow>
        <boxGeometry args={[0.98, 0.08, 0.86]} />
        <meshStandardMaterial color={BIN_COLOR[kind]} roughness={0.5} />
      </mesh>
      {[-0.32, 0.32].map((wx) => (
        <mesh key={wx} position={[wx, 0.09, -0.42]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.09, 0.09, 0.06, 10]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
    </group>
  );
}

function StationSign({ x, z, rot }: { x: number; z: number; rot: number }) {
  const materials = useMemo(() => {
    const frame = new MeshStandardMaterial({ color: "#5d4037" });
    const face = new MeshStandardMaterial({ map: stationSignTexture(), roughness: 0.7 });
    return [frame, frame, frame, frame, face, frame];
  }, []);
  return (
    <group position={[x, activeWorld().groundY(x, z), z]} rotation-y={rot}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={[0.08, 1.6, 0.08]} />
        <meshStandardMaterial color="#5d4037" />
      </mesh>
      <mesh position={[0, 1.75, 0.05]} material={materials} castShadow>
        <boxGeometry args={[1.2, 0.9, 0.05]} />
      </mesh>
    </group>
  );
}

function SortingStation({ station }: { station: Station }) {
  const { wet, dry, sign, rot } = station;
  const y = activeWorld().groundY(wet.x, wet.z);
  return (
    <>
      <Bin id={`bin-${station.id}-wet`} kind="wet" x={wet.x} z={wet.z} rot={rot} />
      <Bin id={`bin-${station.id}-dry`} kind="dry" x={dry.x} z={dry.z} rot={rot} />
      <StationSign x={sign.x} z={sign.z} rot={rot} />
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.47, 0.6, 0.42]} position={[wet.x, y + 0.6, wet.z]} rotation={[0, rot, 0]} />
        <CuboidCollider args={[0.47, 0.6, 0.42]} position={[dry.x, y + 0.6, dry.z]} rotation={[0, rot, 0]} />
        <CuboidCollider args={[0.1, 1.1, 0.1]} position={[sign.x, y + 1.1, sign.z]} />
      </RigidBody>
    </>
  );
}

/** The clean-up's wet/dry sorting stations; they stay once the street is clean. */
export function SortingStations() {
  const mission = useAreaMissions((s) => s.missions.cleanup);
  if (!mission) return null;
  return (
    <>
      {mission.stations.map((s) => (
        <SortingStation key={s.id} station={s} />
      ))}
    </>
  );
}
