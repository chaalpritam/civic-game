"use client";

/** Placeholder scene: proves the canvas, lighting and render loop work. */
export function Scene() {
  return (
    <>
      <color attach="background" args={["#d7e4ea"]} />
      <hemisphereLight args={["#e3f1ff", "#b49c7a", 1.2]} />
      <directionalLight position={[5, 10, 4]} intensity={2} />
      <mesh position={[0, 1, 0]} rotation={[0.4, 0.6, 0]}>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color="#f3c34b" />
      </mesh>
    </>
  );
}
