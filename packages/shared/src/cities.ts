import type { LatLon } from "./geo";

/**
 * Cities offered in the place picker, each starting at a lively walkable
 * spot. Players can also search for anywhere, or use their own location.
 */
export interface PlayCity extends LatLon {
  id: string;
  name: string;
  country: string;
  /** The neighbourhood the start point is in. */
  start: string;
}

export const PLAY_CITIES: readonly PlayCity[] = [
  { id: "chennai", name: "Chennai", country: "India", start: "T. Nagar", lat: 13.0405, lon: 80.2337 },
  { id: "bengaluru", name: "Bengaluru", country: "India", start: "Malleshwaram", lat: 13.0031, lon: 77.5713 },
  { id: "mumbai", name: "Mumbai", country: "India", start: "Dadar", lat: 19.0178, lon: 72.8478 },
  { id: "delhi", name: "Delhi", country: "India", start: "Connaught Place", lat: 28.6315, lon: 77.2167 },
  { id: "kolkata", name: "Kolkata", country: "India", start: "Park Street", lat: 22.5535, lon: 88.3522 },
  { id: "hyderabad", name: "Hyderabad", country: "India", start: "Charminar", lat: 17.3616, lon: 78.4747 },
  { id: "madurai", name: "Madurai", country: "India", start: "Meenakshi Temple", lat: 9.9195, lon: 78.1193 },
  { id: "colombo", name: "Colombo", country: "Sri Lanka", start: "Pettah", lat: 6.9366, lon: 79.8498 },
  { id: "singapore", name: "Singapore", country: "Singapore", start: "Little India", lat: 1.3066, lon: 103.8518 },
  { id: "london", name: "London", country: "United Kingdom", start: "Covent Garden", lat: 51.5117, lon: -0.1240 },
  { id: "paris", name: "Paris", country: "France", start: "Le Marais", lat: 48.8575, lon: 2.3584 },
  { id: "new-york", name: "New York", country: "United States", start: "Greenwich Village", lat: 40.7336, lon: -74.0027 },
  { id: "tokyo", name: "Tokyo", country: "Japan", start: "Shibuya", lat: 35.6595, lon: 139.7005 },
  { id: "nairobi", name: "Nairobi", country: "Kenya", start: "Central Business District", lat: -1.2841, lon: 36.8233 },
  { id: "sao-paulo", name: "São Paulo", country: "Brazil", start: "Avenida Paulista", lat: -23.5614, lon: -46.6559 },
  { id: "sydney", name: "Sydney", country: "Australia", start: "The Rocks", lat: -33.8599, lon: 151.2090 },
];

export const DEFAULT_CITY = PLAY_CITIES[0];

export const playCityById = (id: string) => PLAY_CITIES.find((c) => c.id === id);
