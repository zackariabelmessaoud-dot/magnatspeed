import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { actInRoom, createRoom, getRoom, joinRoom, leaveRoom, setSeatCount, startRoom } from "./rooms.server";

const code = z.string().regex(/^(?:MAGNAT|MAGNA)-[A-Z0-9]{4}$/, "Code de table invalide");
const token = z.string().uuid();
const seat = { code, token };

const settingsSchema = z.object({
  playerCount: z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6)]),
  totalRounds: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(7)]),
  difficulty: z.enum(["facile", "normal", "difficile"]),
  jokers: z.boolean(),
  revolution: z.boolean(),
  eightStop: z.boolean(),
  threeOfSpades: z.boolean(),
  animations: z.boolean(),
  soundEffects: z.boolean(),
});

const custom = z
  .object({
    name: z.string().trim().min(1).max(16),
    portrait: z.string().max(400_000).regex(/^(data:image\/(jpeg|png|webp);base64,.*)?$/, "Image invalide"),
  })
  .optional();

const cardIds = z.array(z.string().max(20)).max(8);
const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("play"), cardIds }),
  z.object({ type: z.literal("pass") }),
  z.object({ type: z.literal("exchange"), cardIds }),
  z.object({ type: z.literal("finish-exchange") }),
  z.object({ type: z.literal("next-round") }),
  z.object({ type: z.literal("bot") }),
]);

export const createRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({ characterId: z.string().max(40), custom, settings: settingsSchema, seatCount: z.number().int().min(3).max(6) }).parse(d),
  )
  .handler(({ data }) => createRoom(data));

export const joinRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code, characterId: z.string().max(40), custom }).parse(d))
  .handler(({ data }) => joinRoom(data));

export const getRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object(seat).parse(d))
  .handler(({ data }) => getRoom(data));

export const setSeatCountFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ...seat, seatCount: z.number().int().min(3).max(6) }).parse(d))
  .handler(({ data }) => setSeatCount(data));

export const leaveRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object(seat).parse(d))
  .handler(({ data }) => leaveRoom(data));

export const startRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object(seat).parse(d))
  .handler(({ data }) => startRoom(data));

export const actInRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ...seat, action }).parse(d))
  .handler(({ data }) => actInRoom(data));
