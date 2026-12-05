import { create } from "zustand";
import type { NetPlayer } from "@civic/shared";
import type { NetStatus } from "./socket";

/** Multiplayer presence: connection status, who you are, and who else is here. */
interface NetStore {
  status: NetStatus;
  you: NetPlayer | null;
  /** Other players, by id. */
  players: Record<string, NetPlayer>;
}

export const useNet = create<NetStore>()(() => ({
  status: "offline",
  you: null,
  players: {},
}));
