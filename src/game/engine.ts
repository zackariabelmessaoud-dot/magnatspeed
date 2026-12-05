import type { Card, Difficulty, GameSettings, PlayerState, Rank, SocialRank, Suit, TablePlay } from "./types";

const SUITS: Suit[] = ["spades", "hearts", "diamonds", "clubs"];
const RANKS: Rank[] = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

export function rankLabel(rank: Rank): string {
  if (rank === 11) return "V";
  if (rank === 12) return "D";
  if (rank === 13) return "R";
  if (rank === 14) return "A";
  if (rank === 15) return "2";
  if (rank === 16) return "JOKER";
  return String(rank);
}

export function suitSymbol(suit: Suit): string {
  if (suit === "spades") return "♠";
  if (suit === "hearts") return "♥";
  if (suit === "diamonds") return "♦";
  if (suit === "clubs") return "♣";
  return "★";
}

export function createDeck(includeJokers: boolean): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  if (includeJokers) {
    deck.push({ id: "joker-1", suit: "joker", rank: 16 });
    deck.push({ id: "joker-2", suit: "joker", rank: 16 });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = deck[i];
    const b = deck[j];
    if (a && b) {
      deck[i] = b;
      deck[j] = a;
    }
  }
  return deck;
}

export function cardPower(rank: Rank, revolution: boolean): number {
  if (rank === 16) return 100;
  return revolution ? 20 - rank : rank;
}

export function sortHand(hand: Card[], revolution: boolean): Card[] {
  return [...hand].sort((a, b) => {
    const diff = cardPower(a.rank, revolution) - cardPower(b.rank, revolution);
    if (diff !== 0) return diff;
    return a.suit.localeCompare(b.suit);
  });
}

export function isThreeOfSpades(card: Card): boolean {
  return card.rank === 3 && card.suit === "spades";
}

export function evaluateCombination(cards: Card[]): Omit<TablePlay, "playerId"> | null {
  if (cards.length === 0 || cards.length > 4) return null;
  const jokers = cards.filter((c) => c.rank === 16);
  const regulars = cards.filter((c) => c.rank !== 16);

  if (regulars.length === 0) {
    if (jokers.length === 1) {
      return { cards, effectiveRank: 16, count: 1, isDoubleJoker: false, isSingleJoker: true };
    }
    if (jokers.length === 2) {
      return { cards, effectiveRank: 16, count: 2, isDoubleJoker: true, isSingleJoker: false };
    }
    return null;
  }

  const first = regulars[0];
  if (!first) return null;
  const sameRank = regulars.every((c) => c.rank === first.rank);
  if (!sameRank) return null;

  return {
    cards,
    effectiveRank: first.rank,
    count: cards.length,
    isDoubleJoker: false,
    isSingleJoker: false,
  };
}

export function canBeatPlay(
  candidateCards: Card[],
  currentPlay: TablePlay | null,
  revolution: boolean,
  settings: GameSettings,
): Omit<TablePlay, "playerId"> | null {
  const combo = evaluateCombination(candidateCards);
  if (!combo) return null;
  if (!currentPlay) return combo;
  if (combo.count !== currentPlay.count) return null;

  // Double Joker is unbeatable even during Revolution
  if (currentPlay.isDoubleJoker) return null;
  if (combo.isDoubleJoker) return combo;

  // 3 of spades beats a single Joker
  if (
    settings.threeOfSpades &&
    currentPlay.isSingleJoker &&
    combo.count === 1 &&
    combo.cards[0] &&
    isThreeOfSpades(combo.cards[0])
  ) {
    return combo;
  }

  if (currentPlay.isSingleJoker) return null;
  if (combo.isSingleJoker) return combo;

  const candidatePower = cardPower(combo.effectiveRank, revolution);
  const tablePower = cardPower(currentPlay.effectiveRank, revolution);
  return candidatePower > tablePower ? combo : null;
}

interface AiCandidate {
  cards: Card[];
  combo: Omit<TablePlay, "playerId">;
  remaining: Card[];
  score: number;
  splitPenalty: number;
}

