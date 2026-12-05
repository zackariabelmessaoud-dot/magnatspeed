import { CHARACTERS, CUSTOM_ID, characterFor, type CustomLook } from "@/data/characters";
import {
  applyCardExchange,
  canBeatPlay,
  createDeck,
  findStartingPlayerIndex,
  pickAiMove,
  rankLabel,
  scoreRound,
  sortHand,
  suitSymbol,
  type ExchangePair,
  type ExchangeSetup,
} from "./engine";
import type { GameSettings, PlayerState, Rank, SocialRank, TablePlay } from "./types";

/** One seat at the table: a person or an AI. */
export interface MatchSeat {
  id: string;
  name: string;
  characterId: string;
  isHuman: boolean;
  /** Picture and nickname of the custom 11th character. */
  custom?: CustomLook;
}

export type MatchEventKind =
  | "manche"
  | "distribution"
  | "pose"
  | "passe"
  | "revolution"
  | "contre-revolution"
  | "fin-manche"
  | "fin-partie";

/** Last thing that happened; the table plays its sound and banner when seq changes. */
export interface MatchEvent {
  seq: number;
  kind: MatchEventKind;
  banner: string | null;
  count?: number;
  rank?: Rank;
}

export interface ExchangeRequest {
  highId: string;
  lowId: string;
  highRank: SocialRank;
  lowRank: SocialRank;
  count: 1 | 2;
  /** null while a human still has to choose; [] lets the engine give the lowest cards. */
  chosen: string[] | null;
}

export type ExchangeState =
  | { mode: "pick"; requests: ExchangeRequest[] }
  | { mode: "summary"; pairs: ExchangePair[] };

export interface MatchState {
  round: number;
  players: PlayerState[];
  turnIndex: number;
  tablePlay: TablePlay | null;
  revolution: boolean;
  roundOver: boolean;
  fallenMagnatId: string | null;
  exchange: ExchangeState | null;
  lastAction: string;
  event: MatchEvent;
}

export type ExchangeView =
  | { mode: "pick"; setup: ExchangeSetup | null; waitingNames: string[] }
  | { mode: "summary"; pairs: ExchangePair[] };

/** What one player is allowed to see of the match. */
export interface MatchView extends Omit<MatchState, "exchange"> {
  exchange: ExchangeView | null;
}

/** People first, then AI characters nobody picked, up to `total` seats. */
export function fillSeatsWithBots(humans: MatchSeat[], total: number): MatchSeat[] {
  const used = new Set(humans.map((h) => h.characterId));
  const free = CHARACTERS.filter((c) => !used.has(c.id));
  const bots: MatchSeat[] = free.slice(0, Math.max(0, total - humans.length)).map((c, idx) => ({
    id: `bot-${idx}`,
    name: c.name,
    characterId: c.id,
    isHuman: false,
  }));
  return [...humans, ...bots];
}

function buildPlayers(seats: MatchSeat[]): PlayerState[] {
  return seats.map((seat) => ({
    id: seat.id,
    name: seat.name,
    character: characterFor(seat.characterId, seat.custom),
    isHuman: seat.isHuman,
    hand: [],
    score: 0,
    roundScores: [],
    socialRank: "Roturier",
    passed: false,
    finishOrder: null,
    eliminated: false,
  }));
}

function dealRound(prevPlayers: PlayerState[], roundNumber: number, includeJokers: boolean) {
  const deck = createDeck(includeJokers);
  const players: PlayerState[] = prevPlayers.map((p) => ({
    ...p,
    hand: [],
    passed: false,
    finishOrder: null,
    eliminated: false,
  }));
  deck.forEach((card, idx) => {
    const target = players[idx % players.length];
    if (target) target.hand.push(card);
  });
  for (const p of players) {
    p.hand = sortHand(p.hand, false);
  }
  return { players, starter: findStartingPlayerIndex(players, roundNumber) };
}

export function createMatch(seats: MatchSeat[], settings: GameSettings, seq = 1): MatchState {
  const dealt = dealRound(buildPlayers(seats), 1, settings.jokers);
  return {
    round: 1,
    players: dealt.players,
    turnIndex: dealt.starter,
    tablePlay: null,
    revolution: false,
    roundOver: false,
    fallenMagnatId: null,
    exchange: null,
    lastAction: "Manche 1 — C’est parti !",
    event: { seq, kind: "manche", banner: "Manche 1" },
  };
}

