import { and, desc, eq, gte, max, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { type Context, HttpError, notFound, parse, requireUser } from "../context.ts";
import { favourites, games, plays, ratings, saves, studios } from "../db/schema.ts";
import { card, present } from "./public.ts";

const SAVE_BYTES = 256 * 1024;
type ById = { Params: { id: string } };

export function playerRoutes(app: FastifyInstance, ctx: Context) {
  const { db } = ctx;
  const gameId = async (raw: string) => {
    const id = parse(z.uuid(), raw);
    const [game] = await db.select({ id: games.id }).from(games).where(and(eq(games.id, id), eq(games.status, "live")));
    if (!game) throw notFound("Game");
    return id;
  };

  app.get("/me/library", async (request) => {
    const user = await requireUser(ctx, request);
    const live = eq(games.status, "live");
    const last = max(plays.createdAt).as("last");
    const recent = db.select({ gameId: plays.gameId, last }).from(plays).where(eq(plays.userId, user.id)).groupBy(plays.gameId).as("recent");
    const [saved, played] = await Promise.all([
      db.select(card).from(favourites).innerJoin(games, eq(games.id, favourites.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(and(eq(favourites.userId, user.id), live)).orderBy(desc(favourites.createdAt)).limit(200),
      db.select(card).from(recent).innerJoin(games, eq(games.id, recent.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(live).orderBy(desc(recent.last)).limit(24),
    ]);
    return { favourites: saved.map(present), recent: played.map(present) };
  });

  app.get<ById>("/me/games/:id", async (request) => {
    const user = await requireUser(ctx, request);
    const id = await gameId(request.params.id);
    const mine = <T extends typeof favourites | typeof ratings | typeof saves>(t: T) => and(eq(t.userId, user.id), eq(t.gameId, id));
    const [favourite, rating, save] = await Promise.all([
      db.query.favourites.findFirst({ where: mine(favourites) }),
      db.query.ratings.findFirst({ where: mine(ratings) }),
      db.query.saves.findFirst({ where: mine(saves) }),
    ]);
    return { favourite: Boolean(favourite), rating: rating?.value ?? 0, save: save?.data ?? null };
  });

  app.put<ById>("/me/games/:id/favourite", async (request) => {
    const user = await requireUser(ctx, request);
    const id = await gameId(request.params.id);
    const { on } = parse(z.object({ on: z.boolean() }), request.body);
    if (on) await db.insert(favourites).values({ userId: user.id, gameId: id }).onConflictDoNothing();
    else await db.delete(favourites).where(and(eq(favourites.userId, user.id), eq(favourites.gameId, id)));
    return { favourite: on };
  });

  app.put<ById>("/me/games/:id/rating", async (request) => {
    const user = await requireUser(ctx, request);
    const id = await gameId(request.params.id);
    const { value } = parse(z.object({ value: z.union([z.literal(1), z.literal(0), z.literal(-1)]) }), request.body);
    const [played] = await db.select({ id: plays.id }).from(plays)
      .where(and(eq(plays.userId, user.id), eq(plays.gameId, id), gte(plays.seconds, 30))).limit(1);
    if (!played) throw new HttpError(403, "not_played", "Play for 30 seconds before you rate");

    await db.transaction(async (tx) => {
      // The game row is locked first, so two quick votes cannot both count.
      await tx.select({ id: games.id }).from(games).where(eq(games.id, id)).for("update");
      const mine = and(eq(ratings.userId, user.id), eq(ratings.gameId, id));
      const old = (await tx.select().from(ratings).where(mine))[0]?.value ?? 0;
      if (value === 0) await tx.delete(ratings).where(mine);
      else await tx.insert(ratings).values({ userId: user.id, gameId: id, value }).onConflictDoUpdate({ target: [ratings.userId, ratings.gameId], set: { value } });
      await tx.update(games).set({
        likes: sql`${games.likes} + ${Number(value === 1) - Number(old === 1)}`,
        dislikes: sql`${games.dislikes} + ${Number(value === -1) - Number(old === -1)}`,
      }).where(eq(games.id, id));
    });
    return { rating: value };
  });

  app.put<ById>("/me/games/:id/save", { bodyLimit: SAVE_BYTES }, async (request, reply) => {
    const user = await requireUser(ctx, request);
    const id = await gameId(request.params.id);
    const { data } = parse(z.object({ data: z.record(z.string().max(100), z.unknown()) }), request.body);
    const updatedAt = new Date();
    await db.insert(saves).values({ userId: user.id, gameId: id, data, updatedAt })
      .onConflictDoUpdate({ target: [saves.userId, saves.gameId], set: { data, updatedAt } });
    return reply.status(204).send();
  });
}