/** Every legal set is considered, including the 3 of spades and both Jokers as wild cards. */
function aiCandidates(hand: Card[], currentPlay: TablePlay | null, revolution: boolean, settings: GameSettings) {
  const sorted = sortHand(hand, revolution);
  const byRank = new Map<Rank, Card[]>();
  const jokers: Card[] = [];
  for (const card of sorted) {
    if (card.rank === 16) {
      jokers.push(card);
    } else {
      const group = byRank.get(card.rank) ?? [];
      group.push(card);
      byRank.set(card.rank, group);
    }
  }

  const candidates: { cards: Card[]; combo: Omit<TablePlay, "playerId"> }[] = [];
  const add = (cards: Card[]) => {
    const combo = canBeatPlay(cards, currentPlay, revolution, settings);
    if (combo) candidates.push({ cards, combo });
  };

  for (const group of byRank.values()) {
    // All subsets matter: in particular, the 3 of spades must remain available on its own.
    for (let mask = 1; mask < 2 ** group.length; mask++) {
      const regulars = group.filter((_, index) => (mask & (1 << index)) !== 0);
      const maxJokers = Math.min(jokers.length, 4 - regulars.length);
      for (let jokerCount = 0; jokerCount <= maxJokers; jokerCount++) {
        add([...regulars, ...jokers.slice(0, jokerCount)]);
      }
    }
  }
  if (jokers[0]) add([jokers[0]]);
  if (jokers[0] && jokers[1]) add([jokers[0], jokers[1]]);
  return candidates;
}

function averagePower(cards: Card[], revolution: boolean): number {
  const regulars = cards.filter((card) => card.rank !== 16);
  if (regulars.length === 0) return 0;
  return regulars.reduce((total, card) => total + cardPower(card.rank, revolution), 0) / regulars.length;
}

function scoreAiCandidate(
  hand: Card[],
  candidate: { cards: Card[]; combo: Omit<TablePlay, "playerId"> },
  revolution: boolean,
  settings: GameSettings,
  difficulty: Exclude<Difficulty, "facile">,
): AiCandidate {
  const { cards, combo } = candidate;
  const playedIds = new Set(cards.map((card) => card.id));
  const remaining = hand.filter((card) => !playedIds.has(card.id));
  const expert = difficulty === "difficile";
  const jokerCount = cards.filter((card) => card.rank === 16).length;

  // Breaking a pair/triple now often costs several turns later. Experts value intact sets highly.
  const originalRanks = new Map<Rank, number>();
  const playedRanks = new Map<Rank, number>();
  for (const card of hand) {
    if (card.rank !== 16) originalRanks.set(card.rank, (originalRanks.get(card.rank) ?? 0) + 1);
  }
  for (const card of cards) {
    if (card.rank !== 16) playedRanks.set(card.rank, (playedRanks.get(card.rank) ?? 0) + 1);
  }
  let splitPenalty = 0;
  for (const [rank, played] of playedRanks) {
    const original = originalRanks.get(rank) ?? 0;
    if (played < original) {
      splitPenalty += (expert ? 150 : 50) * (original >= 3 ? 1.4 : 1);
    }
  }

  let score = cardPower(combo.effectiveRank, revolution) * (expert ? 10 : 8);
  score += jokerCount * (expert ? 260 : 120) + splitPenalty;

  if (!remaining.length) {
    // Emptying the hand always beats any long-term card-saving heuristic.
    score -= 100_000;
  }

  // On a fresh trick, discard several cards at once; an 8 then keeps the initiative.
  score -= combo.count * (expert ? 90 : 55);
  if (settings.eightStop && combo.effectiveRank === 8 && !combo.isSingleJoker && !combo.isDoubleJoker) {
    score -= expert ? 75 : 30;
  }

  if (settings.revolution && combo.count === 4) {
    const nextRevolution = !revolution;
    const swing = averagePower(remaining, nextRevolution) - averagePower(remaining, revolution);
    // A Revolution is good only when the cards left in hand become stronger.
    score -= swing * (expert ? 25 : 8);
    if (expert && swing < 0) score += 120;
  }

  return { cards, combo, remaining, score, splitPenalty };
}

export function pickAiMove(
  hand: Card[],
  currentPlay: TablePlay | null,
  revolution: boolean,
  settings: GameSettings,
  difficulty: Difficulty,
): Card[] | null {
  const valid = aiCandidates(hand, currentPlay, revolution, settings);
  if (valid.length === 0) return null;

  if (difficulty === "facile") {
    // Easy bots are intentionally impulsive: they sometimes pass a playable trick and often pick at random.
    if (currentPlay && Math.random() < 0.16) return null;
    if (Math.random() < 0.72) {
      return valid[Math.floor(Math.random() * valid.length)]?.cards ?? valid[0]?.cards ?? null;
    }
    const naive = [...valid].sort((a, b) => {
      if (!currentPlay && b.cards.length !== a.cards.length) return b.cards.length - a.cards.length;
      return cardPower(a.combo.effectiveRank, revolution) - cardPower(b.combo.effectiveRank, revolution);
    });
    return naive[0]?.cards ?? null;
  }

  const scored = valid
    .map((candidate) => scoreAiCandidate(hand, candidate, revolution, settings, difficulty))
    .sort((a, b) => a.score - b.score);
  const best = scored[0];
  if (!best) return null;
  if (best.remaining.length === 0 || !currentPlay) return best.cards;

  const jokersUsed = best.cards.some((card) => card.rank === 16);
  const threeSpadesCounter =
    settings.threeOfSpades && currentPlay.isSingleJoker && best.cards.length === 1 && best.cards[0] !== undefined && isThreeOfSpades(best.cards[0]);

  // Strong bots do not automatically spend their last controls early in a round.
  const conservationThreshold = difficulty === "difficile" ? 5 : 7;
  if (jokersUsed && !threeSpadesCounter && hand.length >= conservationThreshold) return null;
  if (difficulty === "difficile" && best.combo.effectiveRank === 15 && hand.length >= 6) return null;

  return best.cards;
}

