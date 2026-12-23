import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Transform, type Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { and, desc, eq, gte, inArray, max, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import sharp from "sharp";
import { z } from "zod";
import { type Context, HttpError, audit, notFound, notify, parse, requireUser } from "../context.ts";
import { CATEGORIES, type GameDetails, games, plays, reviews, studios, versions } from "../db/schema.ts";
import { LIMITS } from "../unpack.ts";
import { folderKey, zipKey } from "../versions.ts";

const UPLOAD_MINUTES = 30;
const RESERVED = /^(p-|www$|api$|studio$|admin$|cdn$|static$|mail$|sdk$|hostile-game$)/;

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
const isDuplicate = (error: unknown) => {
  const code = (e: unknown) => (e as { code?: string } | undefined)?.code;
  return code(error) === "23505" || code((error as Error | undefined)?.cause) === "23505";
};
type ById = { Params: { id: string } };

export function studioRoutes(app: FastifyInstance, ctx: Context) {
  const { db, storage, queue, config } = ctx;

  async function requireStudio(request: FastifyRequest) {
    const user = await requireUser(ctx, request);
    const studio = await db.query.studios.findFirst({ where: eq(studios.ownerId, user.id) });
    if (!studio) throw new HttpError(403, "no_studio", "Create your studio first");
    return { user, studio };
  }
  /** Every game route goes through here, so nobody can touch another studio's game. */
  async function requireGame(request: FastifyRequest<ById>) {
    const { user, studio } = await requireStudio(request);
    const id = parse(z.uuid(), request.params.id);
    const game = await db.query.games.findFirst({ where: and(eq(games.id, id), eq(games.studioId, studio.id)) });
    if (!game) throw notFound("Game");
    return { user, studio, game };
  }
  const inReview = async (gameId: string) =>
    Boolean(await db.query.versions.findFirst({ where: and(eq(versions.gameId, gameId), eq(versions.status, "in_review")) }));

  app.get("/studio", async (request) => {
    const user = await requireUser(ctx, request);
    const studio = await db.query.studios.findFirst({ where: eq(studios.ownerId, user.id) });
    if (!studio) return { studio: null, games: [] };
    const list = await db.query.games.findMany({ where: eq(games.studioId, studio.id), orderBy: desc(games.createdAt) });
    const latest = list.length
      ? await db.selectDistinctOn([versions.gameId], { gameId: versions.gameId, status: versions.status, number: versions.number })
          .from(versions).where(inArray(versions.gameId, list.map((g) => g.id))).orderBy(versions.gameId, desc(versions.number))
      : [];
    return {
      studio: { name: studio.name, slug: studio.slug },
      games: list.map((g) => ({
        id: g.id, slug: g.slug, status: g.status, title: g.draft.title, cover: g.draft.cover, plays: g.plays,
        latest: latest.find((v) => v.gameId === g.id) ?? null,
      })),
    };
  });

  app.post("/studio", async (request, reply) => {
    const user = await requireUser(ctx, request);
    const { name } = parse(z.object({ name: z.string().trim().min(2).max(40), agree: z.literal(true, { error: "Accept the developer agreement to continue" }) }), request.body);
    const slug = slugify(name);
    if (slug.length < 2) throw new HttpError(400, "invalid", "Use at least two letters or numbers from a to z in the name");
    try {
      await db.insert(studios).values({ name, slug, ownerId: user.id, agreedAt: new Date() });
    } catch (error) {
      if (isDuplicate(error)) throw new HttpError(409, "taken", "That studio name is taken, or you already have a studio");
      throw error;
    }
    return reply.status(201).send({ slug });
  });

  app.post("/studio/games", { config: { rateLimit: { max: 20, timeWindow: "1 hour" } } }, async (request, reply) => {
    const { studio } = await requireStudio(request);
    const { title } = parse(details.pick({ title: true }), request.body);
    const slug = slugify(title);
    if (slug.length < 2) throw new HttpError(400, "invalid", "title: use at least two letters or numbers from a to z");
    if (RESERVED.test(slug)) throw new HttpError(409, "taken", "That title cannot be used. Choose another one");
    try {
      const [game] = await db.insert(games).values({ slug, studioId: studio.id, draft: { title, ...EMPTY } }).returning({ id: games.id });
      return await reply.status(201).send(game);
    } catch (error) {
      if (isDuplicate(error)) throw new HttpError(409, "taken", "A game with that title already exists");
      throw error;
    }
  });

  app.get<ById>("/studio/games/:id", async (request) => {
    const { game } = await requireGame(request);
    const list = await db.query.versions.findMany({ where: eq(versions.gameId, game.id), orderBy: desc(versions.number), limit: 30 });
    const decisions = list.length
      ? await db.query.reviews.findMany({ where: inArray(reviews.versionId, list.map((v) => v.id)), orderBy: desc(reviews.createdAt) })
      : [];
    return {
      id: game.id, slug: game.slug, status: game.status, draft: game.draft, liveVersionId: game.liveVersionId, plays: game.plays, likes: game.likes, dislikes: game.dislikes,
      pendingEdits: Boolean(game.published) && JSON.stringify(game.published) !== JSON.stringify(game.draft),
      versions: list.map((v) => ({
        id: v.id, number: v.number, status: v.status, notes: v.notes, bytes: v.bytes, fileCount: v.fileCount, findings: v.findings, createdAt: v.createdAt,
        previewOrigin: v.filesHash ? config.gamesOriginTemplate.replace("{id}", v.previewId) : null,
        review: decisions.find((r) => r.versionId === v.id)?.note ?? null,
      })),
    };
  });

  app.put<ById>("/studio/games/:id", async (request) => {
    const { game } = await requireGame(request);
    const body = parse(details, request.body);
    if (await inReview(game.id)) throw new HttpError(409, "in_review", "Details are locked while a version is in review");
    await db.update(games).set({ draft: { ...body, cover: game.draft.cover } }).where(eq(games.id, game.id));
    return { ok: true };
  });

  app.put<ById>("/studio/games/:id/cover", { bodyLimit: 5 * 1024 ** 2 }, async (request) => {
    const { game } = await requireGame(request);
    if (!Buffer.isBuffer(request.body)) throw new HttpError(415, "invalid", "Send a PNG, JPEG or WebP image");
    if (await inReview(game.id)) throw new HttpError(409, "in_review", "The cover is locked while a version is in review");
    let image: Buffer;
    try {
      // Drawn again from pixels, which drops metadata and anything hidden in the file.
      const source = sharp(request.body, { limitInputPixels: 40_000_000 });
      const { format, width, height } = await source.metadata();
      if (!["png", "jpeg", "webp"].includes(format)) throw new Error("format");
      if (width < 640 || height < 480) throw new HttpError(400, "too_small", "The cover must be at least 640 by 480 pixels");
      image = await source.rotate().resize(960, 720, { fit: "cover" }).webp({ quality: 82 }).toBuffer();
    } catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError(400, "invalid", "This image could not be read. Use PNG, JPEG or WebP");
    }
    const cover = `${createHash("sha256").update(image).digest("hex")}.webp`;
    await storage.write(`covers/${cover}`, image);
    await db.update(games).set({ draft: { ...game.draft, cover } }).where(eq(games.id, game.id));
    return { cover };
  });

  // ---- Uploads. The studio asks for a short-lived address, then the browser sends the ZIP there.

  const sign = (value: string) => createHmac("sha256", config.authSecret).update(`upload:${value}`).digest("base64url");

  app.post<ById>("/studio/games/:id/versions", { config: { rateLimit: { max: 30, timeWindow: "1 hour" } } }, async (request, reply) => {
    const { game } = await requireGame(request);
    const { notes } = parse(z.object({ notes: z.string().trim().max(500).default("") }), request.body);
    const [version] = await db.transaction(async (tx) => {
      await tx.select({ id: games.id }).from(games).where(eq(games.id, game.id)).for("update");
      const [last] = await tx.select({ number: max(versions.number) }).from(versions).where(eq(versions.gameId, game.id));
      return tx.insert(versions).values({
        gameId: game.id, number: (last?.number ?? 0) + 1, status: "uploading", notes, previewId: `p-${randomBytes(16).toString("hex")}`,
      }).returning({ id: versions.id });
    });
    const claim = `${version!.id}.${Date.now() + UPLOAD_MINUTES * 60_000}`;
    return reply.status(201).send({ id: version!.id, uploadUrl: `${config.apiOrigin}/api/v1/uploads/${claim}.${sign(claim)}` });
  });

  app.put<{ Params: { ticket: string }; Body: Readable }>("/uploads/:ticket", { bodyLimit: LIMITS.zipBytes }, async (request, reply) => {
    const [id = "", expires = "", signature = ""] = request.params.ticket.split(".");
    const expected = Buffer.from(sign(`${id}.${expires}`));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected) || Number(expires) < Date.now()) {
      throw new HttpError(403, "expired", "This upload link has expired. Start the upload again");
    }
    const file = storage.work(zipKey(id));
    await mkdir(path.dirname(file), { recursive: true });
    let size = 0;
    const meter = new Transform({
      transform(chunk: Buffer, _encoding, done) {
        size += chunk.length;
        done(size > LIMITS.zipBytes ? new HttpError(413, "too_large", "The ZIP is larger than 100 MB") : null, chunk);
      },
    });
    try {
      // "wx" refuses a second upload to the same address.
      await pipeline(request.body, meter, createWriteStream(file, { flags: "wx" }));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new HttpError(409, "used", "This upload link was already used");
      await storage.removeWork(zipKey(id));
      throw error;
    }
    const updated = await db.update(versions).set({ status: "processing" }).where(and(eq(versions.id, id), eq(versions.status, "uploading"))).returning({ id: versions.id });
    if (!updated.length) {
      await storage.removeWork(zipKey(id));
      throw new HttpError(409, "used", "This upload link was already used");
    }
    queue.add(id);
    return reply.status(202).send({ ok: true });
  });

  app.post<ById>("/studio/games/:id/submit", async (request) => {
    const { user, studio, game } = await requireGame(request);
    const { versionId } = parse(z.object({ versionId: z.uuid() }), request.body);
    if (!user.twoFactorEnabled) throw new HttpError(403, "two_factor_required", "Turn on two-step sign-in before you submit a game");
    if (game.status === "suspended") throw new HttpError(409, "suspended", "This game is suspended");
    if (!details.safeParse(game.draft).success) throw new HttpError(400, "no_details", "Fill in the store page first");
    if (!game.draft.cover) throw new HttpError(400, "no_cover", "Add a cover image first");
    await db.transaction(async (tx) => {
      await tx.select({ id: games.id }).from(games).where(eq(games.id, game.id)).for("update");
      const waiting = await tx.select({ id: versions.id }).from(versions).where(and(eq(versions.gameId, game.id), eq(versions.status, "in_review")));
      if (waiting.length) throw new HttpError(409, "in_review", "Another version is already in review");
      const done = await tx.update(versions).set({ status: "in_review", submittedAt: new Date() })
        .where(and(eq(versions.id, versionId), eq(versions.gameId, game.id), eq(versions.status, "ready"))).returning({ id: versions.id });
      if (!done.length) throw new HttpError(409, "not_ready", "This version cannot be submitted");
    });
    void notify(ctx, { id: user.id }, {
      subject: `We received ${game.draft.title}`,
      text: ["Your game is in the review line. A person will play it, and you get an email with the result either way.", "You can keep the page open or close it. Nothing else is needed from you."],
      button: { label: "See the status", url: `${config.studioOrigin}/games/${game.id}` },
    });
    void notify(ctx, { role: "admin" }, {
      subject: `Waiting for review: ${game.draft.title}`,
      text: [`${studio.name} sent a version for review.`],
      button: { label: "Open the review page", url: `${config.studioOrigin}/review` },
    });
    return { ok: true };
  });

  app.post<ById>("/studio/games/:id/withdraw", async (request) => {
    const { game } = await requireGame(request);
    await db.update(versions).set({ status: "ready", submittedAt: null }).where(and(eq(versions.gameId, game.id), eq(versions.status, "in_review")));
    return { ok: true };
  });

  /** Puts an approved version live (used for going back to an older one), or takes the game down with null. */
  app.post<ById>("/studio/games/:id/live", async (request) => {
    const { user, game } = await requireGame(request);
    const { versionId } = parse(z.object({ versionId: z.uuid().nullable() }), request.body);
    if (game.status === "suspended") throw new HttpError(409, "suspended", "This game is suspended");
    if (versionId === null) {
      if (game.status !== "live") throw new HttpError(409, "not_live", "This game is not live");
      await storage.removeRelease(game.slug);
      await db.update(games).set({ status: "unpublished" }).where(eq(games.id, game.id));
    } else {
      const version = await db.query.versions.findFirst({ where: and(eq(versions.id, versionId), eq(versions.gameId, game.id), eq(versions.status, "approved")) });
      if (!version) throw new HttpError(409, "not_approved", "Only approved versions can go live");
      if ((await storage.hashFolder(folderKey(game.slug, version.id))) !== version.filesHash) throw new Error(`Files of version ${version.id} changed after review`);
      await storage.setRelease(game.slug, { game: game.slug, version: version.id, status: "live" });
      await db.update(games).set({ status: "live", liveVersionId: version.id }).where(eq(games.id, game.id));
    }
    await audit(db, user.id, versionId ? "game.version_live" : "game.unpublish", game.id, { versionId });
    return { ok: true };
  });

  app.get<ById>("/studio/games/:id/stats", async (request) => {
    const { game } = await requireGame(request);
    const since = new Date(Date.now() - 27 * 86_400_000);
    since.setUTCHours(0, 0, 0, 0);
    const day = sql<string>`to_char(${plays.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
    const where = and(eq(plays.gameId, game.id), gte(plays.createdAt, since));
    const [rows, [total]] = await Promise.all([
      db.select({ day, plays: sql<number>`count(*)::int` }).from(plays).where(where).groupBy(day),
      db.select({
        plays: sql<number>`count(*)::int`,
        loaded: sql<number>`count(*) filter (where ${plays.loaded})::int`,
        mobile: sql<number>`count(*) filter (where ${plays.mobile})::int`,
        loadMs: sql<number | null>`(percentile_cont(0.5) within group (order by ${plays.loadMs}))::int`,
        medianSeconds: sql<number | null>`(percentile_cont(0.5) within group (order by ${plays.seconds}) filter (where ${plays.loaded}))::int`,
      }).from(plays).where(where),
    ]);
    const byDay = new Map(rows.map((r) => [r.day, r.plays]));
    return {
      total: total!,
      days: Array.from({ length: 28 }, (_, i) => {
        const date = new Date(since.getTime() + i * 86_400_000).toISOString().slice(0, 10);
        return { date, plays: byDay.get(date) ?? 0 };
      }),
    };
  });
}
