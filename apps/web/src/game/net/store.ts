import { create } from "zustand";
import type { NetPlayer } from "@civic/shared";
import type { NetStatus } from "./socket";

/** Multiplayer presence: connection status, who you are, which area's room you are in, and who else is there. */
interface NetStore {
  status: NetStatus;
  you: NetPlayer | null;
  /** The area whose room the player is in ("<tile x>-<tile y>"). */
  area: string | null;
  /** Other players, by id. */
  players: Record<string, NetPlayer>;
}

export const useNet = create<NetStore>()(() => ({
  status: "offline",
  you: null,
  area: null,
  players: {},
}));