export function pointsForPlace(placeIndex: number, playerCount: number): number {
  return (playerCount - 1 - placeIndex) * 10;
}

/** The total is always derived from the individual rounds, never reset after a loss. */
export function totalScore(player: Pick<PlayerState, "score" | "roundScores">): number {
  // Older online rooms may not have roundScores yet; their saved total remains usable.
  return player.roundScores?.reduce((total, points) => total + points, 0) ?? player.score;
}

export function rankPlayersByScore<T extends Pick<PlayerState, "score" | "roundScores">>(players: T[]): T[] {
  return [...players].sort((a, b) => totalScore(b) - totalScore(a));
}

export function socialRankForPlace(placeIndex: number, total: number): SocialRank {
  if (placeIndex === 0) return "Magnat";
  if (placeIndex === total - 1) return "Mendiant";
  if (total >= 4 && placeIndex === 1) return "Riche";
  if (total >= 4 && placeIndex === total - 2) return "Pauvre";
  return "Roturier";
}

export function findStartingPlayerIndex(players: PlayerState[], roundNumber: number): number {
  if (roundNumber === 1) {
    const queenHearts = players.findIndex((p) => p.hand.some((c) => c.rank === 12 && c.suit === "hearts"));
    if (queenHearts !== -1) return queenHearts;
    const threeDiamonds = players.findIndex((p) => p.hand.some((c) => c.rank === 3 && c.suit === "diamonds"));
    if (threeDiamonds !== -1) return threeDiamonds;
  } else {
    const beggar = players.findIndex((p) => p.socialRank === "Mendiant" && !p.eliminated);
    if (beggar !== -1) return beggar;
  }
  return 0;
}

export interface ExchangePair {
  highPlayerId: string;
  highPlayerName: string;
  highRank: SocialRank;
  lowPlayerId: string;
  lowPlayerName: string;
  lowRank: SocialRank;
  count: 1 | 2;
  fromLowCards: Card[];
  fromHighCards: Card[];
}

export interface ExchangeSetup {
  humanRole: "high" | "low" | "none";
  humanRank: SocialRank;
  partnerName: string | null;
  requiredGiveCount: 0 | 1 | 2;
  incomingCards: Card[];
  outgoingForcedCards: Card[];
}

export function getExchangeSetup(players: PlayerState[]): ExchangeSetup {
  const magnat = players.find((p) => p.socialRank === "Magnat");
  const beggar = players.find((p) => p.socialRank === "Mendiant");
  const rich = players.find((p) => p.socialRank === "Riche");
  const poor = players.find((p) => p.socialRank === "Pauvre");
  const human = players.find((p) => p.isHuman);

  if (human && magnat && beggar && magnat.id !== beggar.id) {
    const beggarBest = sortHand(beggar.hand, false).slice(-2);
    if (human.id === magnat.id) {
      return {
        humanRole: "high",
        humanRank: "Magnat",
        partnerName: beggar.name,
        requiredGiveCount: 2,
        incomingCards: beggarBest,
        outgoingForcedCards: [],
      };
    }
    if (human.id === beggar.id) {
      return {
        humanRole: "low",
        humanRank: "Mendiant",
        partnerName: magnat.name,
        requiredGiveCount: 0,
        incomingCards: [],
        outgoingForcedCards: beggarBest,
      };
    }
  }

  if (human && rich && poor && rich.id !== poor.id) {
    const poorBest = sortHand(poor.hand, false).slice(-1);
    if (human.id === rich.id) {
      return {
        humanRole: "high",
        humanRank: "Riche",
        partnerName: poor.name,
        requiredGiveCount: 1,
        incomingCards: poorBest,
        outgoingForcedCards: [],
      };
    }
    if (human.id === poor.id) {
      return {
        humanRole: "low",
        humanRank: "Pauvre",
        partnerName: rich.name,
        requiredGiveCount: 0,
        incomingCards: [],
        outgoingForcedCards: poorBest,
      };
    }
  }

  return {
    humanRole: "none",
    humanRank: human?.socialRank ?? "Roturier",
    partnerName: null,
    requiredGiveCount: 0,
    incomingCards: [],
    outgoingForcedCards: [],
  };
}

