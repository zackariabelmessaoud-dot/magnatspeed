import type { Character } from "@/data/characters";

export type Suit = "spades" | "hearts" | "diamonds" | "clubs" | "joker";

// 3=3 ... 10=10, 11=V, 12=D, 13=R, 14=A, 15=2, 16=Joker
export type Rank = 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type Difficulty = "facile" | "normal" | "difficile";

export interface GameSettings {
  playerCount: 3 | 4 | 5 | 6;
  totalRounds: 1 | 3 | 5 | 7;
  difficulty: Difficulty;
  jokers: boolean;
  revolution: boolean;
  eightStop: boolean;
  threeOfSpades: boolean;
  animations: boolean;
  soundEffects: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  playerCount: 4,
  totalRounds: 3,
  difficulty: "normal",
  jokers: true,
  revolution: true,
  eightStop: true,
  threeOfSpades: true,
  animations: true,
  soundEffects: true,
};

export type SocialRank = "Magnat" | "Riche" | "Roturier" | "Pauvre" | "Mendiant";

export interface PlayerState {
  id: string;
  name: string;
  character: Character;
  isHuman: boolean;
  hand: Card[];
  /** Set when the hand is hidden from the viewer (online tables): the real number of cards. */
  handCount?: number;
  /** Total dérivé de roundScores ; conservé dans l’état pour l’affichage et les parties existantes. */
  score: number;
  /** Une entrée par manche terminée, dans l’ordre : manche 1, manche 2, etc. */
  roundScores: number[];
  socialRank: SocialRank;
  passed: boolean;
  finishOrder: number | null;
  eliminated: boolean;
}

export interface TablePlay {
  playerId: string;
  cards: Card[];
  effectiveRank: Rank;
  count: number;
  isDoubleJoker: boolean;
  isSingleJoker: boolean;
}