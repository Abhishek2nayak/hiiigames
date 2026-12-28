import { cleanPath } from "@hiii/game-edge/paths";
import { LIMITS, folderKey, hashFiles } from "@hiii/game-edge/files";
import { and, eq, inArray, isNull, ne, notInArray, sql } from "drizzle-orm";
import type { Context as Request, Hono } from "hono";
import { z } from "zod";
import { type Context, HttpError, body, later, limited, notFound, notify, visitor } from "../context.ts";
import { CATEGORIES, type GameDetails, games, jobs, studios, versions } from "../db/schema.ts";
import { LEASE_MS, TRIES, claim, giveUp, heldJob, refuse } from "../jobs.ts";
import { settle } from "../releases.ts";
import { sameSecret } from "../secrets.ts";
import { zipKey } from "../storage.ts";

const finding = z.object({ level: z.enum(["error", "warning", "pass"]), message: z.string().max(1000) });
const result = z.object({ findings: z.array(finding).max(40), fileCount: z.number().int().min(1).max(LIMITS.files), bytes: z.number().int().min(1).max(LIMITS.bytes) });
const ownGame = z.object({
  slug: z.string().regex(/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/), hash: z.string(),
  details: z.object({ title: z.string(), tagline: z.string(), description: z.string(), category: z.enum(CATEGORIES), mobile: z.boolean(), controls: z.array(z.object({ input: z.string(), action: z.string() })) }),
});
/** The studio that our own games belong to. It has no owner account, so nobody can sign in to it. */
const OURS = "hiiigames";

