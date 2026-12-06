import { describe, expect, it } from "vitest";
import { followingSeat, usesLargeOnlineLayout } from "./table-presentation";
import type { PlayerState } from "@/game/types";

describe("Large online table scope", () => {
  it("only applies to PC online games of five or six players", () => {
    expect([2, 3, 4, 5, 6].map((count) => usesLargeOnlineLayout(true, "pc", count))).toEqual([false, false, false, true, true]);
    expect(usesLargeOnlineLayout(false, "pc", 6)).toBe(false);
    expect(usesLargeOnlineLayout(true, "mobile", 6)).toBe(false);
  });
  it("follows seat order, wraps, and skips finished seats without excluding passed seats", () => {
    const seats = [
      { id: "a", finishOrder: null, eliminated: false },
      { id: "b", finishOrder: 1, eliminated: false },
      { id: "c", finishOrder: null, eliminated: false, passed: true },
    ] as PlayerState[];
    expect(followingSeat(seats, 0)).toBe("c");
    expect(followingSeat(seats, 2)).toBe("a");
    expect(followingSeat([], 0)).toBeNull();
  });
});