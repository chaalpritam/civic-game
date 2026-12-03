import type { ProgressSnapshot } from "./progress";

/** Request and response bodies of the CIVIC REST API (/v1). */

export interface Profile {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
}

export interface ProgressResponse {
  progress: ProgressSnapshot | null;
  /** Optimistic-concurrency version; send it back with the next save. 0 = nothing saved yet. */
  version: number;
}

export interface SaveProgressRequest {
  progress: ProgressSnapshot;
  version: number;
}

export interface SaveProgressResponse {
  version: number;
  /** Achievements the server awarded with this save. */
  unlocked: string[];
}
