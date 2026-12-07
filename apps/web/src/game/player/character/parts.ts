import { CapsuleGeometry, Color, LatheGeometry, MeshStandardMaterial, SphereGeometry, Vector2, type BufferGeometry } from "three";

/**
 * Geometry and materials for the sculpted human, created once and shared by
 * every character on screen (the player, other players, NPCs, the crowd).
 */

const geometries = new Map<string, BufferGeometry>();
const materials = new Map<string, MeshStandardMaterial>();

function cached<T extends BufferGeometry>(key: string, make: () => T): T {
  let g = geometries.get(key) as T | undefined;
  if (!g) {
    g = make();
    geometries.set(key, g);
  }
  return g;
}

/** A capsule standing on y: `length` is the straight part between the caps. */
export const capsule = (radius: number, length: number) =>
  cached(`capsule:${radius}:${length}`, () => new CapsuleGeometry(radius, length, 4, 10));

export const sphere = () => cached("sphere", () => new SphereGeometry(1, 18, 14));
/** The top half of a unit sphere. */
export const dome = () => cached("dome", () => new SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2));
/** The bottom half of a unit sphere. */
export const bowl = () => cached("bowl", () => new SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
/** A band round a unit sphere just below its equator (hair left on a bald head). */
export const band = () => cached("band", () => new SphereGeometry(1, 18, 4, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.2));

const lathe = (key: string, profile: [number, number][]) =>
  cached(key, () => new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 20));

/** Hips to shoulders, as radii up the spine (scaled per build into an oval). */
export const torso = () =>
  lathe("torso", [
    [0.001, -0.02],
    [0.135, 0],
    [0.145, 0.07],
    [0.13, 0.17],
    [0.145, 0.28],
    [0.165, 0.38],
    [0.168, 0.44],
    [0.12, 0.5],
    [0.05, 0.53],
    [0.001, 0.535],
  ]);

/** Waist to ankle: a saree or veshti. (Profiles run bottom to top so the faces point outward.) */
export const skirt = () =>
  lathe("skirt", [
    [0.001, 0.05],
    [0.235, 0.05],
    [0.215, 0.2],
    [0.19, 0.5],
    [0.165, 0.8],
    [0.15, 0.96],
    [0.001, 0.97],
  ]);

export function material(color: string, roughness = 0.85) {
  const key = `${color}:${roughness}`;
  let m = materials.get(key);
  if (!m) {
    m = new MeshStandardMaterial({ color, roughness });
    materials.set(key, m);
  }
  return m;
}

/** A darker (f < 1) or lighter (f > 1) version of a colour, e.g. for lips. */
export function shade(color: string, f: number) {
  const c = new Color(color);
  c.multiplyScalar(f);
  return `#${c.getHexString()}`;
}