function findNextActiveIndex(list: PlayerState[], fromIndex: number): number {
  for (let step = 1; step <= list.length; step++) {
    const idx = (fromIndex + step) % list.length;
    const p = list[idx];
    if (p && p.finishOrder === null && !p.passed) return idx;
  }
  return -1;
}

/** Next seat clockwise that still holds cards (a finished leader hands the lead to their left). */
function nextUnfinishedIndex(list: PlayerState[], fromIndex: number): number {
  for (let step = 1; step <= list.length; step++) {
    const idx = (fromIndex + step) % list.length;
    if (list[idx]?.finishOrder === null) return idx;
  }
  return -1;
}

function finishRound(state: MatchState, updatedPlayers: PlayerState[], settings: GameSettings, revolution: boolean): MatchState {
  const { players, fallenMagnatId } = scoreRound(updatedPlayers, state.round);
  const last = state.round >= settings.totalRounds;
  return {
    ...state,
    players,
    revolution,
    fallenMagnatId,
    roundOver: true,
    event: {
      seq: state.event.seq + 1,
      kind: last ? "fin-partie" : "fin-manche",
      banner: last ? "COURONNEMENT FINAL !" : `FIN DE LA MANCHE ${state.round}`,
    },
  };
}

/** Returns the same state object when the move is not allowed. */
export function playCards(state: MatchState, playerId: string, cardIds: string[], settings: GameSettings): MatchState {
  if (state.exchange || state.roundOver) return state;
  const { players, tablePlay, revolution, round } = state;
  const playerIdx = state.turnIndex;
  const player = players[playerIdx];
  if (!player || player.id !== playerId || player.finishOrder !== null) return state;

  const idSet = new Set(cardIds);
  const cards = player.hand.filter((c) => idSet.has(c.id));
  if (cards.length === 0 || cards.length !== idSet.size) return state;
  const combo = canBeatPlay(cards, tablePlay, revolution, settings);
  if (!combo) return state;

  const nextHand = player.hand.filter((c) => !idSet.has(c.id));
  const finishedCount = players.filter((p) => p.finishOrder !== null).length;
  const justFinished = nextHand.length === 0;
  const newFinishOrder = justFinished ? finishedCount + 1 : null;

  const isEightStop = settings.eightStop && combo.effectiveRank === 8 && !combo.isSingleJoker && !combo.isDoubleJoker;
  const isFourOfAKind = settings.revolution && combo.count === 4;
  const nextRev = isFourOfAKind ? !revolution : revolution;
  const isThreeSpadesCounter = Boolean(tablePlay?.isSingleJoker && cards[0]?.rank === 3 && cards[0]?.suit === "spades");

  // Magnat fall: from round 2, someone else finishing first knocks the Magnat out of the round.
  const magnatDethroned = round > 1 && justFinished && newFinishOrder === 1 && player.socialRank !== "Magnat";

  const nextPlayers = players.map((p, idx) => {
    if (idx === playerIdx) {
      return { ...p, hand: sortHand(nextHand, nextRev), finishOrder: newFinishOrder };
    }
    if (magnatDethroned && p.socialRank === "Magnat") {
      return { ...p, hand: [], eliminated: true, finishOrder: players.length };
    }
    return {
      ...p,
      hand: sortHand(p.hand, nextRev),
      // As in the reference engine, a pass only lasts until someone plays again.
      passed: false,
    };
  });

  const cardText = cards.map((c) => `${rankLabel(c.rank)}${suitSymbol(c.suit)}`).join(" ");
  const lastAction = magnatDethroned ? `${player.name} détrône le Magnat !` : `${player.name} joue ${cardText}`;
  const seq = state.event.seq + 1;
  let event: MatchEvent;
  if (isFourOfAKind) {
    event = {
      seq,
      kind: nextRev ? "revolution" : "contre-revolution",
      banner: nextRev ? "RÉVOLUTION !" : "CONTRE-RÉVOLUTION !",
    };
  } else if (isEightStop) {
    event = { seq, kind: "pose", banner: "STOP DU 8 !", count: cards.length, rank: combo.effectiveRank };
  } else if (isThreeSpadesCounter) {
    event = { seq, kind: "pose", banner: "3 DE PIQUE !", count: cards.length, rank: 16 };
  } else {
    event = { seq, kind: "pose", banner: null, count: cards.length, rank: combo.effectiveRank };
  }

  const base: MatchState = { ...state, lastAction, event, revolution: nextRev };

  const stillPlaying = nextPlayers.filter((p) => p.finishOrder === null);
  if (stillPlaying.length <= 1) {
    return finishRound(base, nextPlayers, settings, nextRev);
  }

  if (isEightStop || isThreeSpadesCounter) {
    const nxt = justFinished ? nextUnfinishedIndex(nextPlayers, playerIdx) : playerIdx;
    return { ...base, players: nextPlayers, tablePlay: null, turnIndex: nxt === -1 ? 0 : nxt };
  }

  const newTablePlay: TablePlay = { ...combo, playerId: player.id };
  const nextIdx = findNextActiveIndex(nextPlayers, playerIdx);
  if (nextIdx === -1 || nextIdx === playerIdx) {
    const resetPlayers = nextPlayers.map((p) => ({ ...p, passed: false }));
    const leader = !justFinished ? playerIdx : nextUnfinishedIndex(resetPlayers, playerIdx);
    return { ...base, players: resetPlayers, tablePlay: null, turnIndex: leader === -1 ? 0 : leader };
  }
  return { ...base, players: nextPlayers, tablePlay: newTablePlay, turnIndex: nextIdx };
}

