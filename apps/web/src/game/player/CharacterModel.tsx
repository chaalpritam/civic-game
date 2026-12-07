"use client";

import { runtime } from "../core/runtime";
import { HumanModel } from "./character/HumanModel";
import { DEFAULT_OUTFIT, type AnimState, type Outfit } from "./character/types";

export type { AnimState, Outfit } from "./character/types";
export { RIDE_SEAT_RAISE } from "./character/pose";

const localAnim = (): AnimState => runtime.player;

/**
 * Every character in the game (the player, other players, NPCs and the crowd)
 * is drawn through this one component, facing +z with its feet at y = 0.
 *
 * The renderer is swappable: today it is the sculpted HumanModel, animated by
 * the procedural pose in character/pose.ts. A rigged GLTF model can replace
 * it by taking the same props (an Outfit to dress it, an AnimState to drive
 * its clips or bones), with no change to the wardrobe, saving or multiplayer.
 */
export function CharacterModel({ anim = localAnim, outfit = DEFAULT_OUTFIT }: { anim?: () => AnimState; outfit?: Outfit }) {
  return <HumanModel anim={anim} outfit={outfit} />;
}
