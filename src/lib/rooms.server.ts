import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { CHARACTERS, CUSTOM_ID, type CustomLook } from "@/data/characters";
import { createMatch, fillSeatsWithBots, viewFor, type MatchState } from "@/game/match";
import { applyRoomAction, makeRoomCode, type RoomAction } from "@/game/room";
import type { RoomSnapshot } from "@/game/room-types";
import type { GameSettings } from "@/game/types";
import type { Json } from "@/integrations/supabase/types";

interface StoredSeat {
  id: string;
  name: string;
  characterId: string;
  token: string;
  custom?: CustomLook;
}

interface RoomRow {
  code: string;
  status: string;
  seat_count: number;
  settings: GameSettings;
  seats: StoredSeat[];
  state: MatchState | null;
  version: number;
}

export interface SeatTicket {
  code: string;
  playerId: string;
  token: string;
}

const MAX_SEATS = 6;

function newToken() {
  return crypto.randomUUID();
}

function seatLook(id: string, custom: CustomLook | undefined) {
  if (id === CUSTOM_ID) {
    if (!custom) throw new Error("Ajoutez une image et un pseudo à votre personnage.");
    return { name: custom.name.toUpperCase(), custom: { name: custom.name.toUpperCase(), portrait: custom.portrait } };
  }
  return { name: characterName(id) };
}

function characterName(id: string) {
  const c = CHARACTERS.find((ch) => ch.id === id);
  if (!c) throw new Error("Personnage inconnu");
  return c.name;
}

async function loadRoom(code: string): Promise<RoomRow> {
  const { data, error } = await supabaseAdmin.from("rooms").select("*").eq("code", code).maybeSingle();
  if (error) {
    console.error("loadRoom", error);
    throw new Error("Table indisponible, réessayez.");
  }
  if (!data) throw new Error("Aucune table avec ce code.");
  return data as unknown as RoomRow;
}

/** Writes only if nobody changed the room since it was read; false on a lost race. */
async function saveRoom(row: RoomRow, patch: Partial<Pick<RoomRow, "status" | "seat_count" | "seats" | "state">>) {
  const { data, error } = await supabaseAdmin
    .from("rooms")
    .update({ ...(patch as Record<string, Json | string | number>), version: row.version + 1, updated_at: new Date().toISOString() })
    .eq("code", row.code)
    .eq("version", row.version)
    .select("code");
  if (error) {
    console.error("saveRoom", error);
    throw new Error("Table indisponible, réessayez.");
  }
  return (data?.length ?? 0) > 0;
}

function seatFor(row: RoomRow, token: string) {
  const seat = row.seats.find((s) => s.token === token);
  if (!seat) throw new Error("Vous n’êtes pas assis à cette table.");
  return seat;
}

function snapshot(row: RoomRow, meId: string): RoomSnapshot {
  return {
    code: row.code,
    status: row.status === "playing" ? "playing" : "lobby",
    seatCount: row.seat_count,
    settings: row.settings,
    seats: row.seats.map(({ id, name, characterId, custom }) => ({ id, name, characterId, ...(custom ? { custom } : {}) })),
    hostId: row.seats[0]?.id ?? "",
    meId,
    version: row.version,
    view: row.state ? viewFor(row.state, meId, true) : null,
  };
}

export async function createRoom(input: { characterId: string; custom?: CustomLook | undefined; settings: GameSettings; seatCount: number }): Promise<SeatTicket> {
  const seat: StoredSeat = { id: "p1", ...seatLook(input.characterId, input.custom), characterId: input.characterId, token: newToken() };
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeRoomCode();
    const { error } = await supabaseAdmin.from("rooms").insert({
      code,
      seat_count: input.seatCount,
      settings: input.settings as unknown as NonNullable<Json>,
      seats: [seat] as unknown as NonNullable<Json>,
    });
    if (!error) return { code, playerId: seat.id, token: seat.token };
    if (error.code !== "23505") {
      console.error("createRoom", error);
      throw new Error("Impossible de créer la table, réessayez.");
    }
  }
  throw new Error("Impossible de créer la table, réessayez.");
}

export async function joinRoom(input: { code: string; characterId: string; custom?: CustomLook | undefined }): Promise<SeatTicket> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await loadRoom(input.code);
    if (row.status !== "lobby") throw new Error("La partie a déjà commencé à cette table.");
    if (row.seats.length >= row.seat_count) throw new Error("Cette table est complète.");
    if (input.characterId !== CUSTOM_ID && row.seats.some((s) => s.characterId === input.characterId)) {
      throw new Error("Ce Voleur Fantôme est déjà pris à cette table : choisissez-en un autre.");
    }
    const used = new Set(row.seats.map((s) => s.id));
    let n = 1;
    while (used.has(`p${n}`)) n++;
    const seat: StoredSeat = { id: `p${n}`, ...seatLook(input.characterId, input.custom), characterId: input.characterId, token: newToken() };
    if (await saveRoom(row, { seats: [...row.seats, seat] })) return { code: row.code, playerId: seat.id, token: seat.token };
  }
  throw new Error("La table est très demandée, réessayez.");
}

export async function getRoom(input: { code: string; token: string }): Promise<RoomSnapshot> {
  const row = await loadRoom(input.code);
  return snapshot(row, seatFor(row, input.token).id);
}

export async function setSeatCount(input: { code: string; token: string; seatCount: number }) {
  const row = await loadRoom(input.code);
  const me = seatFor(row, input.token);
  if (me.id !== row.seats[0]?.id) throw new Error("Seul l’hôte peut changer les sièges.");
  if (row.status !== "lobby") return;
  const seatCount = Math.min(MAX_SEATS, Math.max(3, input.seatCount, row.seats.length));
  await saveRoom(row, { seat_count: seatCount });
}

export async function leaveRoom(input: { code: string; token: string }) {
  const row = await loadRoom(input.code);
  if (row.status !== "lobby") return;
  const seats = row.seats.filter((s) => s.token !== input.token);
  if (seats.length === row.seats.length) return;
  if (seats.length === 0) {
    await supabaseAdmin.from("rooms").delete().eq("code", row.code);
    return;
  }
  await saveRoom(row, { seats });
}

export async function startRoom(input: { code: string; token: string }) {
  const row = await loadRoom(input.code);
  const me = seatFor(row, input.token);
  if (me.id !== row.seats[0]?.id) throw new Error("Seul l’hôte peut lancer la partie.");
  if (row.status !== "lobby") return;
  const humans = row.seats.map((s) => ({ id: s.id, name: s.name, characterId: s.characterId, isHuman: true, ...(s.custom ? { custom: s.custom } : {}) }));
  const state = createMatch(fillSeatsWithBots(humans, Math.max(row.seat_count, humans.length)), row.settings);
  await saveRoom(row, { status: "playing", state });
}

/** Returns the actor's fresh private view, avoiding a second read after every move. */
export async function actInRoom(input: { code: string; token: string; action: RoomAction }): Promise<RoomSnapshot | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await loadRoom(input.code);
    const me = seatFor(row, input.token);
    if (!row.state) return snapshot(row, me.id);
    const next = applyRoomAction(row.state, me.id, me.id === row.seats[0]?.id, input.action, row.settings);
    if (next === row.state) return snapshot(row, me.id);
    if (await saveRoom(row, { state: next })) {
      return snapshot({ ...row, state: next, version: row.version + 1 }, me.id);
    }
    if (input.action.type === "bot") return null;
  }
  return null;
}