/** Returns the same state object when passing is not allowed. */
export function passTurn(state: MatchState, playerId: string): MatchState {
  if (state.exchange || state.roundOver) return state;
  const { players, tablePlay } = state;
  const playerIdx = state.turnIndex;
  const player = players[playerIdx];
  if (!player || player.id !== playerId || player.finishOrder !== null || !tablePlay) return state;

  const nextPlayers = players.map((p, idx) => (idx === playerIdx ? { ...p, passed: true } : p));
  const event: MatchEvent = { seq: state.event.seq + 1, kind: "passe", banner: null };

  const remainingActive = nextPlayers.filter((p) => p.finishOrder === null && !p.passed);
  const ownerIdx = nextPlayers.findIndex((p) => p.id === tablePlay.playerId);
  const ownerStillIn = ownerIdx !== -1 && nextPlayers[ownerIdx]?.finishOrder === null;

  if (remainingActive.length === 0 || (remainingActive.length === 1 && remainingActive[0]?.id === tablePlay.playerId)) {
    const resetPlayers = nextPlayers.map((p) => ({ ...p, passed: false }));
    const nextLeader = ownerStillIn ? ownerIdx : nextUnfinishedIndex(resetPlayers, ownerIdx === -1 ? playerIdx : ownerIdx);
    return {
      ...state,
      players: resetPlayers,
      tablePlay: null,
      turnIndex: nextLeader === -1 ? 0 : nextLeader,
      lastAction: "Pli remporté — nouvelle donne !",
      event,
    };
  }
  const nextIdx = findNextActiveIndex(nextPlayers, playerIdx);
  return {
    ...state,
    players: nextPlayers,
    turnIndex: nextIdx === -1 ? 0 : nextIdx,
    lastAction: `${player.name} passe`,
    event,
  };
}

/** Plays the AI seat whose turn it is; same state object when it is a person's turn. */
export function botMove(state: MatchState, settings: GameSettings): MatchState {
  if (state.exchange || state.roundOver) return state;
  const active = state.players[state.turnIndex];
  if (!active || active.isHuman || active.finishOrder !== null) return state;
  const move = pickAiMove(active.hand, state.tablePlay, state.revolution, settings, settings.difficulty);
  if (move) return playCards(state, active.id, move.map((c) => c.id), settings);
  if (state.tablePlay) return passTurn(state, active.id);
  const first = active.hand[0];
  return first ? playCards(state, active.id, [first.id], settings) : state;
}

function buildRequests(players: PlayerState[]): ExchangeRequest[] {
  const out: ExchangeRequest[] = [];
  const add = (highRank: SocialRank, lowRank: SocialRank, count: 1 | 2) => {
    const high = players.find((p) => p.socialRank === highRank);
    const low = players.find((p) => p.socialRank === lowRank);
    if (!high || !low || high.id === low.id || low.hand.length < count || high.hand.length < count) return;
    out.push({ highId: high.id, lowId: low.id, highRank, lowRank, count, chosen: high.isHuman ? null : [] });
  };
  add("Magnat", "Mendiant", 2);
  add("Riche", "Pauvre", 1);
  return out;
}

function resolveExchange(state: MatchState, requests: ExchangeRequest[]): MatchState {
  const choices: Record<string, string[]> = {};
  for (const r of requests) choices[r.highId] = r.chosen ?? [];
  const exchanged = applyCardExchange(state.players, [], choices);
  return {
    ...state,
    players: exchanged.players,
    exchange: { mode: "summary", pairs: exchanged.pairs },
    lastAction: exchanged.notes[0] ?? `Manche ${state.round} — Échange effectué !`,
  };
}

