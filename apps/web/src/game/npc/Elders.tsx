"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { elderPosition, elderPrompt, talkToElder, updateCrossings, useCrossings, type Elder } from "../missions/crossings";
import { useAreaMissions } from "../missions/area";
import { InstancedParts, type Part } from "../world/Instanced";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { Beacon, Diamond } from "../world/Markers";
import { activeWorld } from "../world/active";

const OUTFITS: Record<Elder["style"], Outfit> = {
  saree: { top: "#6a1b9a", bottom: "#000", skirt: "#6a1b9a", drape: "#f9a825", skin: "#8d5a3b", hair: "#cfcfcf", shoes: "#4e342e", hairStyle: "bun", height: 0.93 },
  veshti: { top: "#f5f5f5", bottom: "#f4f1e8", skirt: "#f4f1e8", skin: "#a8724f", hair: "#d6d6d6", shoes: "#3e2723", hairStyle: "bald", facialHair: "moustache", build: "slim", height: 0.96 },
};

function ElderNpc({ elder, done }: { elder: Elder; done: boolean }) {
  const root = useRef<Group>(null);
  const model = useRef<Group>(null);
  const anim = useRef<AnimState>({ speed: 0, grounded: true, action: "idle" });
  const last = useRef({ x: elder.start.x, z: elder.start.z });
  const helped = useCrossings((s) => s.helped.includes(elder.id));
  const following = useCrossings((s) => s.following === elder.id);

  // The prompt follows the elder while they walk.
  const item = useMemo(
    () => ({
      id: `elder-${elder.id}`,
      get x() {
        return elderPosition(elder).x;
      },
      get z() {
        return elderPosition(elder).z;
      },
      y: activeWorld().groundY(elder.start.x, elder.start.z) + 1,
      radius: 2.2,
      label: () => elderPrompt(elder),
      onInteract: () => talkToElder(elder),
    }),
    [elder],
  );
  useInteractable(item, !following);

  useFrame((_, delta) => {
    const pos = elderPosition(elder);
    const dt = Math.max(delta, 1e-3);
    const moved = Math.hypot(pos.x - last.current.x, pos.z - last.current.z);
    anim.current.speed = Math.min(moved / dt, 2);
    anim.current.action = moved > 0.002 ? "walk" : "idle";
    if (moved > 0.002 && model.current) model.current.rotation.y = Math.atan2(pos.x - last.current.x, pos.z - last.current.z);
    last.current = { x: pos.x, z: pos.z };
    root.current?.position.set(pos.x, activeWorld().groundY(pos.x, pos.z), pos.z);
  });

  const offering = !helped && !following && !done;
  return (
    <group ref={root} position={[elder.start.x, activeWorld().groundY(elder.start.x, elder.start.z), elder.start.z]}>
      <group ref={model} rotation-y={Math.atan2(elder.dest.x - elder.start.x, elder.dest.z - elder.start.z)}>
        <CharacterModel anim={() => anim.current} outfit={OUTFITS[elder.style]} />
        {/* Walking stick */}
        <mesh position={[-0.36, 0.5, 0.18]} rotation-x={0.12}>
          <cylinderGeometry args={[0.022, 0.022, 1.0, 6]} />
          <meshStandardMaterial color="#5d4037" />
        </mesh>
      </group>
      {offering && (
        <>
          <Beacon x={0} y={0} z={0} color="#7dd3fc" />
          <Diamond x={0} y={2.35} z={0} size={0.16} />
        </>
      )}
    </group>
  );
}

/** Zebra stripes across the road at each crossing the mission uses, mapped or not. */
function Zebras({ crossings }: { crossings: { x: number; z: number; rot: number; width: number }[] }) {
  const stripes = useMemo(() => {
    const parts: Part[] = [];
    for (const k of crossings) {
      // rot turns local x along the road: stripes are long that way, and step across it (local z).
      const ax = Math.sin(k.rot);
      const az = Math.cos(k.rot);
      for (let o = -k.width / 2 + 0.5; o <= k.width / 2 - 0.4; o += 1) {
        parts.push({ p: [k.x + ax * o, 0.046, k.z + az * o], r: [0, k.rot, 0], s: [3, 0.01, 0.5] });
      }
    }
    return parts;
  }, [crossings]);
  return (
    <InstancedParts parts={stripes} castShadow={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#f4f4f0" roughness={0.8} polygonOffset polygonOffsetFactor={-8} polygonOffsetUnits={-32} />
    </InstancedParts>
  );
}

/** Elderly residents waiting at the crossings; drives whoever is following the player. */
export function Elders() {
  const mission = useAreaMissions((s) => s.missions.crossings);
  const done = useProgress((s) => (mission ? s.missions[mission.def.id] === "complete" : false));
  useFrame((_, delta) => updateCrossings(Math.min(delta, 0.1)));
  if (!mission) return null;
  return (
    <>
      <Zebras crossings={mission.crossings} />
      {mission.elders.map((e) => (
        <ElderNpc key={e.id} elder={e} done={done} />
      ))}
    </>
  );
}
