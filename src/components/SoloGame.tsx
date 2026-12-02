import { useCallback, useMemo, useState } from "react";
import { CUSTOM_ID, type Character } from "@/data/characters";
import {
  botMove,
  createMatch,
  fillSeatsWithBots,
  finishExchange,
  passTurn,
  playCards,
  startNextRound,
  submitExchange,
  viewFor,
} from "@/game/match";
import type { GameSettings } from "@/game/types";
import { GameTable, type TableController } from "./GameTable";

interface SoloGameProps {
  playerCharacter: Character;
  settings: GameSettings;
  onOpenSettings: () => void;
  onExit: () => void;
}

const ME = "human";

export function SoloGame({ playerCharacter, settings, onOpenSettings, onExit }: SoloGameProps) {
  const [state, setState] = useState(() =>
    createMatch(
      fillSeatsWithBots([{ id: ME, name: playerCharacter.name, characterId: playerCharacter.id, isHuman: true, ...(playerCharacter.id === CUSTOM_ID ? { custom: { name: playerCharacter.name, portrait: playerCharacter.portrait } } : {}) }], settings.playerCount),
      settings,
    ),
  );

  const runBot = useCallback(() => setState((s) => botMove(s, settings)), [settings]);

  const controller = useMemo<TableController>(
    () => ({
      view: viewFor(state, ME, false),
      meId: ME,
      online: false,
      isHost: true,
      botDriver: "main",
      play: (ids) => setState((s) => playCards(s, ME, ids, settings)),
      pass: () => setState((s) => passTurn(s, ME)),
      exchange: (ids) => setState((s) => submitExchange(s, ME, ids)),
      finishExchange: () => setState((s) => finishExchange(s)),
      nextRound: () => setState((s) => startNextRound(s, settings)),
      runBot,
    }),
    [state, settings, runBot],
  );

  return <GameTable controller={controller} settings={settings} onOpenSettings={onOpenSettings} onExit={onExit} />;
}
