import { and, desc, eq, gte, ilike, inArray, isNotNull, or, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { type Context, HttpError, currentUser, notFound, notify, parse } from "../context.ts";
import { CATEGORIES, games, plays, reports, studios, takedowns, versions } from "../db/schema.ts";

export const card = {
  id: games.id,
  slug: games.slug,
  details: games.published,
  featured: games.featured,
  plays: games.plays,
  likes: games.likes,
  dislikes: games.dislikes,
  publishedAt: games.publishedAt,
  studio: { slug: studios.slug, name: studios.name },
};

type Row = { details: (typeof games.$inferSelect)["published"]; likes: number; dislikes: number };
export function present<T extends Row>({ details, likes, dislikes, ...rest }: T) {
  const votes = likes + dislikes;
  // Too few votes say nothing yet, so no rating is shown.
  return { ...rest, ...details!, votes, rating: votes >= 5 ? Math.round((likes / votes) * 100) : null };
}

/** Fewer loads than this say more about one player's connection than about the game. */
const ENOUGH_LOADS = 20;

const listQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  studio: z.string().max(60).optional(),
  slugs: z.string().max(2000).optional(),
  q: z.string().trim().max(60).optional(),
  sort: z.enum(["popular", "new"]).default("popular"),
  limit: z.coerce.number().int().min(1).max(60).default(48),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
});