/** For the program that checks uploads on the team's computer. It asks for work; nothing ever connects to that computer. */
export function jobRoutes(app: Hono, ctx: Context) {
  const { db, storage, env, config } = ctx;

  app.use("/jobs/*", async (c, next) => {
    if (await sameSecret(c.req.header("authorization") ?? "", `Bearer ${config.processorKey}`)) return next();
    await limited(env.LIMIT_AUTH, visitor(c));
    throw notFound("Page");
  });

  /** Every change needs the token of the current try. A processor that lost its job cannot write anything any more. */
  async function held(c: Request) {
    const row = await heldJob(ctx, c.req.param("id") ?? "", c.req.header("x-hiii-job") ?? "");
    if (!row) throw new HttpError(409, "lost", "This job belongs to somebody else now");
    return row;
  }

  app.post("/jobs/claim", async (c) => {
    const { worker } = await body(c, z.object({ worker: z.string().min(1).max(60) }));
    return c.json({ job: await claim(ctx, worker) });
  });

  app.get("/jobs/:id/zip", async (c) => {
    const { job } = await held(c);
    const zip = await env.QUARANTINE.get(zipKey(job.versionId));
    if (!zip) throw notFound("ZIP");
    return new Response(zip.body, { headers: { "Content-Type": "application/zip", "Content-Length": String(zip.size) } });
  });

  /** Says what it is doing, and keeps the job for a while longer. */
  app.post("/jobs/:id/progress", async (c) => {
    const { job } = await held(c);
    const { stage } = await body(c, z.object({ stage: z.string().max(60) }));
    await db.update(jobs).set({ stage, leaseUntil: new Date(Date.now() + LEASE_MS) }).where(and(eq(jobs.versionId, job.versionId), eq(jobs.token, job.token!)));
    return c.json({ ok: true });
  });

  /** One checked file. It can only end up in the folder of this job, which players cannot reach yet. */
  app.put("/jobs/:id/files/*", async (c) => {
    const { job, game } = await held(c);
    const path = cleanPath(new URL(c.req.url).pathname.split("/files/").slice(1).join("/files/"));
    if (!path) throw new HttpError(400, "invalid", "Bad file name");
    await storage.bucket.put(`${folderKey(game.slug, job.versionId)}/${path}`, (c.req.raw.body as ReadableStream | null) ?? "");
    return c.json({ ok: true });
  });

  app.post("/jobs/:id/finish", async (c) => {
    const { job, version, game } = await held(c);
    const { findings, fileCount, bytes } = await body(c, result);
    // Counts what really arrived instead of believing it.
    const files = await storage.list(folderKey(game.slug, version.id));
    const total = files.reduce((sum, f) => sum + f.size, 0);
    if (files.length !== fileCount || total !== bytes || !files.some((f) => f.name === "index.html")) {
      throw new HttpError(409, "incomplete", `${files.length} files with ${total} bytes arrived, not ${fileCount} with ${bytes}`);
    }
    const [studio] = await db.select({ slug: studios.slug, ownerId: studios.ownerId }).from(studios).where(eq(studios.id, game.studioId));
    const ours = studio!.slug === OURS && studio!.ownerId === null;
    await storage.setRelease(version.previewId, { game: game.slug, version: version.id, status: "live" });
    const mine = sql`exists (select 1 from jobs where version_id = ${version.id} and token = ${job.token})`;
    const [done] = await db.batch([
      db.update(versions).set({ status: ours ? "approved" : "ready", filesHash: await hashFiles(files), bytes, fileCount, findings })
        .where(and(eq(versions.id, version.id), eq(versions.status, "checking"), mine)).returning({ id: versions.id }),
      // Our own games go live by themselves. A game that an admin switched off stays off.
      ...(ours ? [db.update(games).set({
        liveVersionId: version.id, published: game.draft, publishedAt: game.publishedAt ?? new Date(), releasePending: true,
        status: sql`case when ${games.status} = 'suspended' then 'suspended' else 'live' end`,
      }).where(and(eq(games.id, game.id), mine))] : []),
      db.delete(jobs).where(and(eq(jobs.versionId, version.id), eq(jobs.token, job.token!))),
    ]);
    if (!done.length) throw new HttpError(409, "lost", "This job belongs to somebody else now");
    if (ours) await settle(ctx, game.id);
    else tellDeveloper(c, game, version, true);
    return c.json({ ok: true });
  });

  /** `retry` is for trouble on our side. Without it the ZIP itself is the problem, and the developer reads why. */
  app.post("/jobs/:id/fail", async (c) => {
    const { job, version, game } = await held(c);
    const { message, retry, stopped } = await body(c, z.object({ message: z.string().max(1000), retry: z.boolean(), stopped: z.boolean().default(false) }));
    if (!retry) {
      await refuse(ctx, game.slug, version.id, [{ level: "error", message }]);
      tellDeveloper(c, game, version, false);
      return c.json({ ok: true });
    }
    // Somebody stopped the processor on purpose, which says nothing about the ZIP. That try does not count.
    const attempts = stopped ? job.attempts - 1 : job.attempts;
    // Waits a little longer after every try, in case something needs time to come back.
    const free = new Date(Date.now() + (stopped || attempts >= TRIES ? 0 : attempts * 60_000));
    await db.batch([
      db.update(jobs).set({ token: null, leaseUntil: free, attempts, lastError: message, stage: "waiting" }).where(and(eq(jobs.versionId, version.id), eq(jobs.token, job.token!))),
      db.update(versions).set({ status: "waiting_for_checks" }).where(and(eq(versions.id, version.id), eq(versions.status, "checking"))),
    ]);
    if (attempts >= TRIES) await giveUp(ctx);
    return c.json({ ok: true });
  });

  /** Whoever still has the page open sees the result there. After ten minutes, nobody is waiting any more. */
  function tellDeveloper(c: Request, game: typeof games.$inferSelect, version: typeof versions.$inferSelect, fine: boolean) {
    if (Date.now() - version.createdAt.getTime() < 10 * 60_000) return;
    later(c, db.select({ ownerId: studios.ownerId }).from(studios).where(eq(studios.id, game.studioId)).then(([studio]) => studio?.ownerId ? notify(ctx, { id: studio.ownerId }, {
      subject: fine ? `${game.draft.title} is ready to play` : `${game.draft.title} did not pass the check`,
      text: [fine ? "We checked your ZIP and unpacked it. Play your preview, then send it for review." : "There is something in the ZIP that has to change first. The Studio says what it is."],
      button: { label: "Open it in the Studio", url: `${config.studioOrigin}/games/${game.id}` },
    }) : undefined).catch((error) => ctx.alert("Telling a developer about a check", error)));
  }

  // ---- Our own games, straight from the repository.

  /** Takes the whole catalogue. Answers which games changed, each with a job to upload it. */
  app.post("/jobs/own-games", async (c) => {
    const { list, worker } = await body(c, z.object({ list: z.array(ownGame).min(1).max(60), worker: z.string().max(60) }));
    await db.insert(studios).values({ name: "hiiigames", slug: OURS, agreedAt: new Date() }).onConflictDoNothing();
    const [studio] = await db.select().from(studios).where(and(eq(studios.slug, OURS), isNull(studios.ownerId)));
    if (!studio) throw new HttpError(409, "taken", "Somebody else has the studio name hiiigames");

    const slugs = list.map((g) => g.slug);
    // Before anything changes.
    const [foreign] = await db.select({ slug: games.slug }).from(games).where(and(inArray(games.slug, slugs), ne(games.studioId, studio.id))).limit(1);
    if (foreign) throw new HttpError(409, "taken", `"${foreign.slug}" belongs to another studio`);

    const gone = await db.update(games).set({ status: "unpublished", releasePending: true })
      .where(and(eq(games.studioId, studio.id), eq(games.status, "live"), notInArray(games.slug, slugs))).returning({ id: games.id });
    for (const { id } of gone) await settle(ctx, id);

    const work = [];
    for (const { slug, hash, details } of list) {
      const draft: GameDetails = { ...details, cover: null };
      await db.insert(games).values({ slug, studioId: studio.id, draft }).onConflictDoNothing();
      const [row] = await db.select({ game: games, hash: versions.filesHash }).from(games).leftJoin(versions, eq(versions.id, games.liveVersionId)).where(eq(games.slug, slug));
      if (row!.hash === hash) {
        await db.update(games).set({ draft, published: draft, ...(row!.game.status === "unpublished" ? { status: "live" as const, releasePending: true } : {}) }).where(eq(games.id, row!.game.id));
        if (row!.game.status === "unpublished" || row!.game.releasePending) await settle(ctx, row!.game.id);
        continue;
      }
      const id = crypto.randomUUID(), token = crypto.randomUUID();
      await db.batch([
        db.update(games).set({ draft }).where(eq(games.id, row!.game.id)),
        db.insert(versions).values({ id, gameId: row!.game.id, number: nextNumber(row!.game.id), status: "checking", previewId: `p-${id.replaceAll("-", "")}` }),
        // The last try already, so a broken one is not picked up by the queue: it has no ZIP.
        db.insert(jobs).values({ versionId: id, token, worker, attempts: TRIES, leaseUntil: new Date(Date.now() + LEASE_MS), stage: "own game" }),
      ]);
      work.push({ id, token, slug });
    }
    return c.json({ work });
  });

  /** The SDK that games load. The games Worker serves it from the bucket. */
  app.put("/jobs/sdk", async (c) => {
    await storage.bucket.put("sdk/v1.js", c.req.raw.body as ReadableStream);
    return c.json({ ok: true });
  });
}

/** One higher than the last. Part of the insert itself, so two uploads at once cannot get the same number. */
export const nextNumber = (gameId: string) => sql<number>`(select coalesce(max(number), 0) + 1 from game_versions where game_id = ${gameId})`;

