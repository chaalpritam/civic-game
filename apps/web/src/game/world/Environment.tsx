"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, Color, type DirectionalLight, type Object3D } from "three";
import { runtime } from "../core/runtime";

const HORIZON = "#d7e4ea";
const ZENITH = "#5ea8e0";
const SUN_OFFSET = { x: 38, y: 60, z: 24 };

/** Gradient sky dome that blends into the fog at the horizon. */
function SkyDome() {
  const uniforms = useMemo(
    () => ({ top: { value: new Color(ZENITH) }, bottom: { value: new Color(HORIZON) } }),
    [],
  );
  return (
    <mesh scale={500} renderOrder={-1}>
      <sphereGeometry args={[1, 32, 16]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={`varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
        fragmentShader={`uniform vec3 top; uniform vec3 bottom; varying vec3 vDir;
          void main(){ float h = clamp(vDir.y * 1.6, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)), 1.0);
          #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

/** Sun whose shadow frustum follows the player, snapped to whole metres to avoid shimmer. */
function Sun() {
  const light = useRef<DirectionalLight>(null);
  const target = useRef<Object3D>(null);
  useFrame(() => {
    const l = light.current;
    const t = target.current;
    if (!l || !t) return;
    const p = runtime.player.position;
    const x = Math.round(p.x);
    const z = Math.round(p.z);
    t.position.set(x, 0, z);
    l.position.set(x + SUN_OFFSET.x, SUN_OFFSET.y, z + SUN_OFFSET.z);
    l.target = t;
  });
  return (
    <>
      <object3D ref={target} />
      <directionalLight
        ref={light}
        castShadow
        intensity={2.6}
        color="#fff0d4"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={1}
        shadow-camera-far={180}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
    </>
  );
}

export function Environment() {
  return (
    <>
      <color attach="background" args={[HORIZON]} />
      <fog attach="fog" args={[HORIZON, 70, 230]} />
      <SkyDome />
      <hemisphereLight args={["#e3f1ff", "#b49c7a", 1.15]} />
      <Sun />
    </>
  );
}
