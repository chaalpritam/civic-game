"use client";

import { useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import { MeshStandardMaterial } from "three";
import { useInteractable } from "../core/interactions";
import { useGame } from "../core/store";
import { CITY, NOTICE_BOARD } from "./layout";
import { noticeBoardTexture } from "./textures";

const BASE = CITY.curb;

/** The first interactable object: the residents' association notice board. */
export function NoticeBoard() {
  const { x, z } = NOTICE_BOARD;

  const materials = useMemo(() => {
    const frame = new MeshStandardMaterial({ color: "#6b4a2f", roughness: 0.8 });
    const face = new MeshStandardMaterial({ map: noticeBoardTexture(), roughness: 0.7 });
    // Box face order: +x, -x, +y, -y, +z (front, facing the road), -z.
    return [frame, frame, frame, frame, face, frame];
  }, []);

  const item = useMemo(
    () => ({
      id: "notice-board",
      x,
      y: BASE + 1.5,
      z,
      radius: 2.6,
      label: "Read notice board",
      onInteract: () =>
        useGame.getState().openDialog({
          title: "Thiru Nagar Notice Board",
          body: [
            "Vanakkam! Welcome to Thiru Nagar.",
            "Clean-up drive on Bharathi Street today. Volunteers wanted: litter has been piling up near the park. Meena is waiting by the bins, just along the footpath.",
            "Remember: the green bin is for wet waste and the blue bin is for dry waste.",
            "Saplings are coming for the park. Ask at the community stage.",
          ],
        }),
    }),
    [x, z],
  );
  useInteractable(item);

  return (
    <group position={[x, BASE, z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.05, 1.1, 0]} castShadow>
          <boxGeometry args={[0.1, 2.2, 0.1]} />
          <meshStandardMaterial color="#4a3423" />
        </mesh>
      ))}
      <mesh position={[0, 1.55, 0]} material={materials} castShadow>
        <boxGeometry args={[2.1, 1.25, 0.08]} />
      </mesh>
      <mesh position={[0, 2.32, 0.05]} rotation-x={0.35} castShadow>
        <boxGeometry args={[2.4, 0.06, 0.55]} />
        <meshStandardMaterial color="#8c2f1b" />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1.15, 1.2, 0.12]} position={[0, 1.2, 0]} />
      </RigidBody>
    </group>
  );
}
