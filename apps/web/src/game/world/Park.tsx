"use client";

import { CuboidCollider, CylinderCollider, RigidBody } from "@react-three/rapier";
import { CITY, INNER, PARK } from "./layout";

const BASE = CITY.curb;
const H = INNER / 2; // 17
const PATH = "#d9cfbd";
const HEDGE = "#3f7f3a";

/** Hedge segments with openings at the four path entrances. */
const hedges: { x: number; z: number; w: number; d: number }[] = [];
for (const s of [-1, 1]) {
  const len = H - 1.6;
  const mid = 1.6 + len / 2;
  hedges.push({ x: -mid, z: s * (H - 0.4), w: len, d: 0.7 }, { x: mid, z: s * (H - 0.4), w: len, d: 0.7 });
  hedges.push({ x: s * (H - 0.4), z: -mid, w: 0.7, d: len }, { x: s * (H - 0.4), z: mid, w: 0.7, d: len });
}

const STEP_H = 0.3;
const RAMP_RUN = 4.5;

export function Park() {
  const { stage, swings, slide } = PARK;
  const stageTop = BASE + stage.h;
  const rampAngle = Math.atan2(stage.h, RAMP_RUN);
  const rampLen = Math.hypot(stage.h, RAMP_RUN);
  // Ramp descends from the stage's east edge toward +x.
  const rampTopMid: [number, number] = [stage.x + stage.w / 2 + RAMP_RUN / 2, BASE + stage.h / 2];
  const rampCenter: [number, number, number] = [
    rampTopMid[0] - Math.sin(rampAngle) * 0.15,
    rampTopMid[1] - Math.cos(rampAngle) * 0.15,
    stage.z,
  ];

  const steps = [0, 1, 2, 3].map((i) => {
    const h = (i + 1) * STEP_H;
    const depth = 0.55;
    // Lowest step is outermost (north of the stage).
    const z = stage.z - stage.d / 2 - (3 - i) * depth - depth / 2;
    return { h, z, depth };
  });

  return (
    <group>
      {/* Paths: a cross and a central plaza */}
      <mesh position={[0, BASE + 0.012, 0]} receiveShadow>
        <boxGeometry args={[2.6, 0.012, INNER]} />
        <meshStandardMaterial color={PATH} roughness={0.95} />
      </mesh>
      <mesh position={[0, BASE + 0.012, 0]} receiveShadow>
        <boxGeometry args={[INNER, 0.012, 2.6]} />
        <meshStandardMaterial color={PATH} roughness={0.95} />
      </mesh>
      <mesh position={[0, BASE + 0.016, 0]} receiveShadow>
        <cylinderGeometry args={[4, 4, 0.012, 40]} />
        <meshStandardMaterial color="#e2d8c6" roughness={0.95} />
      </mesh>

      {hedges.map((h, i) => (
        <mesh key={i} position={[h.x, BASE + 0.4, h.z]} castShadow receiveShadow>
          <boxGeometry args={[h.w, 0.8, h.d]} />
          <meshStandardMaterial color={HEDGE} roughness={1} />
        </mesh>
      ))}

      {/* Community stage: platform, ramp and steps */}
      <mesh position={[stage.x, BASE + stage.h / 2, stage.z]} castShadow receiveShadow>
        <boxGeometry args={[stage.w, stage.h, stage.d]} />
        <meshStandardMaterial color="#b4553b" roughness={0.9} />
      </mesh>
      <mesh position={[stage.x, stageTop + 0.02, stage.z]} receiveShadow>
        <boxGeometry args={[stage.w - 0.2, 0.04, stage.d - 0.2]} />
        <meshStandardMaterial color="#d8b07a" roughness={0.8} />
      </mesh>
      <mesh position={rampCenter} rotation-z={-rampAngle} castShadow receiveShadow>
        <boxGeometry args={[rampLen, 0.3, 2.6]} />
        <meshStandardMaterial color="#9a9187" roughness={0.9} />
      </mesh>
      {steps.map((s, i) => (
        <mesh key={i} position={[stage.x, BASE + s.h / 2, s.z]} castShadow receiveShadow>
          <boxGeometry args={[3, s.h, s.depth]} />
          <meshStandardMaterial color="#a39a8f" roughness={0.9} />
        </mesh>
      ))}
      {/* Backdrop banner */}
      <group position={[stage.x - stage.w / 2 + 0.2, stageTop, stage.z]}>
        {[-2.2, 2.2].map((z) => (
          <mesh key={z} position={[0, 1.4, z]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 2.8, 8]} />
            <meshStandardMaterial color="#555" metalness={0.5} />
          </mesh>
        ))}
        <mesh position={[0.05, 2.1, 0]} castShadow>
          <boxGeometry args={[0.06, 1.3, 4.6]} />
          <meshStandardMaterial color="#f4a259" roughness={0.8} />
        </mesh>
      </group>

      {/* Playground: swing set */}
      <group position={[swings.x, BASE, swings.z]}>
        {[-2, 2].map((x) =>
          [-0.7, 0.7].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 1.25, z * 0.6]} rotation-x={z > 0 ? -0.35 : 0.35} castShadow>
              <cylinderGeometry args={[0.06, 0.06, 2.65, 8]} />
              <meshStandardMaterial color="#e63946" metalness={0.3} />
            </mesh>
          )),
        )}
        <mesh position={[0, 2.5, 0]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 4.1, 8]} />
          <meshStandardMaterial color="#e63946" metalness={0.3} />
        </mesh>
        {[-0.9, 0.9].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            {[-0.22, 0.22].map((ox) => (
              <mesh key={ox} position={[ox, 1.5, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 2, 4]} />
                <meshStandardMaterial color="#333" />
              </mesh>
            ))}
            <mesh position={[0, 0.5, 0]} castShadow>
              <boxGeometry args={[0.55, 0.05, 0.25]} />
              <meshStandardMaterial color="#1d3557" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Playground: slide */}
      <group position={[slide.x, BASE, slide.z]}>
        <mesh position={[0, 0.9, -1.3]} castShadow>
          <boxGeometry args={[0.8, 1.8, 0.6]} />
          <meshStandardMaterial color="#ffb703" />
        </mesh>
        <mesh position={[0, 0.95, 0.3]} rotation-x={0.62} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.06, 3.2]} />
          <meshStandardMaterial color="#219ebc" metalness={0.2} roughness={0.4} />
        </mesh>
      </group>

      {/* Sandpit */}
      <mesh position={[swings.x + 5, BASE + 0.05, swings.z + 5]} receiveShadow>
        <boxGeometry args={[3, 0.1, 3]} />
        <meshStandardMaterial color="#e9d8a6" roughness={1} />
      </mesh>

      <RigidBody type="fixed" colliders={false}>
        {hedges.map((h, i) => (
          <CuboidCollider key={i} args={[h.w / 2, 0.4, h.d / 2]} position={[h.x, BASE + 0.4, h.z]} />
        ))}
        <CuboidCollider args={[stage.w / 2, stage.h / 2, stage.d / 2]} position={[stage.x, BASE + stage.h / 2, stage.z]} />
        <CuboidCollider args={[rampLen / 2, 0.15, 1.3]} position={rampCenter} rotation={[0, 0, -rampAngle]} />
        {steps.map((s, i) => (
          <CuboidCollider key={i} args={[1.5, s.h / 2, s.depth / 2]} position={[stage.x, BASE + s.h / 2, s.z]} />
        ))}
        {[-2, 2].map((x) => (
          <CylinderCollider key={x} args={[1.25, 0.25]} position={[swings.x + x, BASE + 1.25, swings.z]} />
        ))}
        <CuboidCollider args={[0.4, 0.9, 0.3]} position={[slide.x, BASE + 0.9, slide.z - 1.3]} />
      </RigidBody>
    </group>
  );
}
