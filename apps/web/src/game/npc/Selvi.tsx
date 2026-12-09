"use client";

import { useMemo } from "react";
import { CapsuleCollider, CuboidCollider, RigidBody } from "@react-three/rapier";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";
import { footpathMission, footpathStatus, obstructions, startFootpaths, useFootpaths } from "../missions/footpaths";
import { useAreaMissions } from "../missions/area";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { Beacon, Diamond } from "../world/Markers";
import { activeWorld } from "../world/active";

const OUTFIT: Outfit = {
  top: "#d81b60",
  bottom: "#000",
  skirt: "#d81b60",
  drape: "#fbc02d",
  skin: "#8d5a3b",
  hair: "#141010",
  shoes: "#4e342e",
  hairStyle: "bun",
  build: "broad",
  height: 0.95,
};
const IDLE: AnimState = { speed: 0, grounded: true, action: "idle" };
const TITLE = "Selvi · Flower seller";

function talk() {
  const ui = useGame.getState();
  const status = footpathStatus();
  const street = footpathMission()?.street ?? "this street";
  if (status === "available") {
    ui.openDialog({
      title: TITLE,
      body: [
        "Vanakkam! Jasmine, marigold, a garland for the temple?",
        `Look at the footpaths on ${street}. Crates, rubble, scooters parked anyhow. Old people are walking on the road with the buses!`,
        `There are ${obstructions().length} things blocking them. Will you help clear them? Walk up to each one and press E.`,
      ],
    });
    startFootpaths();
  } else if (status === "active") {
    const left = obstructions().length - useFootpaths.getState().cleared.length;
    ui.openDialog({ title: TITLE, body: [`${left} more to go. Check both sides of ${street}.`] });
  } else {
    ui.openDialog({ title: TITLE, body: ["See how people walk on the footpath now? Take a jasmine string, my treat."] });
  }
}

/** Runs a flower stall on the footpath of the street to clear, and gives the footpath mission. */
export function Selvi() {
  const mission = useAreaMissions((s) => s.missions.footpaths);
  return mission ? <SelviAt host={mission.host} id={mission.def.id} /> : null;
}

function SelviAt({ host, id }: { host: { x: number; z: number; rot: number }; id: string }) {
  const status = useProgress((s) => s.missions[id] ?? "available");
  const base = activeWorld().groundY(host.x, host.z);
  const item = useMemo(
    () => ({ id: "selvi", x: host.x, y: base + 1, z: host.z, radius: 2.4, label: "Talk to Selvi", onInteract: talk }),
    [host, base],
  );
  useInteractable(item);
  return (
    <group position={[host.x, base, host.z]} rotation-y={host.rot}>
      <group>
        <CharacterModel anim={() => IDLE} outfit={OUTFIT} />
      </group>
      {/* Flower basket on a stool */}
      <group position={[0.2, 0, 0.9]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.25, 0.25, 0.5, 10]} />
          <meshStandardMaterial color="#795548" />
        </mesh>
        <mesh position={[0, 0.58, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.3, 0.18, 12]} />
          <meshStandardMaterial color="#c8a165" roughness={1} />
        </mesh>
        {[
          ["#fffde7", -0.12],
          ["#ff9800", 0.12],
        ].map(([c, x]) => (
          <mesh key={c as string} position={[x as number, 0.7, 0]}>
            <sphereGeometry args={[0.14, 8, 6]} />
            <meshStandardMaterial color={c as string} roughness={1} />
          </mesh>
        ))}
      </group>
      {status === "available" && (
        <>
          <Beacon x={0} y={0} z={0} />
          <Diamond x={0} y={2.35} z={0} size={0.18} />
        </>
      )}
      <RigidBody type="fixed" colliders={false}>
        <CapsuleCollider args={[0.5, 0.3]} position={[0, 0.8, 0]} />
        <CuboidCollider args={[0.38, 0.35, 0.38]} position={[0.2, 0.35, 0.9]} />
      </RigidBody>
    </group>
  );
}
