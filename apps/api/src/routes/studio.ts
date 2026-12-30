import { LIMITS, folderKey, sha256 } from "@hiii/game-edge/files";
import { and, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import type { Context as Request, Hono } from "hono";
import { z } from "zod";
import { type Context, HttpError, audit, body, later, limited, notFound, notify, parse, readBody, requireUser } from "../context.ts";
import { CATEGORIES, type GameDetails, games, playDays, plays, reviews, studios, versions } from "../db/schema.ts";
import { enqueue } from "../jobs.ts";
import { countUp } from "../limits.ts";
import { settle } from "../releases.ts";
import { readTicket, uploadAddress } from "../secrets.ts";
import { zipKey } from "../storage.ts";
import { nextNumber } from "./jobs.ts";

const RESERVED = /^(p-|www$|api$|studio$|admin$|cdn$|static$|mail$|sdk$|hostile-game$)/;
/** What one studio may use. The whole free storage is 10 GB. */
const QUOTA = { uploadsPerDay: 20, waiting: 3, bytes: 1024 ** 3 };

const details = z.object({
  title: z.string().trim().min(2).max(50),
  tagline: z.string().trim().min(5).max(90),
  description: z.string().trim().min(20).max(2000),
  category: z.enum(CATEGORIES),
  mobile: z.boolean(),
  controls: z.array(z.object({ input: z.string().trim().min(1).max(40), action: z.string().trim().min(1).max(80) })).min(1).max(8),
});
/** Enough to start uploading. The rest is only needed before a review. */
const EMPTY = { tagline: "", description: "", category: "casual", mobile: false, controls: [], cover: null } satisfies Omit<GameDetails, "title">;
const slugify = (name: string) => name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
const DAY = 86_400_000;
const midnight = () => Math.floor(Date.now() / DAY) * DAY;
const dayName = (time: number) => new Date(time).toISOString().slice(0, 10);
const isDuplicate = (error: unknown): boolean => error instanceof Error && (/UNIQUE constraint failed/.test(error.message) || isDuplicate(error.cause));

export function studioRoutes(app: Hono, ctx: Context) {
  const { db, storage, config, env } = ctx;

  async function requireStudio(c: Request) {
    const user = await requireUser(ctx, c);
    const studio = await db.query.studios.findFirst({ where: eq(studios.ownerId, user.id) });
    if (!studio) throw new HttpError(403, "no_studio", "Create your studio first");
    return { user, studio };
  }
  /** Every game route goes through here, so nobody can touch another studio's game. */
  async function requireGame(c: Request) {
    const { user, studio } = await requireStudio(c);
    const id = parse(z.uuid(), c.req.param("id"));
    const game = await db.query.games.findFirst({ where: and(eq(games.id, id), eq(games.studioId, studio.id)) });
    if (!game) throw notFound("Game");
    return { user, studio, game };
  }
  /** For changes of the store page. Part of the change itself, so a review cannot begin in between. */
  const notInReview = (gameId: string) => sql`${games.detailsSubmittedAt} is null and not exists (select 1 from game_versions where game_id = ${gameId} and status = 'in_review')`;
  /** While games run next to our own sites, only people we know may upload. See DEPLOY.md. */
  const mayOpen = (user: { role?: string | null | undefined; email: string }) => !config.studioEmails.length || (user.role ?? "player") !== "player" || config.studioEmails.includes(user.email.toLowerCase());

  app.get("/studio", async (c) => {
    const user = await requireUser(ctx, c);
    const studio = await db.query.studios.findFirst({ where: eq(studios.ownerId, user.id) });
    if (!studio) return c.json({ studio: null, open: mayOpen(user), games: [], days: [], before: { plays: 0 } });
    // Everything the first page shows, in one answer: each request counts against the free ones of the day.
    const today = midnight();
    const [list, finished, fresh] = await Promise.all([db.select({ game: games, latest: { status: versions.status, number: versions.number } }).from(games)
      .leftJoin(versions, and(eq(versions.gameId, games.id), sql`${versions.number} = (select max(number) from game_versions v where v.game_id = ${games.id})`))
      .where(eq(games.studioId, studio.id)).orderBy(desc(games.createdAt)).limit(200),
      db.select({ day: playDays.day, plays: sql<number>`sum(${playDays.plays})` }).from(playDays).innerJoin(games, eq(games.id, playDays.gameId))
        .where(and(eq(games.studioId, studio.id), gte(playDays.day, dayName(today - 55 * DAY)))).groupBy(playDays.day),
      // The last two days are not added up yet. "cross join" makes SQLite go through the index of each game, and not through every play.
      db.all<{ day: string; plays: number }>(sql`select strftime('%Y-%m-%d', p.created_at / 1000, 'unixepoch') as day, count(*) as plays
        from games g cross join plays p on p.game_id = g.id and p.created_at >= ${today - DAY} where g.studio_id = ${studio.id} group by 1`),
    ]);
    const plays = new Map([...finished, ...fresh].map((d) => [d.day, d.plays]));
    const days = Array.from({ length: 56 }, (_, i) => ({ date: dayName(today - (55 - i) * DAY), plays: plays.get(dayName(today - (55 - i) * DAY)) ?? 0 }));
    return c.json({
      studio: { name: studio.name, slug: studio.slug }, open: true,
      days: days.slice(28), before: { plays: days.slice(0, 28).reduce((all, d) => all + d.plays, 0) },
      games: list.map(({ game: g, latest }) => ({ id: g.id, slug: g.slug, status: g.status, title: g.draft.title, cover: g.draft.cover, plays: g.plays, likes: g.likes, dislikes: g.dislikes, latest,
        pageDone: details.safeParse(g.draft).success, pageInReview: g.detailsSubmittedAt !== null, pageNote: g.detailsNote,
      })),
    });
  });

  app.post("/studio", async (c) => {
    const user = await requireUser(ctx, c);
    const { name } = await body(c, z.object({ name: z.string().trim().min(2).max(40), agree: z.literal(true, { error: "Accept the developer agreement to continue" }) }));
    if (!mayOpen(user)) throw new HttpError(403, "not_open", "Studios are not open to everyone yet. Write to us if you want to be one of the first");
    const slug = slugify(name);
    if (slug.length < 2) throw new HttpError(400, "invalid", "Use at least two letters or numbers from a to z in the name");
    try {
      await db.insert(studios).values({ name, slug, ownerId: user.id, agreedAt: new Date() });
    } catch (error) {
      if (isDuplicate(error)) throw new HttpError(409, "taken", "That studio name is taken, or you already have a studio");
      throw error;
    }
    return c.json({ slug }, 201);
  });

  /** Somebody who may not open a studio yet tells us about their game. It is only an email, nothing is stored. */
  app.post("/studio/request", async (c) => {
    const user = await requireUser(ctx, c);
    const { link, about } = await body(c, z.object({ link: z.url({ protocol: /^https?$/, error: "Paste the full address, with https://" }).max(300), about: z.string().trim().min(10, "Tell us a little more, in at least 10 characters").max(1000) }));
    await limited(countUp(db, "studio-request", user.id, 2, 86_400));
    later(c, notify(ctx, "reviewers", { subject: `${user.name} asks for a studio`, text: [`${user.name}, ${user.email}`, link, about] }));
    return c.json({ ok: true }, 202);
  });

  app.post("/studio/games", async (c) => {
    const { studio } = await requireStudio(c);
    const { title } = await body(c, details.pick({ title: true }));
    const slug = slugify(title);
    if (slug.length < 2) throw new HttpError(400, "invalid", "title: use at least two letters or numbers from a to z");
    if (RESERVED.test(slug)) throw new HttpError(409, "taken", "That title cannot be used. Choose another one");
    await limited(countUp(db, "new-game", studio.id, 20, 3600));
    try {
      const [game] = await db.insert(games).values({ slug, studioId: studio.id, draft: { title, ...EMPTY } }).returning({ id: games.id });
      return c.json(game, 201);
    } catch (error) {
      if (isDuplicate(error)) throw new HttpError(409, "taken", "A game with that title already exists");
      throw error;
    }
  });

  app.get("/studio/games/:id", async (c) => {
    const { user, game } = await requireGame(c);
    // Asked for once per visit. The page also looks here while a ZIP is checked, and does not need the numbers then.
    const stats = c.req.query("numbers") ? await numbersOf(game) : undefined;
    const list = await db.query.versions.findMany({ where: eq(versions.gameId, game.id), orderBy: desc(versions.number), limit: 30 });
    const decisions = list.length
      ? await db.query.reviews.findMany({ where: inArray(reviews.versionId, list.map((v) => v.id)), orderBy: desc(reviews.createdAt) })
      : [];
    return c.json({
      id: game.id, slug: game.slug, status: game.status, draft: game.draft, liveVersionId: game.liveVersionId, plays: game.plays, likes: game.likes, dislikes: game.dislikes,
      twoStep: Boolean(user.twoFactorEnabled), pageInReview: game.detailsSubmittedAt !== null, pageNote: game.detailsNote, publicUrl: game.status === "live" ? `${config.siteOrigin}/game/${game.slug}` : null, stats,
      pendingEdits: Boolean(game.published) && JSON.stringify(game.published) !== JSON.stringify(game.draft),
      versions: list.map((v) => ({
        id: v.id, number: v.number, status: v.status, notes: v.notes, bytes: v.bytes, fileCount: v.fileCount, findings: v.findings, createdAt: v.createdAt,
        previewOrigin: v.filesHash ? config.gamesOriginTemplate.replace("{id}", v.previewId) : null,
        review: decisions.find((r) => r.versionId === v.id)?.note ?? null,
      })),
    });
  });

  app.put("/studio/games/:id", async (c) => {
    const { game } = await requireGame(c);
    const draft = await body(c, details);
    const saved = await db.update(games).set({ draft: { ...draft, cover: game.draft.cover } }).where(and(eq(games.id, game.id), notInReview(game.id))).returning({ id: games.id });
    if (!saved.length) throw new HttpError(409, "in_review", "Details are locked while a version is in review");
    return c.json({ ok: true });
  });

  app.put("/studio/games/:id/cover", async (c) => {
    const { game } = await requireGame(c);
    const sent = await readBody(c.req.raw, 5 * 1024 ** 2);
    await limited(countUp(db, "cover", game.studioId, 30, 86_400));
    const stream = () => new Blob([sent]).stream();
    const image = await (async () => {
      // Drawn again from pixels, which drops metadata and anything hidden in the file.
      const about = await env.IMAGES.info(stream());
      if (!["image/png", "image/jpeg", "image/webp"].includes(about.format) || !("width" in about)) return null;
      if (about.width < 640 || about.height < 480) throw new HttpError(400, "too_small", "The cover must be at least 640 by 480 pixels");
      const drawn = await env.IMAGES.input(stream()).transform({ width: 960, height: 720, fit: "cover" }).output({ format: "image/webp", quality: 82 });
      return drawn.response().arrayBuffer();
    })().catch((error) => {
      if (error instanceof HttpError) throw error;
      // Either not a picture, or this month's free picture changes are used up. The log says which.
      console.warn("A cover was not accepted", error);
      return null;
    });
    if (!image?.byteLength) throw new HttpError(400, "invalid", "This image could not be read. Use PNG, JPEG or WebP");
    const cover = `${await sha256(image)}.webp`;
    await storage.bucket.put(`covers/${cover}`, image);
    const saved = await db.update(games).set({ draft: sql`json_set(${games.draft}, '$.cover', ${cover})` }).where(and(eq(games.id, game.id), notInReview(game.id))).returning({ id: games.id });
    if (!saved.length) throw new HttpError(409, "in_review", "The cover is locked while a version is in review");
    return c.json({ cover });
  });

  // ---- Uploads. The Studio asks for a short-lived address, sends the ZIP there, and then says that it is done.

  app.post("/studio/games/:id/versions", async (c) => {
    const { studio, game } = await requireGame(c);
    const { notes, bytes } = await body(c, z.object({ notes: z.string().trim().max(500).default(""), bytes: z.number().int().min(1).max(LIMITS.zipBytes, "The ZIP is larger than 20 MB") }));
    const [used] = await db.select({
      today: sql<number>`count(case when ${versions.createdAt} > ${Date.now() - 86_400_000} then 1 end)`,
      waiting: sql<number>`count(case when ${versions.status} in ('waiting_for_checks', 'checking') then 1 end)`,
      bytes: sql<number>`coalesce(sum(case when ${versions.filesHash} is not null then ${versions.bytes} end), 0)`,
    }).from(versions).innerJoin(games, eq(games.id, versions.gameId)).where(eq(games.studioId, studio.id));
    if (used!.today >= QUOTA.uploadsPerDay) throw new HttpError(429, "slow_down", `That is ${QUOTA.uploadsPerDay} uploads in one day. Continue tomorrow`);
    if (used!.waiting >= QUOTA.waiting) throw new HttpError(409, "waiting", "Your earlier uploads are still being checked. Wait until one of them is done");
    if (used!.bytes >= QUOTA.bytes) throw new HttpError(409, "full", "Your games use 1 GB, which is the limit for now. Old versions are removed after 30 days, or write to us");
    const [version] = await db.insert(versions).values({
      gameId: game.id, number: nextNumber(game.id), status: "uploading", notes, previewId: `p-${crypto.randomUUID().replaceAll("-", "")}`,
    }).returning({ id: versions.id });
    return c.json({ id: version!.id, upload: await uploadAddress(config, version!.id, bytes) }, 201);
  });

  /** The way for ZIPs while there are no keys for direct uploads. The file only passes through, straight into the bucket. */
  app.put("/uploads/:ticket", async (c) => {
    const ticket = readTicket(config, c.req.param("ticket"));
    if (!ticket) throw new HttpError(403, "expired", "This upload link has expired. Start the upload again");
    if (Number(c.req.header("content-length")) !== ticket.bytes || !c.req.raw.body) throw new HttpError(400, "invalid", "This is not the file that was announced");
    const [version] = await db.select({ status: versions.status }).from(versions).where(eq(versions.id, ticket.id));
    // The condition makes the bucket refuse a second file under the same name.
    const saved = version?.status === "uploading" && (await env.QUARANTINE.put(zipKey(ticket.id), c.req.raw.body as ReadableStream, { onlyIf: new Headers({ "If-None-Match": "*" }) }));
    if (!saved) throw new HttpError(409, "used", "This upload link was already used");
    return c.json({ ok: true });
  });

  app.post("/studio/games/:id/versions/:version/uploaded", async (c) => {
    const { studio, game } = await requireGame(c);
    const id = parse(z.uuid(), c.req.param("version"));
    const [version] = await db.select({ status: versions.status }).from(versions).where(and(eq(versions.id, id), eq(versions.gameId, game.id)));
    if (!version) throw notFound("Version");
    if (version.status === "uploading") {
      const zip = await env.QUARANTINE.head(zipKey(id));
      if (!zip) throw new HttpError(409, "not_uploaded", "The ZIP has not arrived. Upload it again");
      if (zip.size > LIMITS.zipBytes) {
        await env.QUARANTINE.delete(zipKey(id));
        throw new HttpError(413, "too_large", "The ZIP is larger than 20 MB");
      }
      // The program that checks ZIPs runs on our own computer, so somebody may have to start it.
      if (await enqueue(ctx, id)) later(c, countUp(db, "uploads-waiting", "", 1, 6 * 3600).then((first) => first ? notify(ctx, "reviewers", {
        subject: "An upload is waiting to be checked", text: [`${studio.name} uploaded a version of ${game.draft.title}. Start the processor if it is not running.`],
      }) : undefined));
    }
    return c.json({ ok: true }, 202);
  });

  app.post("/studio/games/:id/submit", async (c) => {
    const { user, studio, game } = await requireGame(c);
    const { versionId } = await body(c, z.object({ versionId: z.uuid() }));
    if (!user.twoFactorEnabled) throw new HttpError(403, "two_factor_required", "Turn on two-step sign-in before you submit a game");
    if (game.status === "suspended") throw new HttpError(409, "suspended", "This game is suspended");
    if (!details.safeParse(game.draft).success) throw new HttpError(400, "no_details", "Fill in the store page first");
    if (!game.draft.cover) throw new HttpError(400, "no_cover", "Add a cover image first");
    try {
      // The database allows one version in review per game, whoever is quicker.
      const done = await db.update(versions).set({ status: "in_review", submittedAt: new Date() })
        .where(and(eq(versions.id, versionId), eq(versions.gameId, game.id), eq(versions.status, "ready"), isNotNull(versions.filesHash))).returning({ id: versions.id });
      if (!done.length) throw new HttpError(409, "not_ready", "This version cannot be submitted");
    } catch (error) {
      if (isDuplicate(error)) throw new HttpError(409, "in_review", "Another version is already in review");
      throw error;
    }
    // This review covers the store page as well.
    await db.update(games).set({ detailsSubmittedAt: null, detailsNote: null }).where(eq(games.id, game.id));
    later(c, notify(ctx, { id: user.id }, {
      subject: `We received ${game.draft.title}`,
      text: ["Your game is in the review line. A person will play it, and you get an email with the result either way.", "You can keep the page open or close it. Nothing else is needed from you."],
      button: { label: "See the status", url: `${config.studioOrigin}/games/${game.id}` },
    }));
    later(c, notify(ctx, "reviewers", {
      subject: `Waiting for review: ${game.draft.title}`,
      text: [`${studio.name} sent a version for review.`],
      button: { label: "Open the review page", url: `${config.adminOrigin}/review` },
    }));
    return c.json({ ok: true });
  });

  /** A changed store page of a live game, without a new version. */
  app.post("/studio/games/:id/page", async (c) => {
    const { user, studio, game } = await requireGame(c);
    if (!user.twoFactorEnabled) throw new HttpError(403, "two_factor_required", "Turn on two-step sign-in before you submit a game");
    if (!game.published || game.status !== "live") throw new HttpError(409, "not_live", "The store page goes along with your first version");
    if (JSON.stringify(game.published) === JSON.stringify(game.draft)) throw new HttpError(409, "no_changes", "There is nothing new on the store page");
    const sent = await db.update(games).set({ detailsSubmittedAt: new Date(), detailsNote: null }).where(and(eq(games.id, game.id), eq(games.status, "live"), notInReview(game.id))).returning({ id: games.id });
    if (!sent.length) throw new HttpError(409, "in_review", "This game is already in review");
    later(c, notify(ctx, "reviewers", {
      subject: `Store page to review: ${game.draft.title}`, text: [`${studio.name} changed the store page. The game itself stays the same.`],
      button: { label: "Open the review page", url: `${config.adminOrigin}/review` },
    }));
    return c.json({ ok: true });
  });

  app.post("/studio/games/:id/withdraw", async (c) => {
    const { game } = await requireGame(c);
    await db.update(games).set({ detailsSubmittedAt: null }).where(eq(games.id, game.id));
    await db.update(versions).set({ status: "ready", submittedAt: null }).where(and(eq(versions.gameId, game.id), eq(versions.status, "in_review")));
    return c.json({ ok: true });
  });

  /** Puts an approved version live (used for going back to an older one), or takes the game down with null. */
  app.post("/studio/games/:id/live", async (c) => {
    const { user, game } = await requireGame(c);
    const { versionId } = await body(c, z.object({ versionId: z.uuid().nullable() }));
    if (game.status === "suspended") throw new HttpError(409, "suspended", "This game is suspended");
    // Repeated in the change itself: an admin may switch the game off at the same moment, and that has to win.
    const change = async (set: Partial<typeof games.$inferInsert>, from: ReturnType<typeof sql>) => {
      const [done] = await db.batch([
        db.update(games).set({ ...set, releasePending: true }).where(and(eq(games.id, game.id), from)).returning({ id: games.id }),
        audit(db, user.id, versionId ? "game.version_live" : "game.unpublish", game.id, { versionId }),
      ]);
      return done.length > 0;
    };
    if (versionId === null) {
      if (!(await change({ status: "unpublished" }, sql`${games.status} = 'live'`))) throw new HttpError(409, "not_live", "This game is not live");
    } else {
      const version = await db.query.versions.findFirst({ where: and(eq(versions.id, versionId), eq(versions.gameId, game.id), eq(versions.status, "approved")) });
      if (!version) throw new HttpError(409, "not_approved", "Only approved versions can go live");
      if (!version.filesHash) throw new HttpError(409, "removed", "The files of this version were removed because it is old. Upload them again");
      if ((await storage.hashFolder(folderKey(game.slug, version.id))) !== version.filesHash) throw new Error(`Files of version ${version.id} changed after review`);
      if (!(await change({ status: "live", liveVersionId: version.id }, sql`${games.status} <> 'suspended' and exists (select 1 from game_versions where id = ${version.id} and files_hash is not null)`))) throw new HttpError(409, "suspended", "This game is suspended");
    }
    await settle(ctx, game.id);
    return c.json({ ok: true });
  });

  /** Finished days come from the daily numbers, today from the plays themselves. */
  async function numbersOf(game: typeof games.$inferSelect) {
    const today = midnight(), name = dayName;
    const [days, [now]] = await Promise.all([
      db.select().from(playDays).where(and(eq(playDays.gameId, game.id), gte(playDays.day, name(today - 27 * 86_400_000)))),
      // Yesterday as well, because it is added up only later in the night.
      db.select({
        plays: sql<number>`count(case when ${plays.createdAt} >= ${today} then 1 end)`, loaded: sql<number>`count(case when ${plays.createdAt} >= ${today} and ${plays.loaded} then 1 end)`, mobile: sql<number>`count(case when ${plays.createdAt} >= ${today} and ${plays.mobile} then 1 end)`,
        yesterday: sql<number>`count(case when ${plays.createdAt} < ${today} then 1 end)`, yesterdayLoaded: sql<number>`count(case when ${plays.createdAt} < ${today} and ${plays.loaded} then 1 end)`, yesterdayMobile: sql<number>`count(case when ${plays.createdAt} < ${today} and ${plays.mobile} then 1 end)`,
      }).from(plays).where(and(eq(plays.gameId, game.id), gte(plays.createdAt, new Date(today - 86_400_000)))),
    ]);
    const byDay = new Map(days.map((d) => [d.day, { plays: d.plays, loaded: d.loaded, mobile: d.mobile }]));
    byDay.set(name(today), { plays: now!.plays, loaded: now!.loaded, mobile: now!.mobile });
    byDay.set(name(today - 86_400_000), { plays: now!.yesterday, loaded: now!.yesterdayLoaded, mobile: now!.yesterdayMobile });
    const sum = (what: "plays" | "loaded" | "mobile") => [...byDay.values()].reduce((all, d) => all + d[what], 0);
    return {
      total: { plays: sum("plays"), loaded: sum("loaded"), mobile: sum("mobile"), loadMs: game.typical?.loadMs ?? null, medianSeconds: game.typical?.seconds ?? null },
      days: Array.from({ length: 28 }, (_, i) => {
        const date = name(today - (27 - i) * 86_400_000);
        return { date, plays: byDay.get(date)?.plays ?? 0 };
      }),
    };
  }
}
