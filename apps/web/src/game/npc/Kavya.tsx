"use client";

import { useMemo } from "react";
import { CapsuleCollider, CuboidCollider, RigidBody } from "@react-three/rapier";
import { TREE_SPOTS } from "@civic/shared";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";
import { useNet } from "../net/store";
import { sharedProgress, useSharedWorld } from "../net/world";
import { KAVYA, PLANT_ID, plantStatus, startPlantDrive } from "../missions/planting";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { Beacon, Diamond } from "../world/Markers";
import { CITY } from "../world/layout";

const BASE = CITY.curb;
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
  const ui = useGame.getState();
  const status = plantStatus();
  const planted = sharedProgress(useSharedWorld.getState()).treesPlanted;
  const left = TREE_SPOTS.length - planted;
  const others = Object.keys(useNet.getState().players).length;

  if (status === "available" && left > 0) {
    ui.openDialog({
      title: TITLE,
      body: [
        "Hello! The committee got saplings from the nursery: neem, pongamia, a few gulmohars. The beds are dug and waiting.",
        `${left} of ${TREE_SPOTS.length} beds still need a sapling. Stand at a bed and press E to plant.`,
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
          ? `There ${others === 1 ? "is 1 other citizen" : `are ${others} other citizens`} in Thiru Nagar right now. Plant together and it goes faster.`
          : "Nobody else is around right now, but you can manage alone. Every sapling counts.",
      ],
    });
  } else {
    if (status !== "complete") useProgress.getState().setMission(PLANT_ID, "complete");
    ui.openDialog({
      title: TITLE,
      body: ["Every bed is planted! Come back in a few minutes and see how they've grown. This park will have real shade one day."],
    });
  }
}

/** The park committee volunteer who runs the planting drive, with a crate of saplings. */
export function Kavya() {
  const status = useProgress((s) => s.missions[PLANT_ID] ?? "available");
  const done = useSharedWorld((s) => sharedProgress(s).treesPlanted >= TREE_SPOTS.length);
  const item = useMemo(
    () => ({ id: "kavya", x: KAVYA.x, y: BASE + 1, z: KAVYA.z, radius: 2.4, label: "Talk to Kavya", onInteract: talk }),
    [],
  );
  useInteractable(item);

  return (
    <group position={[KAVYA.x, BASE, KAVYA.z]}>
      <group rotation-y={KAVYA.rot}>
        <CharacterModel anim={() => IDLE} outfit={OUTFIT} />
      </group>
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
