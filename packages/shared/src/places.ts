/** Named places. Thiru Nagar's are what the explorer achievement counts. */

export const NEIGHBOURHOOD = "Thiru Nagar";

/** Roads running along the x axis, north to south. */
export const ROAD_NAMES_X = ["North Mada Street", "Sannathi Street", "Bharathi Street", "Kutchery Road"] as const;
/** Roads running along the z axis, west to east. */
export const ROAD_NAMES_Z = ["Periyar Salai", "Anna Street", "Gandhi Road", "Nehru Street"] as const;

export const PARK_NAME = "Thiru Nagar Park";
export const TEMPLE_NAME = "Sri Vinayagar Kovil";

export const PLACES: readonly string[] = [...ROAD_NAMES_X, ...ROAD_NAMES_Z, PARK_NAME, TEMPLE_NAME];

// ---- Eri Karai, the lakeside neighbourhood east of Thiru Nagar ------------

export const ERI_KARAI = "Eri Karai";
/** Eri Karai's east–west roads, north to south (the same alignments as Thiru Nagar's). */
export const ERI_ROAD_NAMES_X = ["Lake North Road", "Pillaiyar Koil Street", "Bazaar Street", "Bus Stand Road"] as const;
/** Eri Karai's north–south roads, west to east (Nehru Street is the boundary). */
export const ERI_ROAD_NAMES_Z = ["Market Road", "Kamarajar Salai", "Eri Karai Main Road"] as const;
export const LAKE_NAME = "Eri Karai Lake";
export const MARKET_NAME = "Eri Karai Market";

export const ERI_PLACES: readonly string[] = [...ERI_ROAD_NAMES_X, ...ERI_ROAD_NAMES_Z, LAKE_NAME, MARKET_NAME];
