"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CuboidCollider, RigidBody, type RapierRigidBody } from "@react-three/rapier";
import { Quaternion, Vector3 } from "three";
import { runtime } from "../core/runtime";
import { AutoRickshaw, Car } from "../world/Props";
import { PITCH, blockCenter, CITY } from "../world/layout";
import { blockLoop, type LaneLoop } from "./lanes";

/**
 * Ambient traffic in Eri Karai: autos and cars circling the market and the
 * lake. They are kinematic, so they push nothing around, and they brake for
 * anyone in the road ahead of them (the player, people being helped across)
 * and for the vehicle in front.
 */

/** Other people in the road the traffic should stop for, keyed by id. */
export const roadUsers = new Map<string, { x: number; z: number }>();

const LANE_HALF = PITCH / 2 - CITY.road / 4; // 22.5: the lane nearest the block
const CORNER_R = 5;
const LOOKAHEAD = 8.5;
const LANE_WIDTH = 2.2;
const FOLLOW_GAP = 7.5;
const BRAKE = 9;
const ACCEL = 2.5;

interface VehicleDef {
  kind: "auto" | "car";
  color: string;
  speed: number;
  /** Starting distance along the loop, as a fraction of it. */
  at: number;
}

const LOOPS: { loop: LaneLoop; vehicles: VehicleDef[] }[] = [
  {
    loop: blockLoop("market", blockCenter(3), blockCenter(1), LANE_HALF, CORNER_R),
    vehicles: [
      { kind: "auto", color: "#f5c518", speed: 6, at: 0.05 },
      { kind: "car", color: "#c0392b", speed: 7.5, at: 0.4 },
      { kind: "auto", color: "#2e7d32", speed: 6, at: 0.72 },
    ],
  },
  {
    loop: blockLoop("lake", blockCenter(4), blockCenter(1), LANE_HALF, CORNER_R),
    vehicles: [
      { kind: "car", color: "#2e86de", speed: 7.5, at: 0.15 },
      { kind: "auto", color: "#f5c518", speed: 6, at: 0.45 },
      { kind: "car", color: "#ecf0f1", speed: 7.5, at: 0.8 },
    ],
  },
];

const q = new Quaternion();
const up = new Vector3(0, 1, 0);

function blockedByPeople(x: number, z: number, rot: number) {
  const sx = Math.sin(rot);
  const cz = Math.cos(rot);
  const check = (p: { x: number; z: number }) => {
    const dx = p.x - x;
    const dz = p.z - z;
    const ahead = dx * sx + dz * cz;
    const side = Math.abs(dx * cz - dz * sx);
    return ahead > 0 && ahead < LOOKAHEAD && side < LANE_WIDTH;
  };
  if (check(runtime.player.position)) return true;
  for (const p of roadUsers.values()) if (check(p)) return true;
  return false;
}

function LoopTraffic({ loop, vehicles }: { loop: LaneLoop; vehicles: VehicleDef[] }) {
  const bodies = useRef<(RapierRigidBody | null)[]>([]);
  const state = useRef(vehicles.map((v) => ({ s: v.at * loop.length, speed: 0 })));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const st = state.current;
    st.forEach((v, i) => {
      const p = loop.at(v.s);
      // Distance to the next vehicle ahead on this loop.
      let gap = Infinity;
      st.forEach((o, j) => {
        if (j === i) return;
        const d = (((o.s - v.s) % loop.length) + loop.length) % loop.length;
        gap = Math.min(gap, d);
      });
      const stop = gap < FOLLOW_GAP || blockedByPeople(p.x, p.z, p.rot);
      const target = stop ? 0 : vehicles[i].speed;
      v.speed = target < v.speed ? Math.max(target, v.speed - BRAKE * dt) : Math.min(target, v.speed + ACCEL * dt);
      v.s += v.speed * dt;

      const next = loop.at(v.s);
      const b = bodies.current[i];
      if (b) {
        b.setNextKinematicTranslation({ x: next.x, y: 0, z: next.z });
        b.setNextKinematicRotation(q.setFromAxisAngle(up, next.rot));
      }
    });
  });

  return (
    <>
      {vehicles.map((v, i) => {
        const p = loop.at(v.at * loop.length);
        const size: [number, number, number] = v.kind === "auto" ? [0.72, 0.9, 1.4] : [0.92, 0.75, 2.08];
        return (
          <RigidBody
            key={i}
            ref={(b) => {
              bodies.current[i] = b;
            }}
            type="kinematicPosition"
            colliders={false}
            position={[p.x, 0, p.z]}
            rotation={[0, p.rot, 0]}
          >
            {v.kind === "auto" ? <AutoRickshaw color={v.color} /> : <Car color={v.color} />}
            <CuboidCollider args={size} position={[0, size[1], 0]} />
          </RigidBody>
        );
      })}
    </>
  );
}

export function Traffic() {
  return (
    <>
      {LOOPS.map(({ loop, vehicles }) => (
        <LoopTraffic key={loop.id} loop={loop} vehicles={vehicles} />
      ))}
    </>
  );
}
