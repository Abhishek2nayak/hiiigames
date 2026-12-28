import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { Hono } from "hono";
import { z } from "zod";
import { type Context, HttpError, body, currentUser, later, limited, notFound, notify, parse, visitor } from "../context.ts";
import { written } from "../db/index.ts";
import { CATEGORIES, games, plays, reports, studios, takedowns, versions, visitDays } from "../db/schema.ts";
import { countUp } from "../limits.ts";

/** Written out, not passed as a value: SQLite only uses the indexes for live games when it can read the condition. */
export const LIVE = sql`${games.status} = 'live'`;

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

const listQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  studio: z.string().max(60).optional(),
  slugs: z.string().max(2000).optional(),
  q: z.string().trim().max(60).optional(),
  sort: z.enum(["popular", "new"]).default("popular"),
  limit: z.coerce.number().int().min(1).max(60).default(48),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
});

export function publicRoutes(app: Hono, ctx: Context) {
  const { db, storage, sendEmail, env } = ctx;

  app.get("/games", async (c) => {
    const query = parse(listQuery, c.req.query());
    const field = (name: string) => sql<string>`${games.published} ->> ${sql.raw(`'$.${name}'`)}`;
    // Plain text search, so % and _ mean themselves. D1 also refuses long LIKE patterns.
    const has = (text: ReturnType<typeof field> | typeof studios.name) => sql`instr(lower(${text}), ${query.q!.toLowerCase()}) > 0`;
    const rows = await db
      .select(card)
      .from(games)
      .innerJoin(studios, eq(studios.id, games.studioId))
      .where(
        and(
          LIVE,
          query.category ? eq(field("category"), query.category) : undefined,
          query.studio ? eq(studios.slug, query.studio) : undefined,
          query.slugs ? inArray(games.slug, query.slugs.split(",").slice(0, 60)) : undefined,
          query.q ? or(has(field("title")), has(field("tagline")), has(field("category")), has(studios.name)) : undefined,
        ),
      )
      .orderBy(query.sort === "new" ? desc(games.publishedAt) : desc(games.plays), games.id)
      .limit(query.limit + 1)
      .offset(query.offset);
    return c.json({ games: rows.slice(0, query.limit).map(present), more: rows.length > query.limit });
  });

  app.get("/games/:slug", async (c) => {
    const [row] = await db
      .select({ ...card, bytes: versions.bytes, typical: games.typical })
      .from(games)
      .innerJoin(studios, eq(studios.id, games.studioId))
      .leftJoin(versions, eq(versions.id, games.liveVersionId))
      .where(and(eq(games.slug, c.req.param("slug")), LIVE));
    if (!row) throw notFound("Game");
    const { typical, ...game } = row;
    return c.json({ ...present(game), loadMs: { phone: typical?.phoneMs ?? null, computer: typical?.computerMs ?? null } });
  });

  app.get("/covers/:file", async (c) => {
    const file = c.req.param("file");
    const image = /^[a-f0-9]{64}\.webp$/.test(file) ? await storage.bucket.get(`covers/${file}`) : null;
    if (!image) throw notFound("Cover");
    return new Response(image.body, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
  });

  // ---- Play sessions. The random id is the only key a browser has to its own session.

  app.post("/plays", async (c) => {
    await limited(env.LIMIT_PLAYS, visitor(c));
    const { gameId, mobile } = await body(c, z.object({ gameId: z.uuid(), mobile: z.boolean() }));
    const user = await currentUser(ctx, c);
    const id = crypto.randomUUID();
    const [counted] = await db.batch([
      db.update(games).set({ plays: sql`${games.plays} + 1` }).where(and(eq(games.id, gameId), LIVE)).returning({ id: games.id }),
      written(db, sql`insert into plays (id, game_id, user_id, mobile) select ${id}, id, ${user?.id ?? null}, ${mobile ? 1 : 0} from games where id = ${gameId} and status = 'live'`),
    ]);
    if (!counted.length) throw notFound("Game");
    return c.json({ id }, 201);
  });

  app.post("/plays/:id", async (c) => {
    const id = parse(z.uuid(), c.req.param("id"));
    const { seconds, loadMs } = await body(c, z.object({ seconds: z.number().int().min(0).max(86_400), loadMs: z.number().int().min(0).max(120_000).optional() }));
    // Never more time than has really passed since the session began.
    await db
      .update(plays)
      .set({
        loaded: true,
        ...(loadMs === undefined ? {} : { loadMs: sql`coalesce(${plays.loadMs}, ${loadMs})` }),
        seconds: sql`max(${plays.seconds}, min(${seconds}, (${Date.now()} - ${plays.createdAt}) / 1000 + 5))`,
      })
      .where(eq(plays.id, id));
    return c.body(null, 204);
  });

  // ---- Visits. The pages come from a cache, so nothing on our side sees them. The browser says when it starts a visit.

  app.post("/visits", async (c) => {
    await limited(env.LIMIT_PLAYS, visitor(c));
    const { firstToday, mobile } = await body(c, z.object({ firstToday: z.boolean(), mobile: z.boolean() }));
    if (/bot|crawl|spider|preview/i.test(c.req.header("user-agent") ?? "")) return c.body(null, 204);
    const country = /^[A-Z]{2}$/.exec(String((c.req.raw.cf as { country?: string } | undefined)?.country ?? c.req.header("cf-ipcountry")))?.[0] ?? "";
    const add = { visits: 1, visitors: firstToday ? 1 : 0, mobile: mobile ? 1 : 0 };
    await db.insert(visitDays).values({ day: new Date().toISOString().slice(0, 10), country, ...add }).onConflictDoUpdate({
      target: [visitDays.day, visitDays.country],
      set: { visits: sql`${visitDays.visits} + 1`, visitors: sql`${visitDays.visitors} + ${add.visitors}`, mobile: sql`${visitDays.mobile} + ${add.mobile}` },
    });
    return c.body(null, 204);
  });

  app.post("/games/:id/report", async (c) => {
    const id = parse(z.uuid(), c.req.param("id"));
    const report = await body(c, z.object({ reason: z.enum(reports.reason.enumValues), details: z.string().trim().max(1000).default("") }));
    await limited(countUp(db, "report", visitor(c), 5, 600));
    const [game] = await db.select({ id: games.id }).from(games).where(eq(games.id, id));
    if (!game) throw notFound("Game");
    await db.insert(reports).values({ gameId: id, ...report });
    return c.json({ ok: true }, 201);
  });

  app.post("/takedowns", async (c) => {
    const claim = await body(c, z.object({
      game: z.string().trim().max(300), name: z.string().trim().min(2).max(100), email: z.email().max(200),
      work: z.string().trim().min(20, "Tell us a little more about your work and where we can see it").max(3000), truthful: z.literal(true),
    }));
    // The address of the game's page, or just the last part of it.
    const slug = claim.game.toLowerCase().match(/(?:^|\/game\/)([a-z0-9-]+)\/?(?:[?#].*)?$/)?.[1] ?? "";
    const [game] = await db.select({ id: games.id, slug: games.slug, published: games.published }).from(games).where(and(eq(games.slug, slug), LIVE));
    if (!game) throw new HttpError(404, "no_game", "We could not find that game. Copy the address from the game's page");
    await limited(countUp(db, "takedown", visitor(c), 5, 3600));
    await db.insert(takedowns).values({ gameId: game.id, name: claim.name, email: claim.email, work: claim.work });
    const title = game.published?.title ?? game.slug;
    // Goes to an address nobody confirmed, so it repeats nothing that was typed.
    later(c, sendEmail(claim.email, {
      subject: "We have your copyright claim",
      text: [`Your claim about ${title} arrived. A person on our team will look at it and write to you with the result.`, "Answer this email if you want to add something."],
      note: "If you did not send a claim, ignore this email.",
    }).catch((error) => ctx.alert("The receipt for a copyright claim", error)));
    later(c, notify(ctx, "reviewers", {
      subject: `Copyright claim: ${title}`,
      text: [`${claim.name} says this game uses their work without permission.`, claim.work],
      button: { label: "Open the review page", url: `${ctx.config.studioOrigin}/review` },
    }));
    return c.json({ ok: true }, 201);
  });
}
