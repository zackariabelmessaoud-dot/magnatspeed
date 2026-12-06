import { BookOpen, Crown, Eye, FastForward, LogOut, RotateCcw, SlidersHorizontal, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import cardBackAsset from "@/assets/illustrated-back.webp.asset.json";
import { canBeatPlay, rankLabel, rankPlayersByScore, suitSymbol, totalScore } from "@/game/engine";
import type { MatchView } from "@/game/match";
import { soundEngine } from "@/game/sound";
import type { GameSettings } from "@/game/types";
import { useLayoutMode } from "@/hooks/use-layout-mode";
import { Button } from "@/components/ui/button";
import { PlayingCard } from "./PlayingCard";
import { RulesModal } from "./RulesModal";
import { followingSeat, usesLargeOnlineLayout } from "./table-presentation";

/** What the table needs to show and play a match, solo or online. */
export interface TableController {
  view: MatchView;
  meId: string;
  online: boolean;
  /** Host decides when the next round starts and closes the exchange summary. */
  isHost: boolean;
  /** "main" plays AI seats promptly; "backup" only steps in if the host's screen stalls. */
  botDriver: "main" | "backup" | "none";
  busy?: boolean;
  play: (cardIds: string[]) => void;
  pass: () => void;
  exchange: (cardIds: string[]) => void;
  finishExchange: () => void;
  nextRound: () => void;
  runBot: () => void;
}

interface GameTableProps {
  controller: TableController;
  settings: GameSettings;
  onOpenSettings: () => void;
  onExit: () => void;
}

const PANEL_COLORS = ["var(--electric-yellow)", "var(--royal-blue)", "var(--emerald-teal)", "var(--crimson)", "oklch(0.62 0.14 205)"];
const HIERARCHY_NORMAL = ["3", "4", "5", "6", "7", "8", "9", "10", "V", "D", "R", "A", "2", "★"];
const HIERARCHY_REV = ["2", "A", "R", "D", "V", "10", "9", "8", "7", "6", "5", "4", "3", "★"];

export function GameTable({ controller, settings, onOpenSettings, onExit }: GameTableProps) {
  const layoutMode = useLayoutMode();
  const mobile = layoutMode === "mobile";
  const { view, meId, online, isHost, busy = false } = controller;
  const { round, players, turnIndex, tablePlay, revolution, roundOver, fallenMagnatId, lastAction } = view;
  const largeOnlinePc = usesLargeOnlineLayout(online, layoutMode, players.length);
  const nextSeatId = !roundOver && !view.exchange ? followingSeat(players, turnIndex) : null;
  const exchangePhase = view.exchange;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [fastForward, setFastForward] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [spectator, setSpectator] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(!settings.soundEffects);
  const [sfxVol, setSfxVol] = useState(70);
  const [musicVol, setMusicVol] = useState(55);

  const totalRounds = settings.totalRounds;
  const sfxEnabled = !sfxMuted;
  const meIdx = Math.max(0, players.findIndex((p) => p.id === meId));
  const human = players[meIdx]!;
  const opponents = [...players.slice(meIdx + 1), ...players.slice(0, meIdx)];
  const activePlayer = players[turnIndex];
  const isHumanTurn = Boolean(
    !exchangePhase && activePlayer?.id === meId && !roundOver && activePlayer.finishOrder === null && !busy,
  );
  const pickSetup = exchangePhase?.mode === "pick" ? exchangePhase.setup : null;
  const isHumanPickingExchange = Boolean(pickSetup) && !busy;

  // Sound and banner for each new thing that happens at the table.
  const lastSeq = useRef<number | null>(null);
  const sfxRef = useRef(sfxEnabled);
  sfxRef.current = sfxEnabled;
  useEffect(() => {
    const e = view.event;
    if (lastSeq.current === e.seq) return;
    const first = lastSeq.current === null;
    lastSeq.current = e.seq;
    setSelectedIds([]);
    if (e.banner) setBanner(e.banner);
    if (first) return;
    const on = sfxRef.current;
    switch (e.kind) {
      case "pose":
        soundEngine.playSfx("pose", on, { count: e.count ?? 1, rank: e.rank ?? 3 });
        break;
      case "passe":
      case "revolution":
      case "contre-revolution":
      case "distribution":
        soundEngine.playSfx(e.kind, on);
        break;
      case "fin-partie":
        soundEngine.playSfx("fin", on);
        break;
      case "fin-manche": {
        const rank = view.players.find((p) => p.id === meId)?.socialRank;
        soundEngine.playSfx(rank === "Magnat" ? "magnat" : rank === "Mendiant" ? "defaite" : "victoire", on);
        break;
      }
      default:
        break;
    }
  }, [view.event, view.players, meId]);

  // Leaving the table or muting effects cuts any revolution refrain still playing.
  useEffect(() => {
    if (sfxMuted) soundEngine.stopEventSample();
  }, [sfxMuted]);
  useEffect(() => () => soundEngine.stopEventSample(), []);

  useEffect(() => {
    if (!roundOver) setSpectator(false);
  }, [roundOver]);

  useEffect(() => {
    if (!banner) return;
    const t = window.setTimeout(() => setBanner(null), 1600);
    return () => window.clearTimeout(t);
  }, [banner]);

  // AI seats: played after a short pause so everyone can follow.
  const { botDriver, runBot } = controller;
  const botTurn = Boolean(!roundOver && !exchangePhase && activePlayer && !activePlayer.isHuman && activePlayer.finishOrder === null);
  useEffect(() => {
    if (!botTurn || botDriver === "none") return;
    const delay = (fastForward ? 260 : 850) + (botDriver === "backup" ? 4000 : 0);
    const timer = window.setTimeout(runBot, delay);
    return () => window.clearTimeout(timer);
  }, [botTurn, botDriver, runBot, fastForward, view.event.seq, turnIndex]);

  const selectedCards = useMemo(
    () => human.hand.filter((c) => selectedIds.includes(c.id)),
    [human.hand, selectedIds],
  );

  const validSelection = useMemo(
    () => (isHumanTurn ? canBeatPlay(selectedCards, tablePlay, revolution, settings) : null),
    [isHumanTurn, selectedCards, tablePlay, revolution, settings],
  );

  const confirmHumanExchange = () => {
    if (!pickSetup || selectedIds.length !== pickSetup.requiredGiveCount) return;
    controller.exchange(selectedIds);
    setSelectedIds([]);
  };

  const toggleCard = (id: string) => {
    if (isHumanPickingExchange && pickSetup) {
      const max = pickSetup.requiredGiveCount;
      soundEngine.playSfx("tour", sfxEnabled);
      setSelectedIds((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= max) return [...prev.slice(1), id];
        return [...prev, id];
      });
      return;
    }
    if (!isHumanTurn) return;
    soundEngine.playSfx("tour", sfxEnabled);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const sortedStandings = useMemo(() => rankPlayersByScore(players), [players]);

  return (
    <div
      data-layout={layoutMode}
      data-seats={largeOnlinePc ? players.length : undefined}
      className={`${largeOnlinePc ? "p5-large-online" : ""} p5-royal-table-bg relative flex flex-col justify-between overflow-hidden ${
        mobile ? "p5-mobile-table h-dvh pb-12" : "min-h-screen pb-14"
      } ${settings.animations ? "" : "p5-reduce-motion"}`}
    >
      {/* Gold-trimmed dark diagonal geometric accents matching P5R reference */}
      <div
        className="pointer-events-none absolute top-0 right-0 h-56 w-[55%] bg-background/95"
        style={{
          clipPath: "polygon(18% 0, 100% 0, 100% 78%, 0 38%)",
          borderBottom: "4px solid var(--royal-gold)",
        }}
      />
      <div
        className="pointer-events-none absolute bottom-12 left-0 h-44 w-[48%] bg-background/95"
        style={{
          clipPath: "polygon(0 25%, 100% 82%, 100% 100%, 0 100%)",
          borderTop: "4px solid var(--royal-gold)",
        }}
      />

      {/* Top HUD Bar */}
      <header className={`relative z-10 flex shrink-0 items-center justify-between border-b-2 border-royal-gold/70 bg-background/95 ${mobile ? "px-2 py-1.5" : "px-4 py-2.5 sm:px-6"}`}>
        <div>
          <div className={`font-display leading-none italic text-foreground ${mobile ? "text-xl" : "text-2xl"}`}>MAGNAT</div>
          <div className={`font-bold tracking-[0.22em] text-muted-foreground ${mobile ? "text-[7px]" : "text-[9px]"}`}>THE CROWN IS YOURS</div>
        </div>

        <div className="hidden items-center gap-3 text-[11px] font-bold tracking-widest text-muted-foreground sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-teal" />
          <span>{online ? "TABLE EN LIGNE" : "PARTIE SOLO"}</span>
          <span>|</span>
          <span>IA · {settings.difficulty.toUpperCase()}</span>
          {revolution && (
            <span className="bg-primary px-2 py-0.5 text-primary-foreground">RÉVOLUTION ACTIVE</span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSfxMuted((m) => !m)}
            aria-label="Activer ou couper les effets sonores"
            className="text-muted-foreground hover:text-foreground"
          >
            {sfxMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Ouvrir les paramètres"
            className="text-muted-foreground hover:text-foreground"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Table Canvas */}
      <main className={`table-canvas relative z-10 mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col ${mobile ? "justify-start gap-2 overflow-hidden p-2" : "justify-between gap-4 p-3 sm:p-5"}`}>
        {/* Audio sliders + Card Hierarchy Bar */}
        <div className={`table-hud ${mobile ? "shrink-0" : "space-y-2"}`}>
          <div className={`${mobile ? "hidden" : "flex"} flex-wrap items-center justify-between gap-3 text-xs font-bold`}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSfxMuted((m) => !m)}
                className="bg-foreground px-3 py-1 text-background"
              >
                EFFETS : {sfxMuted ? "NON" : "OUI"}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={sfxVol}
                aria-label="Volume des effets sonores"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSfxVol(v);
                  soundEngine.setSfxVolume(v / 100);
                }}
                className="w-24 accent-primary"
              />
            </div>
            <div className="flex items-center gap-3">
              <span className="bg-foreground px-3 py-1 text-background">MUSIQUE</span>
              <input
                type="range"
                min={0}
                max={100}
                value={musicVol}
                aria-label="Volume de la musique"
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setMusicVol(v);
                  soundEngine.setMusicVolume(v / 100);
                }}
                className="w-24 accent-primary"
              />
            </div>
          </div>

          <div className={`flex items-center justify-between gap-1 border border-foreground/80 bg-card font-bold ${mobile ? "px-1 py-0.5" : "overflow-x-auto px-3 py-1.5 text-xs"}`}>
            <span className={`tracking-widest text-muted-foreground ${mobile ? "text-[7px]" : "text-[10px]"}`}>FAIBLE</span>
            {(revolution ? HIERARCHY_REV : HIERARCHY_NORMAL).map((item) => (
              <span
                key={item}
                className={`font-display ${mobile ? "text-[10px]" : "px-1 text-sm"} ${
                  item === "8" || item === "★" ? "text-primary" : "text-foreground"
                }`}
              >
                {item}
              </span>
            ))}
            <span className={`tracking-widest text-muted-foreground ${mobile ? "text-[7px]" : "text-[10px]"}`}>FORT</span>
          </div>
        </div>

        {/* Opponents Comic-Panel Row */}
        <div className={`table-opponents relative grid shrink-0 ${mobile ? "grid-cols-3 gap-1" : "grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"}`}>
          <div className={`col-span-full flex items-center justify-between px-1 font-bold tracking-widest ${mobile ? "pb-0.5 text-[9px]" : "text-xs"}`}>
            <span className={`font-display italic text-foreground ${mobile ? "text-sm" : "text-xl"}`}>01 / THE TABLE</span>
            <span className={`font-display italic text-foreground ${mobile ? "text-base" : "text-2xl"}`}>
              MANCHE <span className="text-primary">0{round}</span> / 0{totalRounds}
            </span>
          </div>

          {opponents.map((opp, i) => {
            const isCurrent = players[turnIndex]?.id === opp.id && !roundOver;
            const seatOrder = players.findIndex((p) => p.id === opp.id) + 1;
            const bg = PANEL_COLORS[i % PANEL_COLORS.length]!;
            return (
              <div
                key={opp.id}
                data-seat-order={largeOnlinePc ? seatOrder : undefined}
                aria-current={largeOnlinePc && isCurrent && !exchangePhase ? "true" : undefined}
                className={`table-opponent relative overflow-hidden border-2 transition-transform ${
                  isCurrent
                    ? `${mobile ? "" : "scale-[1.02]"} border-royal-gold ring-2 ring-electric-yellow`
                    : "border-background"
                }`}
                style={{ backgroundColor: bg }}
              >
                <div className={`table-opponent-body relative flex items-center justify-between ${mobile ? "h-16 gap-1 px-1 py-1" : "h-56 gap-3 px-3 py-2 sm:h-64"}`}>
                  <div className={`table-opponent-badge relative z-10 min-w-0 flex-1 border-2 border-foreground bg-background text-foreground ${mobile ? "px-1.5 py-1" : "p5-badge px-3 py-2"}`}>
                    {largeOnlinePc && (
                      <div className="table-seat-label flex items-center justify-between gap-1 text-[10px] font-bold text-electric-yellow">
                        <span>ORDRE {seatOrder}</span>
                        {!exchangePhase && !roundOver && (isCurrent ? <span>À SON TOUR</span> : nextSeatId === opp.id ? <span title="Prochain siège après une pose ; un passe ou une coupe peut changer la suite">SUIVANT →</span> : null)}
                      </div>
                    )}
                    <div title={largeOnlinePc ? opp.name : undefined} className={`truncate font-bold tracking-widest text-emerald-teal ${mobile ? "text-[8px]" : "text-[10px]"}`}>{opp.name}</div>
                    <div className={`font-display truncate leading-tight ${mobile ? "text-[11px]" : "text-sm"}`}>{opp.socialRank}</div>
                    <div className={`mt-0.5 flex items-baseline text-muted-foreground ${mobile ? "gap-1 text-[9px]" : "gap-1.5 text-[10px]"}`}>
                      {(opp.handCount ?? opp.hand.length) > 0 && (
                        <img src={cardBackAsset.url} alt="Dos de carte" className={`${mobile ? "h-4" : "h-9"} w-auto self-center object-contain`} />
                      )}
                      {!mobile && <span>Cartes</span>}
                      <span className={`font-display leading-none text-foreground ${mobile ? "text-base" : "text-xl"}`}>{opp.handCount ?? opp.hand.length}</span>
                    </div>
                  </div>

                  <div className={`relative z-10 flex h-full shrink-0 items-center justify-end ${mobile ? "max-w-11" : ""}`}>
                    <img
                      src={opp.character.portrait}
                      alt={opp.name}
                      decoding="async"
                      className="aspect-[8/9] h-full w-auto border-2 border-background bg-background object-cover object-top shadow-[4px_4px_0_oklch(0_0_0/80%)]"
                    />
                  </div>

                  {opp.passed && (
                    <span className="absolute top-2 left-2 z-20 bg-background/95 px-2 py-0.5 text-[10px] font-bold text-primary">
                      PASSE
                    </span>
                  )}
                  {opp.finishOrder !== null && (
                    <span className="absolute top-2 left-2 z-20 bg-electric-yellow px-2 py-0.5 text-[10px] font-bold text-background">
                      #{opp.finishOrder} TERMINÉ
                    </span>
                  )}
                </div>
                {spectator && opp.hand.length > 0 && (
                  <div aria-label={`Main de ${opp.name}`} className="flex flex-wrap justify-center gap-2 bg-background/95 p-3">
                    {opp.hand.map((c) => (
                      <PlayingCard key={c.id} card={c} inHand disabled />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Center Play Arena */}
        <div className={`table-arena relative flex flex-col items-center justify-center border-2 border-royal-gold/60 bg-background/75 backdrop-blur-xs ${mobile ? `${exchangePhase ? "min-h-36 overflow-y-auto pt-4" : "min-h-28 max-h-40 overflow-hidden py-3"} p5-mobile-arena flex-1 px-2` : "min-h-44 px-4 py-5"}`}>
          {mobile && !banner && (
            <span className="absolute left-2 top-1 text-[7px] font-bold tracking-[0.2em] text-royal-gold">
              {exchangePhase ? "PHASE D’ÉCHANGE" : "DERNIER COUP"}
            </span>
          )}
          {banner && !exchangePhase && (
            <div className={`p5-badge absolute z-20 border-2 border-foreground bg-foreground text-background ${mobile ? "top-1 px-3 py-1" : "top-3 px-6 py-1.5"}`}>
              <span className={`font-display italic tracking-wider ${mobile ? "text-lg" : "text-2xl sm:text-3xl"}`}>{banner}</span>
            </div>
          )}

          {exchangePhase?.mode === "pick" && !pickSetup ? (
            <div className="flex w-full max-w-xl flex-col items-center gap-2 text-center">
              <div className="bg-electric-yellow px-3 py-0.5 text-[11px] font-bold tracking-widest text-background">
                ÉCHANGE DE MANCHE {round}
              </div>
              <p className="text-sm font-bold text-foreground">
                En attente de {exchangePhase.waitingNames.join(" et ") || "l’échange"}…
              </p>
            </div>
          ) : exchangePhase?.mode === "pick" && pickSetup ? (
            <div className={`flex w-full max-w-xl flex-col items-center text-center ${mobile ? "gap-1.5" : "gap-3"}`}>
              <div className={`bg-electric-yellow px-3 py-0.5 font-bold tracking-widest text-background ${mobile ? "text-[9px]" : "text-[11px]"}`}>
                ÉCHANGE DE MANCHE {round} · VOUS ÊTES {pickSetup.humanRank.toUpperCase()}
              </div>
              <p className={`font-bold text-foreground ${mobile ? "text-[11px]" : "text-xs sm:text-sm"}`}>
                {pickSetup.partnerName} vous donne{" "}
                {pickSetup.requiredGiveCount === 2 ? "ses 2 meilleures cartes" : "sa meilleure carte"} :
              </p>
              <div className="flex items-center justify-center gap-2">
                {pickSetup.incomingCards.map((c) => (
                  <PlayingCard key={c.id} card={c} compact disabled />
                ))}
              </div>
              <p className={`text-muted-foreground ${mobile ? "text-[10px] leading-tight" : "text-xs"}`}>
                Sélectionnez{" "}
                <strong className="text-electric-yellow">
                  {pickSetup.requiredGiveCount} carte{pickSetup.requiredGiveCount > 1 ? "s" : ""}
                </strong>{" "}
                de votre choix dans votre main à lui rendre ({selectedIds.length}/{pickSetup.requiredGiveCount}).
              </p>
              <button
                type="button"
                disabled={selectedIds.length !== pickSetup.requiredGiveCount}
                onClick={confirmHumanExchange}
                className={`font-display bg-primary italic ${mobile ? "min-h-10 w-full px-3 py-1.5 text-base" : "px-6 py-2 text-lg"} tracking-wider text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40`}
              >
                CONFIRMER L’ÉCHANGE ({selectedIds.length}/{pickSetup.requiredGiveCount})
              </button>
            </div>
          ) : exchangePhase?.mode === "summary" ? (
            <div className={`flex w-full max-w-xl flex-col items-center text-center ${mobile ? "gap-1.5" : "gap-3"}`}>
              <div className={`bg-electric-yellow px-3 py-0.5 font-bold tracking-widest text-background ${mobile ? "text-[9px]" : "text-[11px]"}`}>
                ÉCHANGES DE MANCHE {round}
              </div>
              <div className={`w-full text-left ${mobile ? "space-y-1 text-[10px]" : "space-y-2 text-xs"}`}>
                {exchangePhase.pairs.map((pair) => (
                  <div
                    key={`${pair.highPlayerId}-${pair.lowPlayerId}`}
                    className={`flex flex-wrap items-center justify-between border border-border bg-card/90 ${mobile ? "gap-x-2 gap-y-0.5 px-2 py-1" : "gap-2 px-3 py-2"}`}
                  >
                    <div>
                      <span className="font-bold text-foreground">{pair.lowPlayerName}</span>{" "}
                      <span className="text-muted-foreground">({pair.lowRank})</span> →{" "}
                      <span className="font-bold text-electric-yellow">{pair.highPlayerName}</span>{" "}
                      <span className="text-muted-foreground">({pair.highRank})</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 font-bold">
                      <span className="text-primary">
                        Donne : {pair.fromLowCards.map((c) => `${rankLabel(c.rank)}${suitSymbol(c.suit)}`).join(" ")}
                      </span>
                      <span className="text-muted-foreground">|</span>
                      <span className="text-emerald-teal">
                        Reçoit : {pair.fromHighCards.map((c) => `${rankLabel(c.rank)}${suitSymbol(c.suit)}`).join(" ")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              {isHost ? (
              <button
                type="button"
                disabled={busy}
                onClick={controller.finishExchange}
                className={`font-display bg-emerald-teal italic tracking-wider text-background transition-opacity hover:opacity-90 ${mobile ? "min-h-10 w-full px-3 py-1.5 text-base" : "px-6 py-2 text-lg"}`}
              >
                COMMENCER LA MANCHE {round}
              </button>
              ) : (
                <p className="text-xs font-bold text-muted-foreground">L’hôte va lancer la manche…</p>
              )}
            </div>
          ) : tablePlay ? (
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center justify-center gap-2">
                {tablePlay.cards.map((c) => (
                  <PlayingCard key={c.id} card={c} compact disabled />
                ))}
              </div>
              <div className={`font-bold tracking-widest text-muted-foreground ${mobile ? "text-[10px]" : "text-xs"}`}>{lastAction}</div>
            </div>
          ) : (
            <div className="text-center">
              <div className={`font-display italic text-muted-foreground ${mobile ? "text-xl" : "text-2xl"}`}>TABLE LIBRE</div>
              <div className={`mt-1 font-semibold text-foreground ${mobile ? "text-[10px]" : "text-xs"}`}>{lastAction}</div>
            </div>
          )}
        </div>

        {/* Bottom Player Hand & Controls */}
        <div className={`table-bottom ${mobile ? "mt-auto grid shrink-0 grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] items-end gap-x-2 gap-y-1 border-t border-royal-gold/60 bg-background/45 px-1 pt-1" : "grid grid-cols-1 items-end gap-4 lg:grid-cols-12"}`}>
          {/* Player Badge */}
          <div aria-current={largeOnlinePc && isHumanTurn ? "true" : undefined} data-seat-order={largeOnlinePc ? meIdx + 1 : undefined} className={`table-self flex min-w-0 items-center ${mobile ? "gap-1" : "gap-3 lg:col-span-6"}`}>
            <div className={`aspect-[8/9] shrink-0 overflow-hidden border-2 border-royal-gold bg-background shadow-[4px_4px_0_oklch(0_0_0/80%)] ${mobile ? "h-14" : "h-40 sm:h-48"}`}>
              <img src={human.character.portrait} alt={human.name} decoding="async" className="h-full w-full object-cover object-top" />
            </div>
            <div className={`min-w-0 border-2 border-foreground bg-primary text-primary-foreground ${mobile ? "px-1 py-1" : "p5-badge px-3 py-2"}`}>
              {largeOnlinePc && <div className="text-[10px] font-bold text-electric-yellow">ORDRE {meIdx + 1}{isHumanTurn ? " · À VOUS DE JOUER" : nextSeatId === meId ? " · SUIVANT →" : ""}</div>}
              <div className={`flex items-center gap-1 truncate font-bold ${mobile ? "text-[8px]" : "text-[10px]"}`}>
                <Crown className="h-3 w-3 shrink-0 text-electric-yellow" /> VOUS · {human.name}
              </div>
              <div className={`font-display truncate ${mobile ? "text-[11px]" : "text-sm"}`}>{human.socialRank} · {totalScore(human)} pts</div>
              <div className={`font-bold ${mobile ? "text-[8px]" : "text-[10px]"}`}>Reste {human.hand.length} cartes</div>
            </div>
          </div>

          {/* Full-width hand: wrap complete cards instead of scrolling. */}
          <div className={`table-hand order-first min-w-0 ${mobile ? "col-span-full" : "lg:col-span-12"}`}>
            <div className={`flex items-center justify-between font-bold tracking-widest text-muted-foreground ${mobile ? "mb-0.5 text-[9px]" : "mb-1 text-[10px]"}`}>
              <span>VOTRE MAIN</span>
              {mobile && selectedIds.length > 0 && (
                <span className="text-electric-yellow">{selectedIds.length} SÉLECTIONNÉE{selectedIds.length > 1 ? "S" : ""}</span>
              )}
              {human.finishOrder !== null && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={spectator}
                  onClick={() => setSpectator((s) => !s)}
                  className="flex items-center gap-1 text-electric-yellow"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {spectator ? "MASQUER LES MAINS" : "MODE SPECTATEUR"}
                </Button>
              )}
            </div>
            <div data-player-hand className={`flex flex-wrap items-end justify-center ${mobile ? "content-center gap-x-0.5 gap-y-2 px-0.5 pt-2 pb-1" : "gap-x-1 gap-y-6 px-1 pt-6 pb-2 sm:justify-start"}`}>
              {human.hand.length > 0 ? (
                human.hand.map((card) => (
                  <PlayingCard
                    key={card.id}
                    card={card}
                    inHand
                    selected={selectedIds.includes(card.id)}
                    disabled={!isHumanTurn && !isHumanPickingExchange}
                    onClick={() => toggleCard(card.id)}
                  />
                ))
              ) : (
                <div className="py-6 text-sm font-bold text-electric-yellow">
                  Vous avez vidé votre main ! (#{human.finishOrder})
                </div>
              )}
            </div>
          </div>

          {/* Action Stack */}
          <div className={`table-actions ${mobile ? "grid grid-cols-2 gap-1" : "flex flex-col gap-2 lg:col-span-6"}`}>
            <div className={`font-bold tracking-widest text-emerald-teal ${mobile ? "col-span-full text-[8px]" : "text-xs"}`}>
              {isHumanPickingExchange
                ? "CHOISISSEZ VOS CARTES"
                : exchangePhase
                  ? "ÉCHANGE EN COURS"
                  : isHumanTurn
                    ? "À VOUS DE JOUER"
                    : roundOver
                      ? "MANCHE TERMINÉE"
                      : `TOUR DE ${activePlayer?.name ?? "..."}`}
            </div>
            <button
              type="button"
              disabled={!validSelection}
              onClick={() => {
                controller.play(selectedCards.map((c) => c.id));
                setSelectedIds([]);
              }}
              className={`font-display w-full bg-emerald-teal italic tracking-wider text-background transition-opacity hover:opacity-90 disabled:opacity-35 ${mobile ? "py-1 text-sm" : "py-2.5 text-xl"}`}
            >
              JOUER
            </button>
            <button
              type="button"
              disabled={!isHumanTurn || !tablePlay}
              onClick={() => {
                controller.pass();
                setSelectedIds([]);
              }}
              className={`font-display w-full border border-foreground bg-background italic tracking-wider text-foreground transition-colors hover:bg-foreground hover:text-background disabled:opacity-35 ${mobile ? "py-1 text-sm" : "py-2 text-lg"}`}
            >
              PASSER
            </button>
            <div className={`grid grid-cols-3 font-bold ${mobile ? "col-span-full gap-1 text-[7px]" : "gap-1.5 pt-1 text-[10px]"}`}>
              <button
                type="button"
                onClick={() => setFastForward((f) => !f)}
                className={`flex items-center justify-center gap-1 border ${mobile ? "py-1" : "py-1.5"} ${
                  fastForward ? "border-electric-yellow text-electric-yellow" : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                <FastForward className="h-3 w-3" /> AV. RAP.
              </button>
              <button
                type="button"
                onClick={() => setShowRules(true)}
                className={`flex items-center justify-center gap-1 border border-border text-muted-foreground hover:text-foreground ${mobile ? "py-1" : "py-1.5"}`}
              >
                <BookOpen className="h-3 w-3" /> RÈGLES
              </button>
              <button
                type="button"
                onClick={onExit}
                className={`flex items-center justify-center gap-1 border border-border text-muted-foreground hover:text-primary ${mobile ? "py-1" : "py-1.5"}`}
              >
                <LogOut className="h-3 w-3" /> QUITTER
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Round / Match Summary Modal */}
      {roundOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-xs">
          <div className="table-results w-full max-w-md border-2 border-foreground bg-background p-6 shadow-[8px_8px_0_var(--crimson)]">
            <p className="text-[11px] font-bold tracking-[0.2em] text-electric-yellow">
              {round >= totalRounds ? "CLASSEMENT FINAL" : `MANCHE ${round} / ${totalRounds}`}
            </p>
            <h2 className="font-display mt-1 text-4xl italic text-foreground">
              {round >= totalRounds ? "LE SOUVERAIN DE LA TABLE" : "RÉSULTATS DE LA MANCHE"}
            </h2>

            <div className="mt-5 space-y-2">
              {sortedStandings.map((p, idx) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between border p-2.5 ${
                    idx === 0 ? "border-electric-yellow bg-primary/20" : "border-border bg-card"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-display text-xl text-electric-yellow">#{idx + 1}</span>
                    <img src={p.character.portrait} alt={p.name} className="h-12 w-7 bg-background object-contain" />
                    <div>
                      <div className="text-sm font-bold text-foreground">{p.name}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {p.socialRank}
                        {fallenMagnatId === p.id && (
                          <span className="ml-1.5 font-bold text-primary">· CHUTE DU MAGNAT (0 PT CETTE MANCHE)</span>
                        )}
                      </div>
                      {(p.roundScores?.length ?? 0) > 0 && (
                        <div className="text-[10px] text-muted-foreground">
                          {p.roundScores.map((pts, i) => `M${i + 1} : ${pts}`).join(" · ")}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="font-display text-xl text-foreground">{totalScore(p)} PTS</div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex gap-2">
              {isHost ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  controller.nextRound();
                }}
                className="font-display flex flex-1 items-center justify-center gap-2 bg-primary py-3 text-xl italic text-primary-foreground"
              >
                <RotateCcw className="h-4 w-4" />
                {round >= totalRounds ? "REJOUER" : `MANCHE ${round + 1}`}
              </button>
              ) : (
                <p className="flex flex-1 items-center text-xs font-bold text-muted-foreground">
                  L’hôte lance la suite…
                </p>
              )}
              <button
                type="button"
                onClick={onExit}
                className="border border-foreground px-4 py-3 text-xs font-bold text-foreground hover:bg-foreground hover:text-background"
              >
                MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}