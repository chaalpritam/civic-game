"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import {
  clearObstruction,
  obstructionLabel,
  useFootpaths,
  type Obstruction,
  type ObstructionKind,
} from "../missions/footpaths";
import { activeWorld } from "./active";
import { useAreaMissions } from "../missions/area";
import { Diamond } from "./Markers";


function Model({ kind }: { kind: ObstructionKind }) {
  switch (kind) {
    case "crates":
      return (
        <>
          {[
            [-0.35, 0.25, 0],
            [0.35, 0.25, 0.05],
            [0, 0.75, 0],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <boxGeometry args={[0.65, 0.5, 0.55]} />
              <meshStandardMaterial color={i === 2 ? "#8d6e63" : "#a1887f"} roughness={1} />
            </mesh>
          ))}
        </>
      );
    case "rubble":
      return (
        <>
          {[
            [0, 0.2, 0, 0.45],
            [0.45, 0.14, 0.2, 0.3],
            [-0.4, 0.12, -0.15, 0.28],
            [0.1, 0.1, 0.45, 0.22],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <dodecahedronGeometry args={[r, 0]} />
              <meshStandardMaterial color={i % 2 ? "#9e9e9e" : "#bcaaa4"} flatShading />
            </mesh>
          ))}
        </>
      );
    case "scooter":
      return (
        <group rotation-z={0.1}>
          {[-0.5, 0.5].map((z) => (
            <mesh key={z} position={[0, 0.22, z]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.22, 0.22, 0.12, 12]} />
              <meshStandardMaterial color="#212121" />
            </mesh>
          ))}
          <mesh position={[0, 0.5, -0.1]} castShadow>
            <boxGeometry args={[0.4, 0.35, 0.95]} />
            <meshStandardMaterial color="#e53935" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.75, 0.45]} castShadow>
            <boxGeometry args={[0.35, 0.6, 0.12]} />
            <meshStandardMaterial color="#e53935" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.08, 0.45]}>
            <boxGeometry args={[0.6, 0.05, 0.05]} />
            <meshStandardMaterial color="#424242" />
          </mesh>
        </group>
      );
    case "cart":
      return (
        <>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[1.0, 0.12, 1.6]} />
            <meshStandardMaterial color="#6d4c41" roughness={1} />
          </mesh>
          {[-0.55, 0.55].map((x) => (
            <mesh key={x} position={[x, 0.35, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.35, 0.35, 0.08, 12]} />
              <meshStandardMaterial color="#3e2723" />
            </mesh>
          ))}
          {[-0.25, 0.1, 0.4].map((z, i) => (
            <mesh key={z} position={[0, 0.85, z]} castShadow>
              <icosahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color={["#f4511e", "#7cb342", "#fbc02d"][i]} flatShading />
            </mesh>
          ))}
        </>
      );
  }
}

function Item({ o, active }: { o: Obstruction; active: boolean }) {
  const base = activeWorld().groundY(o.x, o.z);
  const item = useMemo(
    () => ({ id: `obstruction-${o.id}`, x: o.x, y: base + 0.5, z: o.z, radius: 1.9, label: obstructionLabel(o), onInteract: () => clearObstruction(o.id) }),
    [o, base],
  );
  useInteractable(item, active);
  return (
    <group position={[o.x, base, o.z]}>
      <group rotation-y={o.rot}>
        <Model kind={o.kind} />
      </group>
      {active && <Diamond x={0} y={1.7} z={0} size={0.14} />}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.65, 0.5, 0.65]} position={[0, 0.5, 0]} />
      </RigidBody>
    </group>
  );
}

/** What blocks the street's footpaths until the player clears it. */
export function Obstructions() {
  const mission = useAreaMissions((s) => s.missions.footpaths);
  const status = useProgress((s) => (mission ? (s.missions[mission.def.id] ?? "available") : "complete"));
  const cleared = useFootpaths((s) => s.cleared);
  if (!mission || status === "complete") return null;
  return (
    <>
      {mission.obstructions.filter((o) => !cleared.includes(o.id)).map((o) => (
        <Item key={o.id} o={o} active={status === "active"} />
      ))}
    </>
  );
}
