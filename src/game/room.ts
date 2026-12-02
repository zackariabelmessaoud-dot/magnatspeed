import { botMove, finishExchange, passTurn, playCards, startNextRound, submitExchange, type MatchState } from "./match";
import type { GameSettings } from "./types";

export type RoomAction =
  | { type: "play"; cardIds: string[] }
  | { type: "pass" }
  | { type: "exchange"; cardIds: string[] }
  | { type: "finish-exchange" }
  | { type: "next-round" }
  | { type: "bot" };

export const ROOM_CODE_PREFIX = "MAGNAT-";
const LEGACY_ROOM_CODE_PREFIX = "MAGNA-";
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function makeRoomCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 4; i++) out += CODE_CHARS[Math.floor(random() * CODE_CHARS.length)];
  return ROOM_CODE_PREFIX + out;
}

/** Accepts a bare code and either spelling; existing MAGNA tables keep their original code. */
export function normalizeRoomCode(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (cleaned.startsWith("MAGNAT")) return ROOM_CODE_PREFIX + cleaned.slice(6);
  if (cleaned.startsWith("MAGNA")) return LEGACY_ROOM_CODE_PREFIX + cleaned.slice(5);
  return ROOM_CODE_PREFIX + cleaned;
}

/**
 * Applies one player's action to an online match. Moving to the next round and
 * closing the exchange summary belong to the host; anyone may wake an AI seat.
 * Returns the same state object when the action is not allowed.
 */
export function applyRoomAction(
  state: MatchState,
  actorId: string,
  isHost: boolean,
  action: RoomAction,
  settings: GameSettings,
): MatchState {
  switch (action.type) {
    case "play":
      return playCards(state, actorId, action.cardIds, settings);
    case "pass":
      return passTurn(state, actorId);
    case "exchange":
      return submitExchange(state, actorId, action.cardIds);
    case "finish-exchange":
      return isHost ? finishExchange(state) : state;
    case "next-round":
      return isHost ? startNextRound(state, settings) : state;
    case "bot":
      return botMove(state, settings);
  }
}
