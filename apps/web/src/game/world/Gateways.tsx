"use client";

import { useMemo } from "react";
import { CylinderCollider, RigidBody } from "@react-three/rapier";
import { DoubleSide } from "three";
import { ERI_KARAI, NEIGHBOURHOOD } from "@civic/shared";
import { BOUNDARY_X, CITY, roadZs } from "./layout";
import { gatewayTexture } from "./textures";

const BASE = CITY.curb;
const HALF_ROAD = CITY.road / 2;
/** Just inside Eri Karai, east of Nehru Street. */
const X = BOUNDARY_X + HALF_ROAD + 1.4;
const SPAN = CITY.road + 1.2;
const HEIGHT = 6.2;

/**
 * Welcome arches over each east–west street where it crosses into Eri Karai.
 * Visitors from Thiru Nagar read "Eri Karai"; the other face says goodbye.
 */
export function Gateways() {
  const toEri = useMemo(() => gatewayTexture(ERI_KARAI, "Welcome · வருக"), []);
  const toThiru = useMemo(() => gatewayTexture(NEIGHBOURHOOD, `Leaving ${ERI_KARAI} · Come again`), []);

  return (
    <group>
      {roadZs.map((z) => (
        <group key={z} position={[X, BASE, z]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[0, HEIGHT / 2, (s * SPAN) / 2]} castShadow>
              <boxGeometry args={[0.6, HEIGHT, 0.6]} />
              <meshStandardMaterial color="#e9d8b4" roughness={0.9} />
            </mesh>
          ))}
          {/* Beam and boards */}
          <mesh position={[0, HEIGHT + 0.3, 0]} castShadow>
            <boxGeometry args={[0.7, 0.6, SPAN + 1.2]} />
            <meshStandardMaterial color="#e9d8b4" roughness={0.9} />
          </mesh>
          <mesh position={[-0.37, HEIGHT - 0.9, 0]} rotation-y={-Math.PI / 2}>
            <planeGeometry args={[7.2, 1.8]} />
            <meshStandardMaterial map={toEri} side={DoubleSide} />
          </mesh>
          <mesh position={[0.37, HEIGHT - 0.9, 0]} rotation-y={Math.PI / 2}>
            <planeGeometry args={[7.2, 1.8]} />
            <meshStandardMaterial map={toThiru} side={DoubleSide} />
          </mesh>
          <RigidBody type="fixed" colliders={false}>
            {[-1, 1].map((s) => (
              <CylinderCollider key={s} args={[HEIGHT / 2, 0.4]} position={[0, HEIGHT / 2, (s * SPAN) / 2]} />
            ))}
          </RigidBody>
        </group>
      ))}
    </group>
  );
}
