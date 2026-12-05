import { describe, expect, it, vi } from "vitest";
import { CHARACTERS } from "@/data/characters";
import { applyCardExchange, pickAiMove, pointsForPlace, rankPlayersByScore, scoreRound, totalScore } from "./engine";
import { DEFAULT_SETTINGS, type Card, type PlayerState, type Rank, type SocialRank, type TablePlay } from "./types";

function makeCard(id: string, rank: Card["rank"], suit: Card["suit"] = "spades"): Card {
  return { id, rank, suit };
}

function makePlayer(
  id: string,
  name: string,
  socialRank: SocialRank,
  opts: { isHuman?: boolean; score?: number; roundScores?: number[]; hand?: Card[]; finishOrder?: number | null } = {},
): PlayerState {
  return {
    id,
    name,
    character: CHARACTERS[0]!,
    isHuman: opts.isHuman ?? false,
    hand: opts.hand ?? [],
    score: opts.score ?? 0,
    roundScores: opts.roundScores ?? [],
    socialRank,
    passed: false,
    finishOrder: opts.finishOrder ?? null,
    eliminated: false,
  };
}

function withFinishOrder(players: PlayerState[], orderedIds: string[]): PlayerState[] {
  return players.map((player) => ({
    ...player,
    finishOrder: orderedIds.indexOf(player.id) + 1,
    eliminated: false,
  }));
}

describe("Échanges du Magnat", () => {
  it("donne les 2 meilleures cartes du Mendiant au Magnat et les 2 cartes choisies par le Magnat au Mendiant", () => {
    const magnat = makePlayer("human", "Joker", "Magnat", {
      isHuman: true,
      hand: [makeCard("m1", 3), makeCard("m2", 7), makeCard("m3", 11), makeCard("m4", 14)],
    });
    const mendiant = makePlayer("bot-2", "Ryuji", "Mendiant", {
      hand: [makeCard("b1", 4), makeCard("b2", 9), makeCard("b3", 15), makeCard("b4", 16, "joker")],
    });

    const { players } = applyCardExchange([magnat, mendiant], ["m2", "m3"]);
    const newMagnat = players.find((p) => p.id === "human")!;
    const newMendiant = players.find((p) => p.id === "bot-2")!;

    expect(newMagnat.hand.map((c) => c.id)).toEqual(["m1", "m4", "b3", "b4"]);
    expect(newMendiant.hand.map((c) => c.id)).toEqual(["b1", "m2", "b2", "m3"]);
  });

  it("donne la meilleure carte du Pauvre (3e) au Riche (2e) et la carte choisie par le Riche au Pauvre", () => {
    const riche = makePlayer("human", "Joker", "Riche", {
      isHuman: true,
      hand: [makeCard("r1", 3), makeCard("r2", 10), makeCard("r3", 13)],
    });
    const pauvre = makePlayer("bot-1", "Ann", "Pauvre", {
      hand: [makeCard("p1", 5), makeCard("p2", 8), makeCard("p3", 15)],
    });

    const { players } = applyCardExchange([riche, pauvre], ["r2"]);
    const newRiche = players.find((p) => p.id === "human")!;
    const newPauvre = players.find((p) => p.id === "bot-1")!;

    expect(newRiche.hand.map((c) => c.id)).toEqual(["r1", "r3", "p3"]);
    expect(newPauvre.hand.map((c) => c.id)).toEqual(["p1", "p2", "r2"]);
  });
});

