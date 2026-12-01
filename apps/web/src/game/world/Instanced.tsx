"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Color, InstancedMesh, Object3D, type EulerOrder } from "three";

export interface Part {
  p: [number, number, number];
  r?: [number, number, number] | [number, number, number, EulerOrder];
  s?: [number, number, number];
  c?: string;
}

const dummy = new Object3D();
const color = new Color();

/**
 * Static instanced geometry: one draw call for many copies of a mesh.
 * Pass the geometry and material as children. Use a white material colour
 * when parts carry their own `c`.
 */
export function InstancedParts({
  parts,
  children,
  castShadow = true,
  receiveShadow = true,
}: {
  parts: Part[];
  children: ReactNode;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    parts.forEach((part, i) => {
      dummy.position.set(...part.p);
      if (part.r) dummy.rotation.set(part.r[0], part.r[1], part.r[2], part.r[3] ?? "XYZ");
      else dummy.rotation.set(0, 0, 0);
      dummy.scale.set(...(part.s ?? [1, 1, 1]));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (part.c) mesh.setColorAt(i, color.set(part.c));
    });
    mesh.count = parts.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parts]);

  if (parts.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, parts.length]} castShadow={castShadow} receiveShadow={receiveShadow}>
      {children}
    </instancedMesh>
  );
}