/** After a finished round: deals the next one (with exchanges), or a new match after the last. */
export function startNextRound(state: MatchState, settings: GameSettings): MatchState {
  if (!state.roundOver) return state;
  const seq = state.event.seq + 1;
  if (state.round >= settings.totalRounds) {
    const seats: MatchSeat[] = state.players.map((p) => ({
      id: p.id,
      name: p.name,
      characterId: p.character.id,
      isHuman: p.isHuman,
      ...(p.character.id === CUSTOM_ID ? { custom: { name: p.character.name, portrait: p.character.portrait } } : {}),
    }));
    return {
      ...createMatch(seats, settings),
      lastAction: "Nouvelle partie lancée !",
      event: { seq, kind: "distribution", banner: "Manche 1" },
    };
  }
  const round = state.round + 1;
  const dealt = dealRound(state.players, round, settings.jokers);
  const base: MatchState = {
    ...state,
    round,
    players: dealt.players,
    turnIndex: dealt.starter,
    tablePlay: null,
    revolution: false,
    roundOver: false,
    fallenMagnatId: null,
    exchange: null,
    lastAction: `Manche ${round} — C’est parti !`,
    event: { seq, kind: "distribution", banner: "ÉCHANGE DE CARTES" },
  };
  const requests = buildRequests(dealt.players);
  if (requests.length === 0) return { ...base, event: { seq, kind: "distribution", banner: `Manche ${round}` } };
  if (requests.some((r) => r.chosen === null)) {
    return { ...base, exchange: { mode: "pick", requests }, lastAction: "Échange de cartes en cours" };
  }
  return resolveExchange(base, requests);
}

/** The Magnat (2 cards) or the Riche (1 card) hands over the cards of their choice. */
export function submitExchange(state: MatchState, playerId: string, cardIds: string[]): MatchState {
  if (state.exchange?.mode !== "pick") return state;
  const request = state.exchange.requests.find((r) => r.highId === playerId && r.chosen === null);
  const player = state.players.find((p) => p.id === playerId);
  if (!request || !player) return state;
  const ids = [...new Set(cardIds)];
  if (ids.length !== request.count || !ids.every((id) => player.hand.some((c) => c.id === id))) return state;

  const requests = state.exchange.requests.map((r) => (r === request ? { ...r, chosen: ids } : r));
  if (requests.some((r) => r.chosen === null)) {
    return { ...state, exchange: { mode: "pick", requests } };
  }
  const resolved = resolveExchange(state, requests);
  return { ...resolved, event: { seq: state.event.seq + 1, kind: "distribution", banner: "ÉCHANGE DE CARTES" } };
}

export function finishExchange(state: MatchState): MatchState {
  if (state.exchange?.mode !== "summary") return state;
  return {
    ...state,
    exchange: null,
    event: { seq: state.event.seq + 1, kind: "manche", banner: `Manche ${state.round}` },
  };
}

/**
 * The match as one player may see it. With `secret`, other hands are hidden until
 * that player has emptied their own hand (spectator) or the round is over.
 */
export function viewFor(state: MatchState, meId: string | null, secret: boolean): MatchView {
  const me = state.players.find((p) => p.id === meId);
  const reveal = !secret || state.roundOver || Boolean(me && me.finishOrder !== null);
  const players = state.players.map((p) =>
    reveal || p.id === meId ? p : { ...p, hand: [], handCount: p.hand.length },
  );

  let exchange: ExchangeView | null = null;
  if (state.exchange?.mode === "pick") {
    const pending = state.exchange.requests.filter((r) => r.chosen === null);
    const mine = pending.find((r) => r.highId === meId);
    const low = mine ? state.players.find((p) => p.id === mine.lowId) : undefined;
    exchange = {
      mode: "pick",
      setup:
        mine && low
          ? {
              humanRole: "high",
              humanRank: mine.highRank,
              partnerName: low.name,
              requiredGiveCount: mine.count,
              incomingCards: sortHand(low.hand, false).slice(-mine.count),
              outgoingForcedCards: [],
            }
          : null,
      waitingNames: pending
        .filter((r) => r.highId !== meId)
        .map((r) => state.players.find((p) => p.id === r.highId)?.name ?? "…"),
    };
  } else if (state.exchange?.mode === "summary") {
    exchange = {
      mode: "summary",
      pairs: secret
        ? state.exchange.pairs.filter((p) => p.highPlayerId === meId || p.lowPlayerId === meId)
        : state.exchange.pairs,
    };
  }
  return { ...state, players, exchange };
}