describe("Scores et classement par manche", () => {
  it.each([
    { playerCount: 3, expected: [20, 10, 0] },
    { playerCount: 4, expected: [30, 20, 10, 0] },
    { playerCount: 5, expected: [40, 30, 20, 10, 0] },
    { playerCount: 6, expected: [50, 40, 30, 20, 10, 0] },
  ])("attribue $expected à $playerCount joueurs, sans multiplier par la manche", ({ playerCount, expected }) => {
    expect(expected.map((_, placeIndex) => pointsForPlace(placeIndex, playerCount))).toEqual(expected);
  });

  it("conserve 30 + 30 points et n’ajoute que 0 quand le Magnat termine 3e à la manche 3", () => {
    let players = [
      makePlayer("p1", "Joker", "Roturier", { isHuman: true }),
      makePlayer("p2", "Ryuji", "Roturier"),
      makePlayer("p3", "Ann", "Roturier"),
      makePlayer("p4", "Yusuke", "Roturier"),
    ];

    players = scoreRound(withFinishOrder(players, ["p1", "p2", "p3", "p4"]), 1).players;
    expect(players.map((p) => p.roundScores)).toEqual([[30], [20], [10], [0]]);

    players = scoreRound(withFinishOrder(players, ["p1", "p3", "p4", "p2"]), 2).players;
    expect(players.find((p) => p.id === "p1")?.roundScores).toEqual([30, 30]);

    const result = scoreRound(withFinishOrder(players, ["p2", "p3", "p1", "p4"]), 3);
    const joker = result.players.find((p) => p.id === "p1")!;
    expect(result.fallenMagnatId).toBe("p1");
    expect(joker.roundScores).toEqual([30, 30, 0]);
    expect(joker.score).toBe(60);
    expect(totalScore(joker)).toBe(60);
  });

  it("donne 0 point au Magnat déchu sans effacer ses manches précédentes", () => {
    const players = [
      makePlayer("p1", "Joker", "Magnat", { roundScores: [30], score: 30, finishOrder: 2 }),
      makePlayer("p2", "Ryuji", "Riche", { roundScores: [20], score: 20, finishOrder: 1 }),
      makePlayer("p3", "Ann", "Pauvre", { roundScores: [10], score: 10, finishOrder: 3 }),
      makePlayer("p4", "Yusuke", "Mendiant", { roundScores: [0], score: 0, finishOrder: 4 }),
    ];

    const result = scoreRound(players, 2);
    expect(result.players.find((p) => p.id === "p1")?.roundScores).toEqual([30, 0]);
    expect(result.players.find((p) => p.id === "p1")?.score).toBe(30);
    expect(result.players.find((p) => p.id === "p2")?.roundScores).toEqual([20, 30]);
    expect(result.players.find((p) => p.id === "p3")?.roundScores).toEqual([10, 10]);
    expect(result.players.find((p) => p.id === "p4")?.roundScores).toEqual([0, 0]);
  });

  it("calcule le classement depuis la somme des scores de toutes les manches", () => {
    let players = [
      makePlayer("p1", "Joker", "Roturier"),
      makePlayer("p2", "Ryuji", "Roturier"),
      makePlayer("p3", "Ann", "Roturier"),
      makePlayer("p4", "Yusuke", "Roturier"),
    ];
    players = scoreRound(withFinishOrder(players, ["p1", "p2", "p3", "p4"]), 1).players;
    players = scoreRound(withFinishOrder(players, ["p2", "p3", "p4", "p1"]), 2).players;
    players = scoreRound(withFinishOrder(players, ["p2", "p3", "p1", "p4"]), 3).players;

    const ranking = rankPlayersByScore(players);
    expect(ranking.map((p) => p.id)).toEqual(["p2", "p3", "p1", "p4"]);
    expect(ranking.map((p) => p.score)).toEqual([80, 50, 40, 10]);
  });

  it("préserve le total d’une partie en ligne commencée avant l’ajout de l’historique", () => {
    const legacy = makePlayer("p1", "Joker", "Magnat", { score: 30, finishOrder: 2 });
    // Simulate a room saved before roundScores existed.
    const legacyWithoutHistory = { ...legacy, roundScores: undefined } as unknown as PlayerState;
    const others = [
      makePlayer("p2", "Ryuji", "Riche", { finishOrder: 1 }),
      makePlayer("p3", "Ann", "Pauvre", { finishOrder: 3 }),
      makePlayer("p4", "Yusuke", "Mendiant", { finishOrder: 4 }),
    ];

    const result = scoreRound([legacyWithoutHistory, ...others], 2);
    expect(result.players.find((p) => p.id === "p1")?.roundScores).toEqual([30, 0]);
    expect(result.players.find((p) => p.id === "p1")?.score).toBe(30);
  });
});

function singleOnTable(rank: Rank): TablePlay {
  const card = makeCard(`table-${rank}`, rank, rank === 16 ? "joker" : "hearts");
  return {
    playerId: "opponent",
    cards: [card],
    effectiveRank: rank,
    count: 1,
    isDoubleJoker: false,
    isSingleJoker: rank === 16,
  };
}

