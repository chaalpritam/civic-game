/** Named places in the Thiru Nagar neighbourhood: the HUD shows them, the explorer achievement counts them. */

export const NEIGHBOURHOOD = "Thiru Nagar";

/** Roads running along the x axis, north to south. */
export const ROAD_NAMES_X = ["North Mada Street", "Sannathi Street", "Bharathi Street", "Kutchery Road"] as const;
/** Roads running along the z axis, west to east. */
export const ROAD_NAMES_Z = ["Periyar Salai", "Anna Street", "Gandhi Road", "Nehru Street"] as const;

export const PARK_NAME = "Thiru Nagar Park";
export const TEMPLE_NAME = "Sri Vinayagar Kovil";

export const PLACES: readonly string[] = [...ROAD_NAMES_X, ...ROAD_NAMES_Z, PARK_NAME, TEMPLE_NAME];
