import type { PlayerState } from "@/game/types";

/** Presentation only: the seat following the current player if a card is played. */
export function followingSeat(players: PlayerState[], turnIndex: number): string | null {
  for (let offset = 1; offset < players.length; offset += 1) {
    const player = players[(turnIndex + offset) % players.length];
    if (player && player.finishOrder === null && !player.eliminated) return player.id;
  }
  return null;
}

export function usesLargeOnlineLayout(online: boolean, mode: string, count: number): boolean {
  return online && mode === "pc" && (count === 5 || count === 6);
}