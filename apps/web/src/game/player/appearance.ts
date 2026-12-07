import {
  BOTTOM_COLOURS,
  HAIR_COLOURS,
  HEIGHTS,
  SKIN_TONES,
  TOP_COLOURS,
  type Appearance,
} from "@civic/shared";
import type { Outfit } from "./CharacterModel";

const VESHTI_WHITE = "#f4f1e8";

/** Turn a saved appearance into the character model's outfit. */
export function outfitFor(a: Appearance): Outfit {
  const skin = SKIN_TONES[a.skin];
  const hair = HAIR_COLOURS[a.hair];
  const top = TOP_COLOURS[a.top];
  const accent = BOTTOM_COLOURS[a.bottom];
  const body = { hairStyle: a.hairStyle, build: a.build, height: HEIGHTS[a.height], facialHair: a.facialHair };
  switch (a.style) {
    case "saree":
      // Saree in the top colour, pallu draped across in the accent colour.
      return { top, bottom: "#000", skirt: top, drape: accent, skin, hair, shoes: "#4e342e", ...body };
    case "veshti":
      return { top, bottom: VESHTI_WHITE, skirt: VESHTI_WHITE, skin, hair, shoes: "#3e2723", ...body };
    default:
      return { top, bottom: accent, skin, hair, shoes: "#3b2a20", ...body };
  }
}