export function publicRoutes(app: FastifyInstance, ctx: Context) {
  const { db, storage, sendEmail } = ctx;

  app.get("/games", async (request) => {
    const query = parse(listQuery, request.query);
    const field = (name: string) => sql<string>`${games.published}->>${name}`;
    const like = query.q ? `%${query.q.replace(/[\\%_]/g, "\\$&")}%` : null;
    const rows = await db
      .select(card)
      .from(games)
      .innerJoin(studios, eq(studios.id, games.studioId))
      .where(
        and(
          eq(games.status, "live"),
          query.category ? eq(field("category"), query.category) : undefined,
          query.studio ? eq(studios.slug, query.studio) : undefined,
          query.slugs ? inArray(games.slug, query.slugs.split(",").slice(0, 60)) : undefined,
          like ? or(ilike(field("title"), like), ilike(field("tagline"), like), ilike(field("category"), like), ilike(studios.name, like)) : undefined,
        ),
      )
      .orderBy(query.sort === "new" ? desc(games.publishedAt) : desc(games.plays), games.id)
      .limit(query.limit + 1)
      .offset(query.offset);
    return { games: rows.slice(0, query.limit).map(present), more: rows.length > query.limit };
  });

  app.get<{ Params: { slug: string } }>("/games/:slug", async (request) => {
    const [row] = await db
      .select({ ...card, bytes: versions.bytes })
      .from(games)
      .innerJoin(studios, eq(studios.id, games.studioId))
      .leftJoin(versions, eq(versions.id, games.liveVersionId))
      .where(and(eq(games.slug, request.params.slug), eq(games.status, "live")));
    if (!row) throw notFound("Game");
    // Measured on real players in the last 28 days, phones and computers apart.
    const speed = await db.select({ mobile: plays.mobile, count: sql<number>`count(*)::int`, ms: sql<number>`(percentile_cont(0.5) within group (order by ${plays.loadMs}))::int` })
      .from(plays).where(and(eq(plays.gameId, row.id), isNotNull(plays.loadMs), gte(plays.createdAt, new Date(Date.now() - 28 * 86_400_000)))).groupBy(plays.mobile);
    const typical = (mobile: boolean) => speed.find((s) => s.mobile === mobile && s.count >= ENOUGH_LOADS)?.ms ?? null;
    return { ...present(row), loadMs: { phone: typical(true), computer: typical(false) } };
  });

  app.get<{ Params: { file: string } }>("/covers/:file", async (request, reply) => {
    if (!/^[a-f0-9]{64}\.webp$/.test(request.params.file)) throw notFound("Cover");
    const image = await storage.read(`covers/${request.params.file}`);
    if (!image) throw notFound("Cover");
    return reply.header("Cache-Control", "public, max-age=31536000, immutable").type("image/webp").send(image);
  });

  // ---- Play sessions. The random id is the only key a browser has to its own session.

  app.post("/plays", { config: { rateLimit: { max: 60, timeWindow: "1 minute" } } }, async (request, reply) => {
    const { gameId, mobile } = parse(z.object({ gameId: z.uuid(), mobile: z.boolean() }), request.body);
    const user = await currentUser(ctx, request);
    const id = await db.transaction(async (tx) => {
      const updated = await tx
        .update(games)
        .set({ plays: sql`${games.plays} + 1` })
        .where(and(eq(games.id, gameId), eq(games.status, "live")))
        .returning({ id: games.id });
      if (!updated.length) throw notFound("Game");
      const [play] = await tx.insert(plays).values({ gameId, mobile, userId: user?.id ?? null }).returning({ id: plays.id });
      return play!.id;
    });
    return reply.status(201).send({ id });
  });

  app.post<{ Params: { id: string } }>("/plays/:id", async (request, reply) => {
    const id = parse(z.uuid(), request.params.id);
    const { seconds, loadMs } = parse(z.object({ seconds: z.number().int().min(0).max(86_400), loadMs: z.number().int().min(0).max(120_000).optional() }), request.body);
    // Never more time than has really passed since the session began.
    await db
      .update(plays)
      .set({
        loaded: true,
        ...(loadMs === undefined ? {} : { loadMs: sql`coalesce(${plays.loadMs}, ${loadMs})` }),
        seconds: sql`greatest(${plays.seconds}, least(${seconds}::int, extract(epoch from now() - ${plays.createdAt})::int + 5))`,
      })
      .where(eq(plays.id, id));
    return reply.status(204).send();
  });

  app.post<{ Params: { id: string } }>(
    "/games/:id/report",
    { config: { rateLimit: { max: 5, timeWindow: "10 minutes" } } },
    async (request, reply) => {
      const id = parse(z.uuid(), request.params.id);
      const body = parse(z.object({ reason: z.enum(reports.reason.enumValues), details: z.string().trim().max(1000).default("") }), request.body);
      const [game] = await db.select({ id: games.id }).from(games).where(eq(games.id, id));
      if (!game) throw new HttpError(404, "not_found", "Game not found");
      await db.insert(reports).values({ gameId: id, ...body });
      return reply.status(201).send({ ok: true });
    },
  );

  app.post("/takedowns", { config: { rateLimit: { max: 5, timeWindow: "1 hour" } } }, async (request, reply) => {
    const body = parse(z.object({
      game: z.string().trim().max(300), name: z.string().trim().min(2).max(100), email: z.email().max(200),
      work: z.string().trim().min(20, "Tell us a little more about your work and where we can see it").max(3000), truthful: z.literal(true),
    }), request.body);
    // The address of the game's page, or just the last part of it.
    const slug = body.game.toLowerCase().match(/(?:^|\/game\/)([a-z0-9-]+)\/?(?:[?#].*)?$/)?.[1] ?? "";
    const [game] = await db.select({ id: games.id, slug: games.slug, published: games.published }).from(games).where(and(eq(games.slug, slug), eq(games.status, "live")));
    if (!game) throw new HttpError(404, "no_game", "We could not find that game. Copy the address from the game's page");
    await db.insert(takedowns).values({ gameId: game.id, name: body.name, email: body.email, work: body.work });
    const title = game.published?.title ?? game.slug;
    // Goes to an address nobody confirmed, so it repeats nothing that was typed.
    void sendEmail(body.email, {
      subject: "We have your copyright claim",
      text: [`Your claim about ${title} arrived. A person on our team will look at it and write to you with the result.`, "Answer this email if you want to add something."],
      note: "If you did not send a claim, ignore this email.",
    }).catch((error) => ctx.alert("The receipt for a copyright claim", error));
    void notify(ctx, { role: "admin" }, {
      subject: `Copyright claim: ${title}`,
      text: [`${body.name} says this game uses their work without permission.`, body.work],
      button: { label: "Open the review page", url: `${ctx.config.studioOrigin}/review` },
    });
    return reply.status(201).send({ ok: true });
  });
}
