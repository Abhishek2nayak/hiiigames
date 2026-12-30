import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { folderKey } from "@hiii/game-edge/files";
import type { Hono } from "hono";
import { z } from "zod";
import { type Context, HttpError, audit, body, later, notFound, notify, parse, requireTeam } from "../context.ts";
import { written } from "../db/index.ts";
import { auditLogs, games, jobs, reports, reviews, studios, takedowns, user as users, versions } from "../db/schema.ts";
import type { Email } from "../email.ts";
import { settle } from "../releases.ts";

export function adminRoutes(app: Hono, ctx: Context) {
  const { db, storage, config, sendEmail } = ctx;

  const tellOwner = async (studioId: string, email: Email) => {
    const studio = await db.query.studios.findFirst({ where: eq(studios.id, studioId) });
    if (studio?.ownerId) await notify(ctx, { id: studio.ownerId }, email);
  };

  const switchOff = async (game: typeof games.$inferSelect) => {
    // Files first: if the database fails after this, the game is still off.
    if (game.liveVersionId) await storage.setRelease(game.slug, { game: game.slug, version: game.liveVersionId, status: "suspended" });
    await db.update(games).set({ status: "suspended", releasePending: true }).where(eq(games.id, game.id));
    await settle(ctx, game.id);
  };

  app.get("/admin/overview", async (c) => {
    await requireTeam(ctx, c, "reviewer");
    const [queue, open, log, claims, uploads, pages] = await Promise.all([
      db.select({
        id: versions.id, number: versions.number, notes: versions.notes, submittedAt: versions.submittedAt, findings: versions.findings,
        bytes: versions.bytes, fileCount: versions.fileCount, previewId: versions.previewId, details: games.draft, published: games.published, slug: games.slug, studio: studios.name,
      }).from(versions).innerJoin(games, eq(games.id, versions.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(eq(versions.status, "in_review")).orderBy(asc(versions.submittedAt)).limit(50),
      db.select({ id: reports.id, reason: reports.reason, details: reports.details, createdAt: reports.createdAt, gameId: games.id, slug: games.slug })
        .from(reports).innerJoin(games, eq(games.id, reports.gameId)).where(isNull(reports.resolvedAt)).orderBy(asc(reports.createdAt)).limit(100),
      db.select({ id: auditLogs.id, action: auditLogs.action, details: auditLogs.details, createdAt: auditLogs.createdAt, actor: users.name })
        .from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorId)).orderBy(desc(auditLogs.createdAt)).limit(50),
      db.select({
        id: takedowns.id, name: takedowns.name, email: takedowns.email, work: takedowns.work, createdAt: takedowns.createdAt, slug: games.slug, status: games.status, studio: studios.name,
        // A studio that keeps copying shows up here.
        earlier: sql<number>`(select count(*) from takedowns t join games g on g.id = t.game_id where g.studio_id = ${studios.id} and t.decision = 'accepted')`,
      }).from(takedowns).innerJoin(games, eq(games.id, takedowns.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(isNull(takedowns.decidedAt)).orderBy(asc(takedowns.createdAt)).limit(100),
      // ZIPs that wait for the processor. When this list only grows, nobody has started it.
      db.select({ id: jobs.versionId, slug: games.slug, stage: jobs.stage, attempts: jobs.attempts, worker: jobs.worker, lastError: jobs.lastError, createdAt: jobs.createdAt })
        .from(jobs).innerJoin(versions, eq(versions.id, jobs.versionId)).innerJoin(games, eq(games.id, versions.gameId)).orderBy(asc(jobs.createdAt)).limit(50),
      db.select({ id: games.id, slug: games.slug, submittedAt: games.detailsSubmittedAt, details: games.draft, published: games.published, studio: studios.name })
        .from(games).innerJoin(studios, eq(studios.id, games.studioId)).where(isNotNull(games.detailsSubmittedAt)).orderBy(asc(games.detailsSubmittedAt)).limit(50),
    ]);
    return c.json({
      queue: queue.map(({ previewId, published, ...v }) => ({ ...v, isUpdate: Boolean(published), previewOrigin: config.gamesOriginTemplate.replace("{id}", previewId) })),
      pages,
      reports: open,
      claims,
      uploads,
      log: log.map(({ details, ...l }) => ({ ...l, about: [details.game ?? details.person, details.role].filter(Boolean).join(", ") })),
    });
  });

  app.post("/admin/versions/:id/decision", async (c) => {
    const admin = await requireTeam(ctx, c, "reviewer");
    const id = parse(z.uuid(), c.req.param("id"));
    const { decision, note } = await body(c,
      z.object({ decision: z.enum(reviews.decision.enumValues), note: z.string().trim().max(2000).default("") })
        .refine((b) => b.decision === "approved" || b.note.length >= 10, { path: ["note"], error: "Tell the developer what to change, in at least 10 characters" }));
    const [row] = await db.select({ version: versions, game: games }).from(versions).innerJoin(games, eq(games.id, versions.gameId)).where(eq(versions.id, id));
    if (!row) throw notFound("Version");
    const { version, game } = row;
    if (decision === "approved") {
      if (game.status === "suspended") throw new HttpError(409, "suspended", "Restore the game before approving a version");
      const hash = await storage.hashFolder(folderKey(game.slug, version.id));
      if (hash !== version.filesHash) throw new HttpError(409, "files_changed", "The files changed after they were checked. Do not approve this version");
    }
    // The review is only written while the version still waits, and the rest only happens with this review. So two admins cannot both decide.
    const reviewId = crypto.randomUUID();
    const mine = sql`exists (select 1 from reviews where id = ${reviewId})`;
    const [, decided] = await db.batch([
      written(db, sql`insert into reviews (id, version_id, reviewer_id, decision, note)
        select ${reviewId}, v.id, ${admin.id}, ${decision}, ${note} from game_versions v join games g on g.id = v.game_id
        where v.id = ${id} and v.status = 'in_review' and (${decision} <> 'approved' or g.status <> 'suspended')`),
      db.update(versions).set({ status: decision }).where(and(eq(versions.id, id), mine)).returning({ id: versions.id }),
      written(db, sql`insert into audit_logs (id, actor_id, action, target, details) select ${crypto.randomUUID()}, ${admin.id}, ${`version.${decision}`}, ${id}, ${JSON.stringify({ game: game.slug })} where ${mine}`),
      ...(decision === "approved" ? [db.update(games).set({
        status: "live", liveVersionId: id, published: sql`${games.draft}`, publishedAt: sql`coalesce(${games.publishedAt}, ${Date.now()})`, releasePending: true, detailsSubmittedAt: null, detailsNote: null,
      }).where(and(eq(games.id, game.id), mine))] : []),
    ]);
    if (!decided.length) throw new HttpError(409, "decided", "This version is no longer waiting for review");
    if (decision === "approved") await settle(ctx, game.id);
    const title = game.draft.title;
    later(c, tellOwner(game.studioId, decision === "approved" ? {
      subject: `${title} is live`,
      text: ["Your game passed the review and players can open it now.", ...(note ? [`From the reviewer: ${note}`] : [])],
      button: { label: "See your game", url: `${config.siteOrigin}/game/${game.slug}` },
    } : {
      subject: decision === "rejected" ? `${title} was not accepted` : `${title} needs a few changes`,
      text: ["A person played your game. This is what they wrote:", note, ...(decision === "rejected" ? [] : ["Upload a new version when it is ready and send it again. There is no limit on tries."])],
      button: { label: "Open it in the Studio", url: `${config.studioOrigin}/games/${game.id}` },
    }));
    return c.json({ ok: true });
  });

  /** Only the store page changed. `submittedAt` says which text the reviewer had in front of them. */
  app.post("/admin/games/:id/page", async (c) => {
    const admin = await requireTeam(ctx, c, "reviewer");
    const id = parse(z.uuid(), c.req.param("id"));
    const { decision, note, submittedAt } = await body(c,
      z.object({ decision: z.enum(["approved", "changes_requested"]), note: z.string().trim().max(2000).default(""), submittedAt: z.iso.datetime() })
        .refine((b) => b.decision === "approved" || b.note.length >= 10, { path: ["note"], error: "Tell the developer what to change, in at least 10 characters" }));
    const fine = decision === "approved";
    const [game] = await db.update(games).set({ ...(fine ? { published: sql`${games.draft}` } : {}), detailsSubmittedAt: null, detailsNote: fine ? null : note })
      .where(and(eq(games.id, id), eq(games.detailsSubmittedAt, new Date(submittedAt)))).returning();
    if (!game) throw new HttpError(409, "decided", "This store page is no longer waiting, or it changed. Load the page again");
    await audit(db, admin.id, `page.${decision}`, id, { game: game.slug });
    later(c, tellOwner(game.studioId, {
      subject: fine ? `The new store page of ${game.draft.title} is up` : `The store page of ${game.draft.title} needs a change`,
      text: fine ? ["We looked at your changes, and players see them now."] : ["Your game stays online with the old page. This is what the reviewer wrote:", note],
      button: { label: "Open it in the Studio", url: `${config.studioOrigin}/games/${game.id}` },
    }));
    return c.json({ ok: true });
  });

  app.post("/admin/games/:id", async (c) => {
    const admin = await requireTeam(ctx, c, "reviewer");
    const id = parse(z.uuid(), c.req.param("id"));
    const { action } = await body(c, z.object({ action: z.enum(["suspend", "restore", "feature", "unfeature"]) }));
    const game = await db.query.games.findFirst({ where: eq(games.id, id) });
    if (!game) throw notFound("Game");
    if (action === "suspend") {
      await switchOff(game);
    } else if (action === "restore") {
      const back = await db.update(games).set({ status: sql`case when ${games.liveVersionId} is null then 'draft' else 'live' end`, releasePending: true })
        .where(and(eq(games.id, id), eq(games.status, "suspended"))).returning({ id: games.id });
      if (!back.length) throw new HttpError(409, "not_suspended", "This game is not suspended");
      await settle(ctx, id);
    } else {
      await db.update(games).set({ featured: action === "feature" }).where(eq(games.id, id));
    }
    await audit(db, admin.id, `game.${action}`, id, { game: game.slug });
    if (action === "suspend" || action === "restore") {
      later(c, tellOwner(game.studioId, action === "suspend" ? {
        subject: `${game.draft.title} was switched off`,
        text: ["We took your game offline while we look at a problem with it. Players cannot open it for now.", "Reply to this email if you think this is a mistake."],
      } : { subject: `${game.draft.title} is back`, text: ["We looked into it, and your game is available again."] }));
    }
    return c.json({ ok: true });
  });

  app.post("/admin/takedowns/:id", async (c) => {
    const admin = await requireTeam(ctx, c, "reviewer");
    const id = parse(z.uuid(), c.req.param("id"));
    const { decision, note } = await body(c,
      z.object({ decision: z.enum(["accepted", "refused"]), note: z.string().trim().max(2000).default("") })
        .refine((b) => b.decision === "accepted" || b.note.length >= 10, { path: ["note"], error: "Tell them why, in at least 10 characters" }));
    const [row] = await db.select({ claim: takedowns, game: games }).from(takedowns).innerJoin(games, eq(games.id, takedowns.gameId)).where(eq(takedowns.id, id));
    if (!row) throw notFound("Claim");
    const { claim, game } = row;
    const decided = new HttpError(409, "decided", "Someone already decided this claim");
    if (claim.decidedAt) throw decided;
    if (decision === "accepted") await switchOff(game);
    const changed = await db.update(takedowns).set({ decision, note, decidedAt: new Date() }).where(and(eq(takedowns.id, id), isNull(takedowns.decidedAt))).returning({ id: takedowns.id });
    if (!changed.length) throw decided;
    await audit(db, admin.id, `takedown.${decision}`, id, { game: game.slug });
    const title = game.published?.title ?? game.draft.title;
    if (decision === "accepted") {
      later(c, tellOwner(game.studioId, {
        subject: `${title} was taken down after a copyright claim`,
        text: [`${claim.name} says the game uses their work without permission. We looked at it and took the game offline. This is what they wrote:`, claim.work, ...(note ? [`From our team: ${note}`] : []), "If you have the rights, answer this email and show us, for example with a licence or your original files. If we got it wrong, the game comes back."],
      }));
    }
    later(c, sendEmail(claim.email, decision === "accepted" ? {
      subject: `${title} is offline`,
      text: ["We looked at your copyright claim and took the game offline. The developer can answer it, and we tell you if that changes the result.", ...(note ? [note] : [])],
    } : {
      subject: `Your claim about ${title}`,
      text: ["We looked at your copyright claim and the game stays online. This is why:", note, "Answer this email if there is something we missed."],
    }).catch((error) => ctx.alert("The result of a copyright claim", error)));
    return c.json({ ok: true });
  });

  app.post("/admin/reports/:id/resolve", async (c) => {
    const admin = await requireTeam(ctx, c, "reviewer");
    const id = parse(z.uuid(), c.req.param("id"));
    await db.batch([db.update(reports).set({ resolvedAt: new Date() }).where(eq(reports.id, id)), written(db, sql`insert into audit_logs (id, actor_id, action, target, details)
      select ${crypto.randomUUID()}, ${admin.id}, 'report.resolve', r.id, json_object('game', g.slug) from reports r join games g on g.id = r.game_id where r.id = ${id}`)]);
    return c.json({ ok: true });
  });
}