export function applyCardExchange(
  players: PlayerState[],
  humanGivenCardIds: string[] = [],
  choicesByPlayer?: Record<string, string[]>,
): { players: PlayerState[]; pairs: ExchangePair[]; notes: string[] } {
  const nextPlayers: PlayerState[] = players.map((p) => ({ ...p, hand: [...p.hand] }));
  const pairs: ExchangePair[] = [];
  const notes: string[] = [];

  const executePair = (highRank: SocialRank, lowRank: SocialRank, count: 1 | 2) => {
    const high = nextPlayers.find((p) => p.socialRank === highRank);
    const low = nextPlayers.find((p) => p.socialRank === lowRank);
    if (!high || !low || high.id === low.id || low.hand.length < count || high.hand.length < count) return;

    const lowSorted = sortHand(low.hand, false);
    const fromLowCards = lowSorted.slice(-count);
    const lowRemaining = lowSorted.slice(0, -count);

    const highSorted = sortHand(high.hand, false);
    let fromHighCards: Card[];
    const givenChoice = choicesByPlayer ? (choicesByPlayer[high.id] ?? []) : high.isHuman ? humanGivenCardIds : [];
    if (givenChoice.length === count) {
      const idSet = new Set(givenChoice);
      const chosen = highSorted.filter((c) => idSet.has(c.id));
      fromHighCards = chosen.length === count ? chosen : highSorted.slice(0, count);
    } else {
      // Bots give their weakest cards but keep the 3 of spades, the only answer to a lone Joker.
      fromHighCards = [...highSorted]
        .sort((a, b) => cardPower(a.rank, false) + (isThreeOfSpades(a) ? 50 : 0) - (cardPower(b.rank, false) + (isThreeOfSpades(b) ? 50 : 0)))
        .slice(0, count);
    }
    const givenIds = new Set(fromHighCards.map((c) => c.id));
    const highRemaining = highSorted.filter((c) => !givenIds.has(c.id));

    low.hand = sortHand([...lowRemaining, ...fromHighCards], false);
    high.hand = sortHand([...highRemaining, ...fromLowCards], false);

    pairs.push({
      highPlayerId: high.id,
      highPlayerName: high.name,
      highRank,
      lowPlayerId: low.id,
      lowPlayerName: low.name,
      lowRank,
      count,
      fromLowCards,
      fromHighCards,
    });
    notes.push(
      count === 2
        ? `${low.name} donne ses 2 meilleures cartes à ${high.name} (qui en rend 2)`
        : `${low.name} donne sa meilleure carte à ${high.name} (qui en rend 1)`,
    );
  };

  executePair("Magnat", "Mendiant", 2);
  executePair("Riche", "Pauvre", 1);

  return { players: nextPlayers, pairs, notes };
}

export function performCardExchange(players: PlayerState[]): string[] {
  const { players: updated, notes } = applyCardExchange(players);
  updated.forEach((p, idx) => {
    const target = players[idx];
    if (target) target.hand = p.hand;
  });
  return notes;
}

export interface RoundScoreResult {
  players: PlayerState[];
  ordered: PlayerState[];
  fallenMagnatId: string | null;
}

export function scoreRound(updatedPlayers: PlayerState[], roundNumber: number): RoundScoreResult {
  const activeOnly = updatedPlayers.filter((p) => !p.eliminated);
  const eliminatedOnly = updatedPlayers.filter((p) => p.eliminated);
  const finished = activeOnly
    .filter((p) => p.finishOrder !== null)
    .sort((a, b) => (a.finishOrder ?? 99) - (b.finishOrder ?? 99));
  const remaining = activeOnly.filter((p) => p.finishOrder === null);
  const ordered = [...finished, ...remaining, ...eliminatedOnly];

  let fallenMagnatId: string | null = null;

  const scored = updatedPlayers.map((p) => {
    const place = ordered.findIndex((o) => o.id === p.id);
    const wasMagnat = roundNumber > 1 && p.socialRank === "Magnat";
    const isFallenMagnat = wasMagnat && place > 0;
    if (isFallenMagnat) {
      fallenMagnatId = p.id;
    }

    // Preserve the total of older rooms as their first known round, then append normally.
    const roundScores = p.roundScores
      ? [...p.roundScores]
      : Array.from({ length: Math.max(0, roundNumber - 1) }, (_, index) => (index === 0 ? p.score : 0));
    while (roundScores.length < roundNumber - 1) roundScores.push(0);
    roundScores[roundNumber - 1] = isFallenMagnat ? 0 : pointsForPlace(place, updatedPlayers.length);

    return {
      ...p,
      finishOrder: place + 1,
      roundScores,
      score: roundScores.reduce((total, points) => total + points, 0),
      socialRank: socialRankForPlace(place, updatedPlayers.length),
    };
  });

  return { players: scored, ordered, fallenMagnatId };
}