import { describe, expect, it } from "vitest";
import { createMatch, fillSeatsWithBots, viewFor } from "./match";
import { applyRoomAction, makeRoomCode, normalizeRoomCode } from "./room";
import { DEFAULT_SETTINGS } from "./types";

const settings = { ...DEFAULT_SETTINGS, totalRounds: 3 as const };
const seats = fillSeatsWithBots(
  [
    { id: "p1", name: "Joker", characterId: "joker", isHuman: true },
    { id: "p2", name: "Ann", characterId: "ann", isHuman: true },
  ],
  4,
);

describe("online tables", () => {
  it("accepts a friend's code typed loosely and keeps existing tables reachable", () => {
    expect(normalizeRoomCode("4k9a")).toBe("MAGNAT-4K9A");
    expect(normalizeRoomCode(" magnat 4k9a ")).toBe("MAGNAT-4K9A");
    expect(normalizeRoomCode(" magna 4k9a ")).toBe("MAGNA-4K9A");
    expect(makeRoomCode()).toMatch(/^MAGNAT-[A-Z0-9]{4}$/);
  });

  it("only lets the player whose turn it is play", () => {
    const state = createMatch(seats, settings);
    const active = state.players[state.turnIndex]!;
    const other = state.players.find((p) => p.isHuman && p.id !== active.id);
    if (other) {
      expect(applyRoomAction(state, other.id, true, { type: "play", cardIds: [other.hand[0]!.id] }, settings)).toBe(state);
    }
  });

  it("only lets the host start the next round", () => {
    const over = { ...createMatch(seats, settings), roundOver: true };
    expect(applyRoomAction(over, "p2", false, { type: "next-round" }, settings)).toBe(over);
    expect(applyRoomAction(over, "p1", true, { type: "next-round" }, settings).round).toBe(2);
  });

  it("hides other players' cards from each friend", () => {
    const view = viewFor(createMatch(seats, settings), "p2", true);
    for (const p of view.players) {
      if (p.id === "p2") expect(p.hand.length).toBeGreaterThan(0);
      else expect(p.hand).toEqual([]);
    }
  });
});
