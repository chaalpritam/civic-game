"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, type Group } from "three";
import { runtime, type PlayerAction } from "../core/runtime";

export interface AnimState {
  speed: number;
  grounded: boolean;
  action: PlayerAction;
}

export interface Outfit {
  top: string;
  bottom: string;
  skin: string;
  hair: string;
  shoes: string;
  /** Ankle-length lower garment: a saree, or a veshti/lungi. */
  skirt?: string;
  /** Saree pallu draped diagonally across the torso. */
  drape?: string;
  bun?: boolean;
}

const DEFAULT_OUTFIT: Outfit = {
  top: "#1f8a8a",
  bottom: "#efe6d2",
  skin: "#a8724f",
  hair: "#1b1410",
  shoes: "#3b2a20",
};

const localAnim = (): AnimState => runtime.player;
/** How far the body rises to sit on a bicycle saddle. */
const RIDE_SEAT_RAISE = 0.28;

/**
 * Low-poly humanoid animated procedurally: idle, walk, run, jump/fall and
 * interact poses blend from the animation state. Feet sit at y = 0, facing +z.
 * `anim` lets the same model render remote players later.
 */
export function CharacterModel({ anim = localAnim, outfit = DEFAULT_OUTFIT }: { anim?: () => AnimState; outfit?: Outfit }) {
  const root = useRef<Group>(null);
  const torso = useRef<Group>(null);
  const head = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const legL = useRef<Group>(null);
  const legR = useRef<Group>(null);
  const phase = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const a = anim();
    const t = state.clock.elapsedTime;
    // Full stride from 2 m/s, so strolling pedestrians still swing their limbs.
    const move = MathUtils.clamp(a.speed / 2, 0, 1);
    const run = MathUtils.clamp((a.speed - 3.8) / 3.8, 0, 1);
    if (a.grounded) phase.current += dt * (4 + a.speed * 1.35) * (move > 0.05 ? 1 : 0);

    const swing = Math.sin(phase.current) * move * (0.6 + 0.35 * run);
    let legLx = swing;
    let legRx = -swing;
    let armLx = -swing * 0.85;
    let armRx = swing * 0.85;
    let armLz = 0.06;
    let armRz = -0.06;
    let lean = run * 0.2;
    let bob = Math.abs(Math.cos(phase.current)) * 0.07 * move;
    let headX = 0;

    if (move < 0.1) {
      // Idle: breathing and a slight arm sway.
      const breathe = Math.sin(t * 1.8);
      bob = breathe * 0.008;
      armLz = 0.08 + breathe * 0.02;
      armRz = -0.08 - breathe * 0.02;
      headX = Math.sin(t * 0.6) * 0.04;
    }

    if (!a.grounded) {
      const rising = a.action === "jump";
      legLx = -0.7;
      legRx = rising ? 0.25 : 0.1;
      armLx = -0.5;
      armRx = -0.5;
      armLz = 0.55;
      armRz = -0.55;
      lean = 0.05;
      bob = 0;
    }

    if (a.action === "ride") {
      // Seated on a bicycle: thighs forward, pedalling with the wheels, hands on the bars.
      phase.current += dt * a.speed * 2.2;
      const crank = Math.sin(phase.current) * 0.42;
      legLx = -1.05 + crank;
      legRx = -1.05 - crank;
      armLx = -1.05;
      armRx = -1.05;
      armLz = 0.08;
      armRz = -0.08;
      lean = 0.32;
      headX = -0.2;
      bob = RIDE_SEAT_RAISE;
    }

    if (a.action === "interact") {
      armRx = -1.45 + Math.sin(t * 9) * 0.12;
      armRz = -0.1;
      armLx = -0.2;
      lean = 0.12;
      headX = 0.15;
    }

    const k = 1 - Math.exp(-16 * dt);
    const damp = (cur: number, target: number) => cur + (target - cur) * k;
    if (legL.current) legL.current.rotation.x = damp(legL.current.rotation.x, legLx);
    if (legR.current) legR.current.rotation.x = damp(legR.current.rotation.x, legRx);
    if (armL.current) {
      armL.current.rotation.x = damp(armL.current.rotation.x, armLx);
      armL.current.rotation.z = damp(armL.current.rotation.z, armLz);
    }
    if (armR.current) {
      armR.current.rotation.x = damp(armR.current.rotation.x, armRx);
      armR.current.rotation.z = damp(armR.current.rotation.z, armRz);
    }
    if (torso.current) torso.current.rotation.x = damp(torso.current.rotation.x, lean);
    if (head.current) head.current.rotation.x = damp(head.current.rotation.x, headX);
    if (root.current) root.current.position.y = damp(root.current.position.y, bob);
  });

  return (
    <group ref={root}>
      {[
        { ref: legL, x: 0.11 },
        { ref: legR, x: -0.11 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0.8, 0]}>
          <mesh position={[0, -0.38, 0]} castShadow>
            <boxGeometry args={[0.17, 0.76, 0.19]} />
            <meshStandardMaterial color={outfit.bottom} roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.76, 0.04]} castShadow>
            <boxGeometry args={[0.18, 0.08, 0.28]} />
            <meshStandardMaterial color={outfit.shoes} roughness={0.8} />
          </mesh>
        </group>
      ))}

      {outfit.skirt && (
        <mesh position={[0, 0.43, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.27, 0.8, 10]} />
          <meshStandardMaterial color={outfit.skirt} roughness={0.85} />
        </mesh>
      )}

      <group ref={torso} position={[0, 0.8, 0]}>
        {/* Kurta: chest and a flared hem over the hips */}
        <mesh position={[0, 0.33, 0]} castShadow>
          <boxGeometry args={[0.44, 0.58, 0.25]} />
          <meshStandardMaterial color={outfit.top} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.0, 0]} castShadow>
          <boxGeometry args={[0.48, 0.24, 0.28]} />
          <meshStandardMaterial color={outfit.top} roughness={0.85} />
        </mesh>
        {outfit.drape && (
          <mesh position={[0, 0.33, 0.01]} rotation-z={0.55} castShadow>
            <boxGeometry args={[0.13, 0.72, 0.27]} />
            <meshStandardMaterial color={outfit.drape} roughness={0.85} />
          </mesh>
        )}
        <group ref={head} position={[0, 0.66, 0]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.24, 0.27, 0.24]} />
            <meshStandardMaterial color={outfit.skin} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.28, -0.02]} castShadow>
            <boxGeometry args={[0.26, 0.07, 0.27]} />
            <meshStandardMaterial color={outfit.hair} roughness={1} />
          </mesh>
          <mesh position={[0, 0.17, -0.12]} castShadow>
            <boxGeometry args={[0.26, 0.2, 0.04]} />
            <meshStandardMaterial color={outfit.hair} roughness={1} />
          </mesh>
          {outfit.bun && (
            <mesh position={[0, 0.2, -0.16]} castShadow>
              <sphereGeometry args={[0.08, 8, 6]} />
              <meshStandardMaterial color={outfit.hair} roughness={1} />
            </mesh>
          )}
          {[-0.055, 0.055].map((x) => (
            <mesh key={x} position={[x, 0.17, 0.121]}>
              <boxGeometry args={[0.035, 0.035, 0.01]} />
              <meshStandardMaterial color="#111" />
            </mesh>
          ))}
          <mesh position={[0, 0.07, 0.121]}>
            <boxGeometry args={[0.08, 0.02, 0.01]} />
            <meshStandardMaterial color="#5e3324" />
          </mesh>
        </group>
        {[
          { ref: armL, x: 0.29 },
          { ref: armR, x: -0.29 },
        ].map(({ ref, x }) => (
          <group key={x} ref={ref} position={[x, 0.58, 0]}>
            <mesh position={[0, -0.18, 0]} castShadow>
              <boxGeometry args={[0.13, 0.36, 0.14]} />
              <meshStandardMaterial color={outfit.top} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.45, 0]} castShadow>
              <boxGeometry args={[0.11, 0.22, 0.12]} />
              <meshStandardMaterial color={outfit.skin} roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
