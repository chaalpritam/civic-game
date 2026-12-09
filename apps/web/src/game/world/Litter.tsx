"use client";

import { useMemo } from "react";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import {
  LITTER_TYPES,
  pickUp,
  useCleanup,
  type LitterDef,
  type LitterType,
} from "../missions/cleanup";
import { activeWorld } from "./active";
import { useAreaMissions } from "../missions/area";
import { Diamond } from "./Markers";

/** Small low-poly litter models. Each sits on the ground at its origin. */
function LitterModel({ type }: { type: LitterType }) {
  switch (type) {
    case "bottle":
      return (
        <group rotation-z={Math.PI / 2} position={[0, 0.045, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.22, 10]} />
            <meshStandardMaterial color="#9fd3e6" transparent opacity={0.75} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.05, 8]} />
            <meshStandardMaterial color="#1565c0" />
          </mesh>
        </group>
      );
    case "packet":
      return (
        <mesh position={[0, 0.02, 0]} rotation-x={-0.08} castShadow>
          <boxGeometry args={[0.2, 0.03, 0.28]} />
          <meshStandardMaterial color="#e53935" roughness={0.4} metalness={0.4} />
        </mesh>
      );
    case "cup":
      return (
        <mesh position={[0, 0.04, 0]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.045, 0.035, 0.1, 10]} />
          <meshStandardMaterial color="#f5f0e6" />
        </mesh>
      );
    case "can":
      return (
        <mesh position={[0, 0.035, 0]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.12, 12]} />
          <meshStandardMaterial color="#c62828" metalness={0.7} roughness={0.3} />
        </mesh>
      );
    case "peel":
      return (
        <group position={[0, 0.02, 0]}>
          {[0, 2.1, 4.2].map((r) => (
            <mesh key={r} rotation={[0, r, 0.25]} position={[Math.sin(r) * 0.05, 0, Math.cos(r) * 0.05]} castShadow>
              <boxGeometry args={[0.04, 0.02, 0.14]} />
              <meshStandardMaterial color="#e8c930" />
            </mesh>
          ))}
        </group>
      );
    case "coconut":
      return (
        <mesh position={[0, 0.06, 0]} rotation-x={Math.PI} castShadow>
          <sphereGeometry args={[0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#6d4c2f" roughness={1} side={2} />
        </mesh>
      );
    case "leaf":
      return (
        <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 0.01, 0.42]} />
          <meshStandardMaterial color="#4e8f2f" roughness={0.8} />
        </mesh>
      );
    case "food":
      return (
        <group position={[0, 0.02, 0]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.01, 12]} />
            <meshStandardMaterial color="#cfc6b3" />
          </mesh>
          <mesh position={[0.02, 0.03, 0]} scale={[1, 0.5, 1]} castShadow>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshStandardMaterial color="#f2e2b3" roughness={1} />
          </mesh>
        </group>
      );
  }
}

function LitterPiece({ item, active }: { item: LitterDef; active: boolean }) {
  const y = activeWorld().groundY(item.x, item.z);
  const interactable = useMemo(
    () => ({
      id: `litter-${item.id}`,
      x: item.x,
      y,
      z: item.z,
      radius: 1.6,
      label: `Pick up ${LITTER_TYPES[item.type].name.toLowerCase()}`,
      onInteract: () => pickUp(item.id),
    }),
    [item, y],
  );
  // Litter can only be picked up once Meena has started the mission.
  useInteractable(interactable, active);
  return (
    <group position={[item.x, y, item.z]}>
      {/* Scaled up from real size so it reads from a third-person camera. */}
      <group rotation-y={item.rot} scale={1.7}>
        <LitterModel type={item.type} />
      </group>
      {active && <Diamond x={0} y={0.9} z={0} size={0.12} />}
    </group>
  );
}

/** Litter along the clean-up street; pieces disappear once collected, and for good once it is clean. */
export function Litter() {
  const mission = useAreaMissions((s) => s.missions.cleanup);
  const collected = useCleanup((s) => s.collected);
  const status = useProgress((s) => (mission ? s.missions[mission.def.id] : undefined));
  if (!mission || status === "complete") return null;
  const active = status === "active";
  return (
    <>
      {mission.litter.filter((l) => !collected.includes(l.id)).map((l) => (
        <LitterPiece key={l.id} item={l} active={active} />
      ))}
    </>
  );
}
