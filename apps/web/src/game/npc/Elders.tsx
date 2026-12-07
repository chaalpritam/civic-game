"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { ELDERS, elderPosition, elderPrompt, talkToElder, updateCrossings, useCrossings, type Elder } from "../missions/crossings";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { Beacon, Diamond } from "../world/Markers";
import { CITY, groundY } from "../world/layout";

const OUTFITS: Record<Elder["style"], Outfit> = {
  saree: { top: "#6a1b9a", bottom: "#000", skirt: "#6a1b9a", drape: "#f9a825", skin: "#8d5a3b", hair: "#cfcfcf", shoes: "#4e342e", hairStyle: "bun", height: 0.93 },
  veshti: { top: "#f5f5f5", bottom: "#f4f1e8", skirt: "#f4f1e8", skin: "#a8724f", hair: "#d6d6d6", shoes: "#3e2723", hairStyle: "bald", facialHair: "moustache", build: "slim", height: 0.96 },
};

function ElderNpc({ elder }: { elder: Elder }) {
  const root = useRef<Group>(null);
  const model = useRef<Group>(null);
  const anim = useRef<AnimState>({ speed: 0, grounded: true, action: "idle" });
  const last = useRef({ x: elder.start.x, z: elder.start.z });
  const helped = useCrossings((s) => s.helped.includes(elder.id));
  const following = useCrossings((s) => s.following === elder.id);
  const done = useProgress((s) => s.world.crossingsDone);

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
      y: CITY.curb + 1,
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
    root.current?.position.set(pos.x, groundY(pos.x, pos.z), pos.z);
  });

  const offering = !helped && !following && !done;
  return (
    <group ref={root} position={[elder.start.x, CITY.curb, elder.start.z]}>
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

/** Elderly residents waiting to cross by the lake; drives whoever is following the player. */
export function Elders() {
  useFrame((_, delta) => updateCrossings(Math.min(delta, 0.1)));
  return (
    <>
      {ELDERS.map((e) => (
        <ElderNpc key={e.id} elder={e} />
      ))}
    </>
  );
}
