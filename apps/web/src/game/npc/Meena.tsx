"use client";

import { useMemo } from "react";
import { CapsuleCollider, RigidBody } from "@react-three/rapier";
import { useInteractable } from "../core/interactions";
import { useProgress } from "../core/progress";
import { useGame } from "../core/store";
import { cleanupMission, cleanupStatus, litter, startCleanup, useCleanup } from "../missions/cleanup";
import { useAreaMissions } from "../missions/area";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { Beacon, Diamond } from "../world/Markers";
import { activeWorld } from "../world/active";

const OUTFIT: Outfit = {
  top: "#2e7d32",
  bottom: "#000",
  skirt: "#f9a825",
  drape: "#2e7d32",
  skin: "#8d5a3b",
  hair: "#141010",
  shoes: "#4e342e",
  hairStyle: "braid",
  build: "slim",
};
const IDLE: AnimState = { speed: 0, grounded: true, action: "idle" };
const TITLE = "Meena · Residents' welfare volunteer";

function talk() {
  const ui = useGame.getState();
  const status = cleanupStatus();
  const street = cleanupMission()?.street ?? "the street";
  if (status === "available") {
    ui.openDialog({
      title: TITLE,
      body: [
        `Vanakkam! ${street} is a mess again: bottles, packets, peels, all of it.`,
        "Can you help? Pick up the litter along the street and sort it at the bins: green for wet waste, blue for dry.",
        "You can carry four things at a time. There's a second pair of bins further along.",
      ],
    });
    startCleanup();
  } else if (status === "active") {
    const { sorted, carried } = useCleanup.getState();
    ui.openDialog({
      title: TITLE,
      body: [
        `${sorted} of ${litter().length} sorted so far. Keep going!`,
        carried.length
          ? "Wet waste is anything that rots: food, peels, leaves, coconut shells. Everything else goes in dry."
          : "Look along both footpaths, and the gutters too.",
      ],
    });
  } else {
    ui.openDialog({
      title: TITLE,
      body: ["Look at the street now! Nandri, thank you. People are already stopping to admire it."],
    });
  }
}

/** The volunteer who gives a place's street clean-up, by the first sorting station. */
export function Meena() {
  const mission = useAreaMissions((s) => s.missions.cleanup);
  return mission ? <MeenaAt host={mission.host} id={mission.def.id} /> : null;
}

function MeenaAt({ host, id }: { host: { x: number; z: number; rot: number }; id: string }) {
  const status = useProgress((s) => s.missions[id] ?? "available");
  const base = activeWorld().groundY(host.x, host.z);
  const item = useMemo(
    () => ({ id: "meena", x: host.x, y: base + 1, z: host.z, radius: 2.4, label: "Talk to Meena", onInteract: talk }),
    [host, base],
  );
  useInteractable(item);

  return (
    <group position={[host.x, base, host.z]}>
      <group rotation-y={host.rot}>
        <CharacterModel anim={() => IDLE} outfit={OUTFIT} />
      </group>
      {status === "available" && (
        <>
          <Beacon x={0} y={0} z={0} />
          <Diamond x={0} y={2.35} z={0} size={0.18} />
        </>
      )}
      <RigidBody type="fixed" colliders={false}>
        <CapsuleCollider args={[0.5, 0.3]} position={[0, 0.8, 0]} />
      </RigidBody>
    </group>
  );
}
