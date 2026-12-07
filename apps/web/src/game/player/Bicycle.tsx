"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

const WHEEL_R = 0.34;
/** Shift a ridden bicycle forward by this much so its saddle is under the rider's hips. */
export const BIKE_OFFSET = 0.2;
const WHEELBASE = 0.52;

/**
 * A low-poly city bicycle facing +z with its wheels on y = 0. `speed` (m/s),
 * read each frame, turns the wheels.
 */
export function Bicycle({ color = "#2e7d32", speed }: { color?: string; speed?: () => number }) {
  const front = useRef<Group>(null);
  const rear = useRef<Group>(null);

  useFrame((_, dt) => {
    const v = speed?.() ?? 0;
    const spin = (v / WHEEL_R) * Math.min(dt, 0.1);
    if (front.current) front.current.rotation.x += spin;
    if (rear.current) rear.current.rotation.x += spin;
  });

  const tube = (from: [number, number, number], to: [number, number, number], r = 0.025, c = color) => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const len = Math.hypot(dx, dy, dz);
    // Cylinders run along y: tilt it about x to point from → to (all tubes lie in the y-z plane).
    return (
      <mesh
        position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]}
        rotation={[Math.atan2(dz, dy), 0, 0]}
        castShadow
      >
        <cylinderGeometry args={[r, r, len, 6]} />
        <meshStandardMaterial color={c} metalness={0.3} roughness={0.5} />
      </mesh>
    );
  };

  const crank: [number, number, number] = [0, 0.32, 0];
  const seat: [number, number, number] = [0, 0.86, -0.18];
  const head: [number, number, number] = [0, 0.88, 0.38];
  const rearAxle: [number, number, number] = [0, WHEEL_R, -WHEELBASE];
  const frontAxle: [number, number, number] = [0, WHEEL_R, WHEELBASE];

  return (
    <group>
      {[
        { ref: rear, z: -WHEELBASE },
        { ref: front, z: WHEELBASE },
      ].map(({ ref, z }) => (
        <group key={z} ref={ref} position={[0, WHEEL_R, z]}>
          <mesh rotation-y={Math.PI / 2} castShadow>
            <torusGeometry args={[WHEEL_R, 0.035, 6, 20]} />
            <meshStandardMaterial color="#1b1b1b" roughness={0.9} />
          </mesh>
          {[0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => (
            <mesh key={a} rotation-x={a}>
              <boxGeometry args={[0.01, WHEEL_R * 2, 0.01]} />
              <meshStandardMaterial color="#9e9e9e" />
            </mesh>
          ))}
        </group>
      ))}
      {tube(crank, seat)}
      {tube(crank, head)}
      {tube(seat, head)}
      {tube(crank, rearAxle)}
      {tube(seat, rearAxle)}
      {tube(head, frontAxle, 0.022)}
      {/* Saddle and handlebar */}
      <mesh position={[0, 0.93, -0.2]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.26]} />
        <meshStandardMaterial color="#3e2723" />
      </mesh>
      <mesh position={[0, 1.02, 0.36]} rotation-z={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.52, 6]} />
        <meshStandardMaterial color="#424242" metalness={0.4} />
      </mesh>
      {tube(head, [0, 1.02, 0.36], 0.02, "#424242")}
      {/* Basket on the front, Chennai style */}
      <mesh position={[0, 0.98, 0.6]} castShadow>
        <boxGeometry args={[0.32, 0.2, 0.24]} />
        <meshStandardMaterial color="#a1887f" roughness={1} />
      </mesh>
    </group>
  );
}
