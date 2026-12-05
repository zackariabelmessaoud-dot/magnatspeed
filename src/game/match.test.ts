import { describe, expect, it } from "vitest";
import {
  createMatch,
  fillSeatsWithBots,
  finishExchange,
  passTurn,
  playCards,
  startNextRound,
  submitExchange,
  viewFor,
  type MatchSeat,
  type MatchState,
} from "./match";
import { DEFAULT_SETTINGS, type Card, type SocialRank } from "./types";

const settings = { ...DEFAULT_SETTINGS, totalRounds: 3 as const };
const friends: MatchSeat[] = [
  { id: "p1", name: "Zacka", characterId: "joker", isHuman: true },
  { id: "p2", name: "Lina", characterId: "ann", isHuman: true },
  { id: "p3", name: "Tom", characterId: "ryuji", isHuman: true },
  { id: "p4", name: "Maya", characterId: "makoto", isHuman: true },
];

function card(id: string, rank: Card["rank"], suit: Card["suit"] = "clubs"): Card {
  return { id, rank, suit };
}

describe("Table en ligne", () => {
  it("complète les sièges libres avec des IA sans reprendre un personnage déjà choisi", () => {
    const seats = fillSeatsWithBots(friends.slice(0, 2), 6);
    expect(seats).toHaveLength(6);
    expect(seats.filter((s) => s.isHuman)).toHaveLength(2);
    expect(new Set(seats.map((s) => s.characterId)).size).toBe(6);
  });

  it("cache la main des autres joueurs tant que le joueur n'a pas fini", () => {
    const match = createMatch(friends, settings);
    const view = viewFor(match, "p1", true);
    const me = view.players.find((p) => p.id === "p1")!;
    const other = view.players.find((p) => p.id === "p2")!;
    expect(me.hand.length).toBeGreaterThan(0);
    expect(other.hand).toEqual([]);
    expect(other.handCount).toBe(match.players.find((p) => p.id === "p2")!.hand.length);
  });

  it("refuse qu'un joueur joue ou passe quand ce n'est pas son tour", () => {
    const match = createMatch(friends, settings);
    const intruder = match.players[(match.turnIndex + 1) % match.players.length]!;
    expect(playCards(match, intruder.id, [intruder.hand[0]!.id], settings)).toBe(match);
    expect(passTurn(match, intruder.id)).toBe(match);
    const active = match.players[match.turnIndex]!;
    expect(playCards(match, active.id, [active.hand[0]!.id], settings)).not.toBe(match);
  });

  it("attend le choix du Magnat et du Riche avant d'échanger, chacun rendant les cartes qu'il choisit", () => {
    const ranks: SocialRank[] = ["Magnat", "Riche", "Pauvre", "Mendiant"];
    const base = createMatch(friends, settings);
    const ended: MatchState = {
      ...base,
      roundOver: true,
      players: base.players.map((p, i) => ({ ...p, socialRank: ranks[i]!, finishOrder: i + 1 })),
    };
    const dealt = startNextRound(ended, settings);
    expect(dealt.exchange?.mode).toBe("pick");

    // Fixed hands so the expected cards are known.
    const hands: Record<string, Card[]> = {
      p1: [card("m3", 3), card("m5", 5), card("m9", 9)],
      p2: [card("r4", 4), card("r6", 6), card("r10", 10)],
      p3: [card("q7", 7), card("q11", 11), card("q14", 14)],
      p4: [card("b8", 8), card("b13", 13), card("b15", 15)],
    };
    const fixed: MatchState = { ...dealt, players: dealt.players.map((p) => ({ ...p, hand: hands[p.id]! })) };

    const magnatView = viewFor(fixed, "p1", true);
    expect(magnatView.exchange).toMatchObject({ mode: "pick", setup: { requiredGiveCount: 2 }, waitingNames: ["Lina"] });

    expect(submitExchange(fixed, "p3", ["q7"])).toBe(fixed); // the Pauvre does not choose
    const afterMagnat = submitExchange(fixed, "p1", ["m5", "m9"]);
    expect(afterMagnat.exchange?.mode).toBe("pick");
    const done = submitExchange(afterMagnat, "p2", ["r6"]);
    expect(done.exchange?.mode).toBe("summary");

    const ids = (id: string) => done.players.find((p) => p.id === id)!.hand.map((c) => c.id).sort();
    expect(ids("p1")).toEqual(["b13", "b15", "m3"]);
    expect(ids("p4")).toEqual(["b8", "m5", "m9"]);
    expect(ids("p2")).toEqual(["q14", "r10", "r4"]);
    expect(ids("p3")).toEqual(["q11", "q7", "r6"]);

    // Each player only sees the exchange they took part in.
    const lowView = viewFor(done, "p3", true);
    expect(lowView.exchange).toMatchObject({ mode: "summary", pairs: [{ highPlayerId: "p2", lowPlayerId: "p3" }] });
    expect(finishExchange(done).exchange).toBeNull();
  });
});

describe("Tours de jeu (comme le site de référence)", () => {
  const solo = { ...settings };
  function table(hands: Record<string, Card[]>, turnIndex = 0): MatchState {
    const base = createMatch(friends, solo);
    return { ...base, turnIndex, tablePlay: null, players: base.players.map((p) => ({ ...p, hand: hands[p.id]!, passed: false, finishOrder: null })) };
  }

  it("un joueur qui a passé peut rejouer dès que quelqu'un d'autre a posé", () => {
    let s = table({ p1: [card("a5", 5), card("a3", 3)], p2: [card("b9", 9), card("b4", 4)], p3: [card("c6", 6), card("c7", 7)], p4: [card("d10", 10), card("d11", 11)] });
    s = playCards(s, "p1", ["a5"], solo); // p1 pose un 5
    s = passTurn(s, "p2"); // p2 passe
    s = playCards(s, "p3", ["c6"], solo); // p3 relance
    s = playCards(s, "p4", ["d10"], solo);
    s = playCards(s, "p1", ["a3"], solo); // refusé : 3 < 10
    expect(s.players[s.turnIndex]!.id).toBe("p1");
    s = passTurn(s, "p1");
    expect(s.players[s.turnIndex]!.id).toBe("p2"); // p2 a de nouveau la main
  });

  it("si un 8 vide la main du joueur, la main passe à son voisin de gauche", () => {
    let s = table({ p1: [card("x3", 3), card("x4", 4)], p2: [card("e8", 8)], p3: [card("c6", 6), card("c7", 7)], p4: [card("d10", 10), card("d11", 11)] }, 1);
    s = playCards(s, "p2", ["e8"], solo);
    expect(s.tablePlay).toBeNull();
    expect(s.players[s.turnIndex]!.id).toBe("p3");
  });
});
