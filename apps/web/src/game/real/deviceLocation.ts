import { placeAt, type RealPlace } from "./place";

export type LocationProblem = "unsupported" | "denied" | "unavailable";

export const LOCATION_PROBLEM: Record<LocationProblem, string> = {
  unsupported: "This browser can't share its location. Pick a city or search instead.",
  denied: "Location access was turned down. You can allow it in the browser's site settings, or pick a city instead.",
  unavailable: "Couldn't find where you are just now. Try again, or pick a city instead.",
};

/**
 * Ask the browser where the player is and make it a place to play. The
 * position stays on this device: the game sends the server only the ~600 m
 * map area around it, and never saves it.
 */
export function deviceLocation(): Promise<RealPlace> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return reject("unsupported" satisfies LocationProblem);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(placeAt({ lat: pos.coords.latitude, lon: pos.coords.longitude }, "Your neighbourhood", "Where you are", "device")),
      (err) => reject((err.code === err.PERMISSION_DENIED ? "denied" : "unavailable") satisfies LocationProblem),
      // A neighbourhood is plenty: no need for GPS-level accuracy.
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 10 * 60_000 },
    );
  });
}
