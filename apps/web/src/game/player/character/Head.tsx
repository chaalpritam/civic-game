"use client";

import { forwardRef } from "react";
import type { Group } from "three";
import { band, bowl, capsule, dome, material, shade, sphere } from "./parts";
import type { Outfit } from "./types";

/** Head proportions: an egg slightly taller than wide. Centre sits HEAD_CY above the neck joint. */
const HEAD_CY = 0.11;
const R = { x: 0.098, y: 0.118, z: 0.108 };

function Hair({ outfit }: { outfit: Outfit }) {
  const hair = material(outfit.hair, 1);
  const style = outfit.hairStyle ?? "short";
  if (style === "bald") {
    return <mesh geometry={band()} material={hair} position={[0, HEAD_CY, -0.004]} scale={[R.x + 0.005, R.y + 0.005, R.z + 0.004]} />;
  }
  return (
    <group>
      {/* Hair over the crown, tilted back so it covers the back of the head and leaves the forehead */}
      <mesh geometry={dome()} material={hair} position={[0, HEAD_CY + 0.004, -0.008]} rotation-x={-0.42} scale={[R.x + 0.008, R.y + 0.006, R.z + 0.01]} castShadow />
      {style === "bun" && <mesh geometry={sphere()} material={hair} position={[0, HEAD_CY + 0.03, -0.125]} scale={0.052} castShadow />}
      {style === "braid" &&
        [0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} geometry={sphere()} material={hair} position={[0, HEAD_CY - 0.03 - i * 0.075, -0.105 - Math.min(i, 2) * 0.012]} scale={[0.04, 0.045, 0.035]} />
        ))}
      {style === "wavy" && (
        <mesh geometry={capsule(0.1, 0.1)} material={hair} position={[0, HEAD_CY - 0.07, -0.045]} scale={[1.08, 1, 0.75]} castShadow />
      )}
    </group>
  );
}

function FacialHair({ outfit }: { outfit: Outfit }) {
  const hair = material(outfit.hair, 1);
  const kind = outfit.facialHair ?? "none";
  if (kind === "none") return null;
  return (
    <group>
      <mesh geometry={capsule(0.008, 0.04)} material={hair} position={[0, HEAD_CY - 0.047, R.z - 0.004]} rotation-z={Math.PI / 2} />
      {kind === "beard" && (
        <mesh geometry={bowl()} material={hair} position={[0, HEAD_CY - 0.035, 0.012]} scale={[0.094, 0.085, 0.1]} />
      )}
    </group>
  );
}

/**
 * Face and hair. The origin is the top of the neck; the face looks along +z.
 * Rotate the group to nod the head.
 */
export const Head = forwardRef<Group, { outfit: Outfit }>(function Head({ outfit }, ref) {
  const skin = material(outfit.skin, 0.75);
  const dark = material("#1d130e", 0.4);
  const white = material("#f3efe8", 0.4);
  const brow = material(shade(outfit.hair, 0.9), 1);
  const lips = material(shade(outfit.skin, 0.72), 0.7);
  const nose = material(shade(outfit.skin, 0.93), 0.75);

  return (
    <group ref={ref}>
      <mesh geometry={sphere()} material={skin} position={[0, HEAD_CY, 0]} scale={[R.x, R.y, R.z]} castShadow />
      {/* Jaw and chin */}
      <mesh geometry={sphere()} material={skin} position={[0, HEAD_CY - 0.055, 0.03]} scale={[0.064, 0.052, 0.072]} />
      {/* Ears */}
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={sphere()} material={skin} position={[s * R.x, HEAD_CY, -0.005]} scale={[0.012, 0.026, 0.02]} />
      ))}
      {/* Eyes: whites, irises, brows */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.037, HEAD_CY + 0.012, 0]}>
          <mesh geometry={sphere()} material={white} position={[0, 0, 0.1]} scale={[0.017, 0.011, 0.012]} />
          <mesh geometry={sphere()} material={dark} position={[0, 0, 0.109]} scale={[0.008, 0.008, 0.005]} />
          <mesh geometry={capsule(0.005, 0.026)} material={brow} position={[0, 0.026, 0.104]} rotation-z={Math.PI / 2 - s * 0.1} />
        </group>
      ))}
      {/* Nose and mouth */}
      <mesh geometry={sphere()} material={nose} position={[0, HEAD_CY - 0.018, R.z + 0.002]} scale={[0.013, 0.024, 0.016]} />
      <mesh geometry={capsule(0.006, 0.026)} material={lips} position={[0, HEAD_CY - 0.062, 0.101]} rotation-z={Math.PI / 2} />
      <Hair outfit={outfit} />
      <FacialHair outfit={outfit} />
    </group>
  );
});
