"use client";

import { useEffect, useMemo } from "react";
import { RigidBody, TrimeshCollider } from "@react-three/rapier";
import { fillStreets, type MapAreaData } from "@civic/shared";
import { windowTexture } from "../world/textures";
import { buildingGeometry } from "./geometry";

/** Walls for collisions: every wall triangle, indexed in order. */
function wallCollider(positions: ArrayLike<number>) {
  const vertices = new Float32Array(positions);
  const indices = new Uint32Array(vertices.length / 3);
  for (let i = 0; i < indices.length; i++) indices[i] = i;
  return { vertices, indices };
}

/**
 * A real place's buildings: those mapped in OpenStreetMap, plus generated
 * ones on empty street frontage. Walls carry a window every 3 m per floor,
 * tinted per building; one triangle-mesh collider keeps the player out.
 */
export function RealBuildings({ area }: { area: MapAreaData }) {
  const { walls, roofs, collider } = useMemo(() => {
    const all = [...area.buildings, ...fillStreets(area)];
    const g = buildingGeometry(all);
    return { ...g, collider: wallCollider(g.walls.getAttribute("position").array) };
  }, [area]);

  useEffect(
    () => () => {
      walls.dispose();
      roofs.dispose();
    },
    [walls, roofs],
  );

  const windows = useMemo(() => windowTexture(), []);

  return (
    <group>
      <mesh geometry={walls} castShadow receiveShadow>
        <meshStandardMaterial map={windows} vertexColors roughness={0.85} />
      </mesh>
      <mesh geometry={roofs} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      {collider.indices.length > 0 && (
        <RigidBody type="fixed" colliders={false}>
          <TrimeshCollider args={[collider.vertices, collider.indices]} />
        </RigidBody>
      )}
    </group>
  );
}
