import type {
  CommunityStats,
  MapAreaData,
  PlaceSearchResponse,
  TileId,
  Profile,
  ProgressResponse,
  SaveProgressRequest,
  SaveProgressResponse,
} from "@civic/shared";

/** Client for the CIVIC REST API, reached same-origin through the /api/v1 proxy. */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API ${status}`);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null));
  return (await res.json()) as T;
}

export const api = {
  me: () => request<Profile>("/me"),
  loadProgress: () => request<ProgressResponse>("/progress"),
  saveProgress: (body: SaveProgressRequest, keepalive = false) =>
    request<SaveProgressResponse>("/progress", { method: "PUT", body: JSON.stringify(body), keepalive }),
  city: () => request<CommunityStats>("/city"),
  /** A real-world map area. The first visit to an area can take most of a minute. */
  mapArea: (t: TileId) => request<MapAreaData>(`/map/areas/${t.z}/${t.x}/${t.y}`),
  /** Places matching a typed name. Only the typed text is sent. */
  searchPlaces: (q: string, signal?: AbortSignal) => request<PlaceSearchResponse>(`/places/search?q=${encodeURIComponent(q)}`, { signal }),
};
