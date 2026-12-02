import type { CustomLook } from "@/data/characters";
import type { MatchView } from "@/game/match";
import type { GameSettings } from "@/game/types";

export interface PublicSeat {
  id: string;
  name: string;
  characterId: string;
  custom?: CustomLook;
}

/** Private, per-seat view returned by both room reads and room actions. */
export interface RoomSnapshot {
  code: string;
  status: "lobby" | "playing";
  seatCount: number;
  settings: GameSettings;
  seats: PublicSeat[];
  hostId: string;
  meId: string;
  version: number;
  view: MatchView | null;
}
