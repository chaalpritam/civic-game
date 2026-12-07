import type { Build, FacialHair, HairStyle } from "@civic/shared";
import type { PlayerAction } from "../../core/runtime";

/** What a character is doing, read every frame (the local player, a remote player, an NPC). */
export interface AnimState {
  speed: number;
  grounded: boolean;
  action: PlayerAction;
}

/**
 * How a character looks, independent of how it is drawn: the procedural
 * human today, or a rigged model later. Colours are CSS colours.
 */
export interface Outfit {
  top: string;
  bottom: string;
  skin: string;
  hair: string;
  shoes: string;
  /** Ankle-length lower garment: a saree, or a veshti/lungi. */
  skirt?: string;
  /** Saree pallu draped diagonally across the torso and over the shoulder. */
  drape?: string;
  hairStyle?: HairStyle;
  build?: Build;
  /** Overall scale: 0.94 short, 1 average, 1.06 tall. */
  height?: number;
  facialHair?: FacialHair;
}

export const DEFAULT_OUTFIT: Outfit = {
  top: "#1f8a8a",
  bottom: "#efe6d2",
  skin: "#a8724f",
  hair: "#1b1410",
  shoes: "#3b2a20",
};
