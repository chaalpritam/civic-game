"use client";

import { useMemo } from "react";
import { CapsuleCollider, CuboidCollider, RigidBody } from "@react-three/rapier";
import type { Spot } from "@civic/shared";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";
import { useNet } from "../net/store";
import { useSharedWorld } from "../net/world";
import { parkDrive, parkKnown, plantStatus, startPlantDrive, treesPlanted, useParkDrive } from "../missions/planting";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { activeWorld } from "../world/active";
import { Beacon, Diamond } from "../world/Markers";

const OUTFIT: Outfit = {
  top: "#f9a825",
  bottom: "#3e2723",
  skin: "#a8724f",
  hair: "#1b1410",
  shoes: "#3e2723",
  hairStyle: "wavy",
};
const IDLE: AnimState = { speed: 0, grounded: true, action: "idle" };
const TITLE = "Kavya · Park committee";

function talk() {
  const drive = parkDrive();
  if (!drive) return;
  const ui = useGame.getState();
  const status = plantStatus();
  const total = drive.spots.length;
  const planted = treesPlanted();
  const left = total - planted;
  const others = Object.keys(useNet.getState().players).length;

  if (!parkKnown()) {
    ui.openDialog({
      title: TITLE,
      body: [
        `Hello! We're planting saplings in ${drive.park}, together with everyone around here.`,
        "You'll need a connection to the game server to plant with us. Come back when you're online!",
      ],
    });
    return;
  }
  if (status === "available" && left > 0) {
    ui.openDialog({
      title: TITLE,
      body: [
        "Hello! The committee got saplings from the nursery: neem, pongamia, a few gulmohars. The beds are dug and waiting.",
        `${left} of ${total} beds in ${drive.park} still need a sapling. Stand at a bed and press E to plant.`,
        "It's slow work alone and quicker with company, so grab whoever's around!",
      ],
    });
    startPlantDrive();
  } else if (left > 0) {
    ui.openDialog({
      title: TITLE,
      body: [
        `${planted} planted, ${left} to go.`,
        others > 0
          ? `There ${others === 1 ? "is 1 other citizen" : `are ${others} other citizens`} around right now. Plant together and it goes faster.`
          : "Nobody else is around right now, but you can manage alone. Every sapling counts.",
      ],
    });
  } else {
    if (status !== "complete") useProgress.getState().setMission(drive.def.id, "complete");
    ui.openDialog({
      title: TITLE,
      body: [`Every bed is planted! Come back in a few minutes and see how they've grown. ${drive.park} will have real shade one day.`],
    });
  }
}

/** The park committee volunteer who runs the planting drive, with a crate of saplings. */
export function Kavya() {
  const drive = useParkDrive((s) => s.drive);
  return drive ? <KavyaAt host={drive.host} id={drive.def.id} total={drive.spots.length} /> : null;
}

function KavyaAt({ host, id, total }: { host: Spot; id: string; total: number }) {
  const status = useProgress((s) => s.missions[id] ?? "available");
  const done = useSharedWorld((s) => treesPlanted(s) >= total);
  const base = activeWorld().groundY(host.x, host.z);
  const item = useMemo(
    () => ({ id: "kavya", x: host.x, y: base + 1, z: host.z, radius: 2.4, label: "Talk to Kavya", onInteract: talk }),
    [host, base],
  );
  useInteractable(item);

  return (
    <group position={[host.x, base, host.z]} rotation-y={host.rot}>
      <CharacterModel anim={() => IDLE} outfit={OUTFIT} />
      {/* Crate of saplings */}
      <group position={[0.9, 0, -0.6]}>
        <mesh position={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.8, 0.44, 0.55]} />
          <meshStandardMaterial color="#a1887f" />
        </mesh>
        {[-0.22, 0, 0.22].map((x) => (
          <mesh key={x} position={[x, 0.62, 0]} castShadow>
            <icosahedronGeometry args={[0.16, 0]} />
            <meshStandardMaterial color="#7cb342" flatShading />
          </mesh>
        ))}
      </group>
      {status === "available" && !done && (
        <>
          <Beacon x={0} y={0} z={0} />
          <Diamond x={0} y={2.35} z={0} size={0.18} />
        </>
      )}
      <RigidBody type="fixed" colliders={false}>
        <CapsuleCollider args={[0.5, 0.3]} position={[0, 0.8, 0]} />
        <CuboidCollider args={[0.4, 0.22, 0.28]} position={[0.9, 0.22, -0.6]} />
      </RigidBody>
    </group>
  );
}
