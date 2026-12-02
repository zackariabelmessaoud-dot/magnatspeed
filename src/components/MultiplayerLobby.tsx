import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ArrowRight, Bot, Copy, Crown, Loader2, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CUSTOM_ID, characterFor, type Character } from "@/data/characters";
import { fillSeatsWithBots } from "@/game/match";
import { normalizeRoomCode } from "@/game/room";
import type { GameSettings } from "@/game/types";
import { useRoom, type RoomTicket } from "@/hooks/use-room";
import {
  actInRoomFn,
  createRoomFn,
  joinRoomFn,
  leaveRoomFn,
  setSeatCountFn,
  startRoomFn,
} from "@/lib/rooms.functions";
import type { RoomAction } from "@/game/room";
import { GameTable, type TableController } from "./GameTable";

interface MultiplayerLobbyProps {
  playerCharacter: Character;
  settings: GameSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
}

const TICKET_KEY = "magna_room_ticket_v1";

function errorText(err: unknown) {
  return err instanceof Error && err.message ? err.message : "Connexion impossible, réessayez.";
}

export function MultiplayerLobby({ playerCharacter, settings, onBack, onOpenSettings, onExit }: MultiplayerLobbyProps) {
  const [ticket, setTicket] = useState<RoomTicket | null>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(TICKET_KEY);
      if (raw) setTicket(JSON.parse(raw) as RoomTicket);
    } catch {
      // ignore storage errors
    }
  }, []);

  const enter = (t: RoomTicket | null) => {
    setTicket(t);
    try {
      if (t) window.sessionStorage.setItem(TICKET_KEY, JSON.stringify(t));
      else window.sessionStorage.removeItem(TICKET_KEY);
    } catch {
      // ignore storage errors
    }
  };

  if (ticket) {
    return (
      <RoomScreen
        key={ticket.token}
        ticket={ticket}
        onLeave={() => enter(null)}
        onOpenSettings={onOpenSettings}
        onExit={() => {
          enter(null);
          onExit();
        }}
      />
    );
  }
  return <EntryScreen playerCharacter={playerCharacter} settings={settings} onBack={onBack} onEnter={enter} />;
}

function EntryScreen({
  playerCharacter,
  settings,
  onBack,
  onEnter,
}: {
  playerCharacter: Character;
  settings: GameSettings;
  onBack: () => void;
  onEnter: (t: RoomTicket) => void;
}) {
  const createRoom = useServerFn(createRoomFn);
  const joinRoom = useServerFn(joinRoomFn);
  const [joinCode, setJoinCode] = useState("");
  const [seats, setSeats] = useState<3 | 4 | 5 | 6>(settings.playerCount);

  const create = useMutation({
    mutationFn: () => createRoom({ data: { characterId: playerCharacter.id, ...customOf(playerCharacter), settings, seatCount: seats } }),
    onSuccess: onEnter,
  });
  const join = useMutation({
    mutationFn: () => joinRoom({ data: { code: normalizeRoomCode(joinCode), characterId: playerCharacter.id, ...customOf(playerCharacter) } }),
    onSuccess: onEnter,
  });
  const error = create.error ?? join.error;
  const pending = create.isPending || join.isPending;
  const codeReady = /^(?:MAGNAT|MAGNA)-[A-Z0-9]{4}$/.test(normalizeRoomCode(joinCode));

  return (
    <div className="p5-grid-dark relative flex min-h-screen flex-col justify-between bg-background pb-16">
      <LobbyHeader onBack={onBack} />
      <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 items-center gap-8 px-6 py-8 lg:grid-cols-2">
        <section className="space-y-5 border-2 border-foreground bg-card p-6">
          <div className="inline-block -rotate-2 bg-primary px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-primary-foreground">
            OUVRIR UNE TABLE
          </div>
          <h1 className="font-display text-4xl italic text-foreground">TABLE PRIVÉE</h1>
          <p className="text-sm text-muted-foreground">
            Vous jouez {playerCharacter.name}. Partagez le code avec vos amis ; les sièges libres seront pris par l’IA au lancement.
          </p>
          <div>
            <div className="text-xs font-bold tracking-widest text-muted-foreground">SIÈGES À LA TABLE</div>
            <SeatPicker value={seats} onChange={setSeats} />
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => create.mutate()}
            className="font-display flex w-full items-center justify-center gap-2 bg-primary py-3 text-2xl italic tracking-wider text-primary-foreground shadow-[6px_6px_0_oklch(1_0_0/90%)] disabled:opacity-50"
          >
            {create.isPending && <Loader2 className="h-5 w-5 animate-spin" />}
            CRÉER LA TABLE
          </button>
        </section>

        <section className="space-y-5 border-2 border-border bg-card p-6">
          <div className="inline-block rotate-2 bg-electric-yellow px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-background">
            REJOINDRE UN AMI
          </div>
          <h2 className="font-display text-4xl italic text-foreground">CODE DE TABLE</h2>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (codeReady && !pending) join.mutate();
            }}
          >
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="EX : MAGNAT-4K9A"
              aria-label="Code de la table d’un ami"
              className="min-w-0 flex-1 border border-border bg-secondary px-3 py-2 text-sm font-bold tracking-wider text-foreground placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              disabled={!codeReady || pending}
              className="flex items-center gap-1.5 border border-foreground px-4 py-2 text-xs font-bold text-foreground disabled:opacity-40"
            >
              {join.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              REJOINDRE
            </button>
          </form>
          {error && <p className="text-sm font-bold text-primary">{errorText(error)}</p>}
        </section>
      </main>
    </div>
  );
}

