import { and, desc, eq, gte, max, sql } from "drizzle-orm";
import type { Hono } from "hono";
import { z } from "zod";
import { type Context, HttpError, body, notFound, parse, requireUser } from "../context.ts";
import { favourites, games, plays, ratings, saves, studios } from "../db/schema.ts";
import { LIVE, card, present } from "./public.ts";

const SAVE_BYTES = 256 * 1024;

export function playerRoutes(app: Hono, ctx: Context) {
  const { db } = ctx;
  const gameId = async (raw: string) => {
    const id = parse(z.uuid(), raw);
    const [game] = await db.select({ id: games.id }).from(games).where(and(eq(games.id, id), LIVE));
    if (!game) throw notFound("Game");
    return id;
  };

  app.get("/me/library", async (c) => {
    const user = await requireUser(ctx, c);
    const last = max(plays.createdAt).as("last");
    const recent = db.select({ gameId: plays.gameId, last }).from(plays).where(eq(plays.userId, user.id)).groupBy(plays.gameId).as("recent");
    const [saved, played] = await Promise.all([
      db.select(card).from(favourites).innerJoin(games, eq(games.id, favourites.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(and(eq(favourites.userId, user.id), LIVE)).orderBy(desc(favourites.createdAt)).limit(200),
      db.select(card).from(recent).innerJoin(games, eq(games.id, recent.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(LIVE).orderBy(desc(recent.last)).limit(24),
    ]);
    return c.json({ favourites: saved.map(present), recent: played.map(present) });
  });

  app.get("/me/games/:id", async (c) => {
    const user = await requireUser(ctx, c);
    const id = await gameId(c.req.param("id"));
    const mine = <T extends typeof favourites | typeof ratings | typeof saves>(t: T) => and(eq(t.userId, user.id), eq(t.gameId, id));
    const [[favourite], [rating], [save]] = await Promise.all([
      db.select({ gameId: favourites.gameId }).from(favourites).where(mine(favourites)),
      db.select({ value: ratings.value }).from(ratings).where(mine(ratings)),
      db.select({ data: saves.data }).from(saves).where(mine(saves)),
    ]);
    return c.json({ favourite: Boolean(favourite), rating: rating?.value ?? 0, save: save?.data ?? null });
  });

  app.put("/me/games/:id/favourite", async (c) => {
    const user = await requireUser(ctx, c);
    const id = await gameId(c.req.param("id"));
    const { on } = await body(c, z.object({ on: z.boolean() }));
    if (on) await db.insert(favourites).values({ userId: user.id, gameId: id }).onConflictDoNothing();
    else await db.delete(favourites).where(and(eq(favourites.userId, user.id), eq(favourites.gameId, id)));
    return c.json({ favourite: on });
  });

  app.put("/me/games/:id/rating", async (c) => {
    const user = await requireUser(ctx, c);
    const id = await gameId(c.req.param("id"));
    const { value } = await body(c, z.object({ value: z.union([z.literal(1), z.literal(0), z.literal(-1)]) }));
    const [played] = await db.select({ id: plays.id }).from(plays)
      .where(and(eq(plays.userId, user.id), eq(plays.gameId, id), gte(plays.seconds, 30))).limit(1);
    if (!played) throw new HttpError(403, "not_played", "Play for 30 seconds before you rate");

    const mine = and(eq(ratings.userId, user.id), eq(ratings.gameId, id));
    /** Takes this person's old vote off and puts the new one on, whatever the old one is at that moment. */
    const change = (vote: number) => sql`${Number(value === vote)} - (select count(*) from ratings where user_id = ${user.id} and game_id = ${id} and value = ${vote})`;
    await db.batch([
      db.update(games).set({ likes: sql`${games.likes} + ${change(1)}`, dislikes: sql`${games.dislikes} + ${change(-1)}` }).where(eq(games.id, id)),
      value === 0
        ? db.delete(ratings).where(mine)
        : db.insert(ratings).values({ userId: user.id, gameId: id, value }).onConflictDoUpdate({ target: [ratings.userId, ratings.gameId], set: { value } }),
    ]);
    return c.json({ rating: value });
  });

  app.put("/me/games/:id/save", async (c) => {
    const user = await requireUser(ctx, c);
    const id = await gameId(c.req.param("id"));
    const { data } = await body(c, z.object({ data: z.record(z.string().max(100), z.unknown()) }), SAVE_BYTES);
    const updatedAt = new Date();
    await db.insert(saves).values({ userId: user.id, gameId: id, data, updatedAt })
      .onConflictDoUpdate({ target: [saves.userId, saves.gameId], set: { data, updatedAt } });
    return c.body(null, 204);
  });
}
