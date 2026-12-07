/**
 * How a player looks. Choices are indexes into fixed palettes, so every
 * client draws the same character and a malicious value can't inject
 * arbitrary colours or shapes.
 */

export const STYLES = ["shirt", "veshti", "saree"] as const;
export type Style = (typeof STYLES)[number];

export const HAIR_STYLES = ["short", "bun", "braid", "wavy", "bald"] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const BUILDS = ["slim", "average", "broad"] as const;
export type Build = (typeof BUILDS)[number];

export const FACIAL_HAIR = ["none", "moustache", "beard"] as const;
export type FacialHair = (typeof FACIAL_HAIR)[number];

/** Height as a scale on the character: short, average, tall. */
export const HEIGHTS = [0.94, 1, 1.06] as const;

export const SKIN_TONES = ["#e0ac69", "#c68642", "#a8724f", "#8d5a3b", "#6f4430", "#4f2f22"] as const;
export const HAIR_COLOURS = ["#141010", "#1b1410", "#3b2a20", "#6b4f3a", "#9e9e9e"] as const;
/** Shirt, kurta or saree body colours. */
export const TOP_COLOURS = [
  "#1f8a8a", "#e53935", "#8e24aa", "#3949ab", "#00897b", "#f4511e",
  "#fbc02d", "#d81b60", "#1e88e5", "#2e7d32", "#f5f5f5", "#212121",
] as const;
/** Trousers, veshti border or saree pallu colours. */
export const BOTTOM_COLOURS = ["#efe6d2", "#263238", "#37474f", "#4e342e", "#1a237e", "#f9a825", "#c62828", "#2e7d32"] as const;

export interface Appearance {
  style: Style;
  hairStyle: HairStyle;
  skin: number;
  hair: number;
  top: number;
  bottom: number;
  build: Build;
  /** Index into HEIGHTS. */
  height: number;
  facialHair: FacialHair;
}

/** The character everyone started with before customisation existed. */
export const DEFAULT_APPEARANCE: Appearance = {
  style: "shirt",
  hairStyle: "short",
  skin: 2,
  hair: 1,
  top: 0,
  bottom: 0,
  build: "average",
  height: 1,
  facialHair: "none",
};

const index = (v: unknown, length: number): number | null =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v < length ? v : null;

const oneOf = <T extends string>(options: readonly T[], v: unknown): T | null => (options.includes(v as T) ? (v as T) : null);

/**
 * Validate untrusted input; null if anything is out of range. Body fields
 * added later (build, height, facial hair) default when absent, so older
 * saves and clients stay valid.
 */
export function parseAppearance(v: unknown): Appearance | null {
  if (typeof v !== "object" || v === null) return null;
  const a = v as Record<string, unknown>;
  const style = STYLES.includes(a.style as Style) ? (a.style as Style) : null;
  const hairStyle = HAIR_STYLES.includes(a.hairStyle as HairStyle) ? (a.hairStyle as HairStyle) : null;
  const skin = index(a.skin, SKIN_TONES.length);
  const hair = index(a.hair, HAIR_COLOURS.length);
  const top = index(a.top, TOP_COLOURS.length);
  const bottom = index(a.bottom, BOTTOM_COLOURS.length);
  const build = a.build === undefined ? DEFAULT_APPEARANCE.build : oneOf(BUILDS, a.build);
  const height = a.height === undefined ? DEFAULT_APPEARANCE.height : index(a.height, HEIGHTS.length);
  const facialHair = a.facialHair === undefined ? DEFAULT_APPEARANCE.facialHair : oneOf(FACIAL_HAIR, a.facialHair);
  if (!style || !hairStyle || skin === null || hair === null || top === null || bottom === null) return null;
  if (!build || height === null || !facialHair) return null;
  return { style, hairStyle, skin, hair, top, bottom, build, height, facialHair };
}

export function sameAppearance(a: Appearance, b: Appearance) {
  return (Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[]).every((k) => a[k] === b[k]);
}