describe("Stratégie des bots selon la difficulté", () => {
  it("joue la plus faible carte gagnante en normal", () => {
    const hand = [makeCard("six", 6), makeCard("neuf", 9), makeCard("valet", 11)];
    const move = pickAiMove(hand, singleOnTable(5), false, DEFAULT_SETTINGS, "normal");
    expect(move?.map((card) => card.id)).toEqual(["six"]);
  });

  it("préfère garder un brelan intact en difficile, même s’il faut engager une carte plus forte", () => {
    const hand = [makeCard("six-p", 6), makeCard("six-c", 6, "hearts"), makeCard("six-t", 6, "diamonds"), makeCard("roi", 13)];
    const move = pickAiMove(hand, singleOnTable(5), false, DEFAULT_SETTINGS, "difficile");
    expect(move?.map((card) => card.id)).toEqual(["roi"]);
  });

  it("passe en difficile au lieu de dépenser un Joker au début de la manche", () => {
    const hand = [makeCard("quatre", 4), makeCard("cinq", 5), makeCard("six", 6), makeCard("sept", 7), makeCard("joker", 16, "joker")];
    expect(pickAiMove(hand, singleOnTable(14), false, DEFAULT_SETTINGS, "difficile")).toBeNull();
    expect(pickAiMove(hand, singleOnTable(14), false, DEFAULT_SETTINGS, "normal")?.map((card) => card.id)).toEqual(["joker"]);
  });

  it("conserve aussi un 2 comme carte de contrôle en difficile", () => {
    const hand = [
      makeCard("quatre", 4),
      makeCard("cinq", 5),
      makeCard("six", 6),
      makeCard("sept", 7),
      makeCard("huit", 8),
      makeCard("deux", 15),
    ];
    expect(pickAiMove(hand, singleOnTable(14), false, DEFAULT_SETTINGS, "difficile")).toBeNull();
    expect(pickAiMove(hand, singleOnTable(14), false, DEFAULT_SETTINGS, "normal")?.map((card) => card.id)).toEqual(["deux"]);
  });

  it("évite une Révolution qui affaiblirait les As et 2 restants en difficile", () => {
    const hand = [
      makeCard("huit-p", 8),
      makeCard("huit-c", 8, "hearts"),
      makeCard("huit-t", 8, "diamonds"),
      makeCard("huit-tr", 8, "clubs"),
      makeCard("as", 14),
      makeCard("deux", 15),
    ];
    const move = pickAiMove(hand, null, false, DEFAULT_SETTINGS, "difficile");
    expect(move?.map((card) => card.rank)).toEqual([8, 8, 8]);
  });

  it("déclenche une Révolution qui renforce les petites cartes restantes en difficile", () => {
    const hand = [
      makeCard("huit-p", 8),
      makeCard("huit-c", 8, "hearts"),
      makeCard("huit-t", 8, "diamonds"),
      makeCard("huit-tr", 8, "clubs"),
      makeCard("trois", 3),
      makeCard("quatre", 4),
    ];
    const move = pickAiMove(hand, null, false, DEFAULT_SETTINGS, "difficile");
    expect(move?.map((card) => card.rank)).toEqual([8, 8, 8, 8]);
  });

  it("laisse le niveau facile passer même quand une carte pourrait être jouée", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.1);
    try {
      const hand = [makeCard("six", 6), makeCard("neuf", 9)];
      expect(pickAiMove(hand, singleOnTable(5), false, DEFAULT_SETTINGS, "facile")).toBeNull();
    } finally {
      random.mockRestore();
    }
  });
});

describe("Échange des bots", () => {
  it("un Magnat IA garde son 3 de pique et donne ses autres cartes les plus faibles", () => {
    const magnat = makePlayer("bot-1", "Ann", "Magnat", { hand: [makeCard("s3", 3, "spades"), makeCard("h3", 3, "hearts"), makeCard("h4", 4, "hearts"), makeCard("k", 13)] });
    const mendiant = makePlayer("bot-2", "Ryuji", "Mendiant", { hand: [makeCard("b5", 5), makeCard("b6", 6), makeCard("b7", 7), makeCard("b9", 9)] });
    const { players } = applyCardExchange([magnat, mendiant]);
    expect(players[1]!.hand.map((c) => c.id).sort()).toEqual(["b5", "b6", "h3", "h4"]);
  });
});