function RoomScreen({
  ticket,
  onLeave,
  onOpenSettings,
  onExit,
}: {
  ticket: RoomTicket;
  onLeave: () => void;
  onOpenSettings: () => void;
  onExit: () => void;
}) {
  const room = useRoom(ticket);
  const { notify } = room;
  const act = useServerFn(actInRoomFn);
  const start = useServerFn(startRoomFn);
  const leave = useServerFn(leaveRoomFn);
  const setSeatCount = useServerFn(setSeatCountFn);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const auth = { code: ticket.code, token: ticket.token };

  const send = useCallback(
    async (action: RoomAction, quiet = false) => {
      if (!quiet) setBusy(true);
      try {
        const fresh = await act({ data: { code: ticket.code, token: ticket.token, action } });
        notify(fresh);
      } catch (err) {
        if (!quiet) setActionError(errorText(err));
      } finally {
        if (!quiet) setBusy(false);
      }
    },
    [act, notify, ticket.code, ticket.token],
  );

  const snap = room.data;
  const controller = useMemo<TableController | null>(() => {
    if (!snap?.view) return null;
    const isHost = snap.meId === snap.hostId;
    return {
      view: snap.view,
      meId: snap.meId,
      online: true,
      isHost,
      botDriver: isHost ? "main" : "backup",
      busy,
      play: (cardIds) => void send({ type: "play", cardIds }),
      pass: () => void send({ type: "pass" }),
      exchange: (cardIds) => void send({ type: "exchange", cardIds }),
      finishExchange: () => void send({ type: "finish-exchange" }),
      nextRound: () => void send({ type: "next-round" }),
      runBot: () => void send({ type: "bot" }, true),
    };
  }, [snap, busy, send]);

  const launch = useMutation({
    mutationFn: () => start({ data: auth }),
    onSuccess: () => notify(),
  });
  const seatsChange = useMutation({
    mutationFn: (seatCount: number) => setSeatCount({ data: { ...auth, seatCount } }),
    onSuccess: () => notify(),
  });

  const quit = async () => {
    try {
      await leave({ data: auth });
      notify();
    } catch {
      // leaving still works locally
    }
    onLeave();
  };

  if (room.error && !snap) {
    return (
      <div className="p5-grid-dark flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <p className="font-display text-3xl italic text-foreground">TABLE INTROUVABLE</p>
        <p className="text-sm text-muted-foreground">{errorText(room.error)}</p>
        <button type="button" onClick={onLeave} className="border border-foreground px-4 py-2 text-xs font-bold text-foreground">
          RETOUR AU SALON
        </button>
      </div>
    );
  }

  if (!snap) {
    return (
      <div className="p5-grid-dark flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Connexion à la table" />
      </div>
    );
  }

  if (snap.status === "playing" && controller) {
    return (
      <>
        <GameTable controller={controller} settings={snap.settings} onOpenSettings={onOpenSettings} onExit={onExit} />
        {actionError && (
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="fixed top-16 left-1/2 z-50 -translate-x-1/2 border-2 border-foreground bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
          >
            {actionError} ✕
          </button>
        )}
      </>
    );
  }

  const isHost = snap.meId === snap.hostId;
  const humans = snap.seats.map((s) => ({ ...s, isHuman: true }));
  const filled = fillSeatsWithBots(humans, Math.max(snap.seatCount, humans.length));
  const copyCode = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(snap.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="p5-grid-dark relative flex min-h-screen flex-col justify-between bg-background pb-16">
      <LobbyHeader onBack={() => void quit()} />
      <main className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 items-center gap-8 px-6 py-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <h1 className="font-display text-5xl italic text-foreground">TABLE PRIVÉE</h1>
          <div className="border-2 border-foreground bg-card p-4">
            <div className="text-[10px] font-bold tracking-widest text-muted-foreground">CODE DE LA TABLE</div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span data-testid="room-code" className="font-display text-3xl tracking-wider text-electric-yellow">
                {snap.code}
              </span>
              <button
                type="button"
                onClick={copyCode}
                className="flex items-center gap-1.5 border border-border bg-secondary px-3 py-1.5 text-xs font-bold text-foreground hover:border-foreground"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? "COPIÉ" : "COPIER"}
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Vos amis tapent ce code dans « Rejoindre un ami ».</p>
          </div>
          {isHost ? (
            <div>
              <div className="text-xs font-bold tracking-widest text-muted-foreground">SIÈGES À LA TABLE</div>
              <SeatPicker
                value={snap.seatCount}
                min={snap.seats.length}
                onChange={(n) => seatsChange.mutate(n)}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Règles de l’hôte : {snap.settings.totalRounds} manche{snap.settings.totalRounds > 1 ? "s" : ""}, IA{" "}
              {snap.settings.difficulty}.
            </p>
          )}
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between text-xs font-bold tracking-widest text-muted-foreground">
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              PARTICIPANTS ({snap.seats.length} JOUEUR{snap.seats.length > 1 ? "S" : ""} · {filled.length} SIÈGES)
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filled.map((seat) => {
              const char = characterFor(seat.characterId, seat.custom);
              const label = !seat.isHuman
                ? `IA · ${snap.settings.difficulty.toUpperCase()}`
                : seat.id === snap.hostId
                  ? seat.id === snap.meId
                    ? "HÔTE · VOUS"
                    : "HÔTE"
                  : seat.id === snap.meId
                    ? "VOUS"
                    : "AMI";
              return (
                <div
                  key={seat.id}
                  className={`flex items-center gap-3 bg-card p-3 ${seat.isHuman ? "border-2 border-primary" : "border border-border"}`}
                >
                  <img src={char.portrait} alt={char.name} loading="lazy" decoding="async" className="h-14 w-14 object-cover object-top" />
                  <div className="min-w-0 flex-1">
                    <div className={`flex items-center gap-1.5 text-[10px] font-bold ${seat.isHuman ? "text-primary" : "text-muted-foreground"}`}>
                      {seat.isHuman ? <Crown className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />} {label}
                    </div>
                    <div className="font-display text-xl text-foreground">{char.name}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {isHost ? (
            <button
              type="button"
              disabled={launch.isPending}
              onClick={() => launch.mutate()}
              className="font-display mt-4 flex w-full items-center justify-center gap-2 bg-primary py-4 text-2xl italic tracking-wider text-primary-foreground shadow-[6px_6px_0_oklch(1_0_0/90%)] transition-transform hover:scale-[1.01] disabled:opacity-50"
            >
              LANCER LA TABLE ({filled.length} JOUEURS)
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <div className="mt-4 flex items-center justify-center gap-2 border-2 border-border py-4 text-sm font-bold text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> EN ATTENTE DU LANCEMENT PAR L’HÔTE
            </div>
          )}
          {(launch.error ?? seatsChange.error) && (
            <p className="text-sm font-bold text-primary">{errorText(launch.error ?? seatsChange.error)}</p>
          )}
        </div>
      </main>
    </div>
  );
}

function LobbyHeader({ onBack }: { onBack: () => void }) {
  return (
    <header className="flex items-center justify-between border-b border-border px-6 py-4 text-xs font-bold tracking-[0.2em]">
      <button type="button" onClick={onBack} className="flex items-center gap-2 text-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" />
        RETOUR
      </button>
      <span className="text-primary">CLUB MULTIJOUEUR / SALON PRIVÉ</span>
      <span className="hidden text-muted-foreground sm:inline">JUSQU’À 6 JOUEURS</span>
    </header>
  );
}

function SeatPicker({ value, min = 3, onChange }: { value: number; min?: number; onChange: (n: 3 | 4 | 5 | 6) => void }) {
  return (
    <div className="mt-2 grid grid-cols-4 gap-2">
      {([3, 4, 5, 6] as const).map((n) => (
        <button
          key={n}
          type="button"
          disabled={n < min}
          onClick={() => onChange(n)}
          className={`border py-2 text-sm font-bold disabled:opacity-30 ${
            value === n ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary text-foreground"
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function customOf(c: Character) {
  return c.id === CUSTOM_ID ? { custom: { name: c.name, portrait: c.portrait.startsWith("data:image/svg") ? "" : c.portrait } } : {};
}
