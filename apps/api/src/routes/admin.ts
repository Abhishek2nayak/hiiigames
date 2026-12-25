import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { type Context, HttpError, audit, notFound, notify, parse, requireAdmin } from "../context.ts";
import { auditLogs, games, reports, reviews, studios, takedowns, user as users, versions } from "../db/schema.ts";
import type { Email } from "../email.ts";
import { folderKey } from "../versions.ts";

type ById = { Params: { id: string } };

export function adminRoutes(app: FastifyInstance, ctx: Context) {
  const { db, storage, config, sendEmail } = ctx;

  const tellOwner = async (studioId: string, email: Email) => {
    const studio = await db.query.studios.findFirst({ where: eq(studios.id, studioId) });
    if (studio?.ownerId) await notify(ctx, { id: studio.ownerId }, email);
  };

  const switchOff = async (game: typeof games.$inferSelect) => {
    // Files first: if the database fails after this, the game is still off.
    if (game.liveVersionId) await storage.setRelease(game.slug, { game: game.slug, version: game.liveVersionId, status: "suspended" });
    await db.update(games).set({ status: "suspended" }).where(eq(games.id, game.id));
  };

  app.get("/admin/overview", async (request) => {
    await requireAdmin(ctx, request);
    const [queue, open, list, log, claims] = await Promise.all([
      db.select({
        id: versions.id, number: versions.number, notes: versions.notes, submittedAt: versions.submittedAt, findings: versions.findings,
        bytes: versions.bytes, fileCount: versions.fileCount, previewId: versions.previewId, details: games.draft, published: games.published, slug: games.slug, studio: studios.name,
      }).from(versions).innerJoin(games, eq(games.id, versions.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(eq(versions.status, "in_review")).orderBy(asc(versions.submittedAt)).limit(50),
      db.select({ id: reports.id, reason: reports.reason, details: reports.details, createdAt: reports.createdAt, gameId: games.id, slug: games.slug })
        .from(reports).innerJoin(games, eq(games.id, reports.gameId)).where(isNull(reports.resolvedAt)).orderBy(asc(reports.createdAt)).limit(100),
      db.select({ id: games.id, slug: games.slug, status: games.status, featured: games.featured, plays: games.plays, details: games.draft, studio: studios.name })
        .from(games).innerJoin(studios, eq(studios.id, games.studioId)).orderBy(desc(games.createdAt)).limit(200),
      db.select({ id: auditLogs.id, action: auditLogs.action, target: auditLogs.target, createdAt: auditLogs.createdAt, actor: users.name })
        .from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorId)).orderBy(desc(auditLogs.createdAt)).limit(50),
      db.select({
        id: takedowns.id, name: takedowns.name, email: takedowns.email, work: takedowns.work, createdAt: takedowns.createdAt, slug: games.slug, status: games.status, studio: studios.name,
        // A studio that keeps copying shows up here.
        earlier: sql<number>`(select count(*)::int from takedowns t join games g on g.id = t.game_id where g.studio_id = ${studios.id} and t.decision = 'accepted')`,
      }).from(takedowns).innerJoin(games, eq(games.id, takedowns.gameId)).innerJoin(studios, eq(studios.id, games.studioId))
        .where(isNull(takedowns.decidedAt)).orderBy(asc(takedowns.createdAt)).limit(100),
    ]);
    return {
      queue: queue.map(({ previewId, published, ...v }) => ({ ...v, isUpdate: Boolean(published), previewOrigin: config.gamesOriginTemplate.replace("{id}", previewId) })),
      reports: open,
      claims,
      games: list.map(({ details, ...g }) => ({ ...g, title: details.title })),
      log,
    };
  });

  app.post<ById>("/admin/versions/:id/decision", async (request) => {
    const admin = await requireAdmin(ctx, request);
    const id = parse(z.uuid(), request.params.id);
    const { decision, note } = parse(
      z.object({ decision: z.enum(reviews.decision.enumValues), note: z.string().trim().max(2000).default("") })
        .refine((b) => b.decision === "approved" || b.note.length >= 10, { path: ["note"], error: "Tell the developer what to change, in at least 10 characters" }),
      request.body,
    );
    const [row] = await db.select({ version: versions, game: games }).from(versions).innerJoin(games, eq(games.id, versions.gameId)).where(eq(versions.id, id));
    if (!row) throw notFound("Version");
    const { version, game } = row;
    if (decision === "approved") {
      if (game.status === "suspended") throw new HttpError(409, "suspended", "Restore the game before approving a version");
      const hash = await storage.hashFolder(folderKey(game.slug, version.id));
      if (hash !== version.filesHash) throw new HttpError(409, "files_changed", "The files changed after they were checked. Do not approve this version");
    }
    await db.transaction(async (tx) => {
      const changed = await tx.update(versions).set({ status: decision }).where(and(eq(versions.id, id), eq(versions.status, "in_review"))).returning({ id: versions.id });
      if (!changed.length) throw new HttpError(409, "decided", "This version is no longer waiting for review");
      await tx.insert(reviews).values({ versionId: id, reviewerId: admin.id, decision, note });
      if (decision === "approved") {
        await tx.update(games).set({ status: "live", liveVersionId: id, published: game.draft, publishedAt: game.publishedAt ?? new Date() }).where(eq(games.id, game.id));
        // Inside the transaction: if this write fails, the approval is undone too.
        await storage.setRelease(game.slug, { game: game.slug, version: id, status: "live" });
      }
      await tx.insert(auditLogs).values({ actorId: admin.id, action: `version.${decision}`, target: id, details: { game: game.slug } });
    });
    const title = game.draft.title;
    void tellOwner(game.studioId, decision === "approved" ? {
      subject: `${title} is live`,
      text: ["Your game passed the review and players can open it now.", ...(note ? [`From the reviewer: ${note}`] : [])],
      button: { label: "See your game", url: `${config.siteOrigin}/game/${game.slug}` },
    } : {
      subject: decision === "rejected" ? `${title} was not accepted` : `${title} needs a few changes`,
      text: ["A person played your game. This is what they wrote:", note, ...(decision === "rejected" ? [] : ["Upload a new version when it is ready and send it again. There is no limit on tries."])],
      button: { label: "Open it in the Studio", url: `${config.studioOrigin}/games/${game.id}` },
    });
    return { ok: true };
  });

  app.post<ById>("/admin/games/:id", async (request) => {
    const admin = await requireAdmin(ctx, request);
    const id = parse(z.uuid(), request.params.id);
    const { action } = parse(z.object({ action: z.enum(["suspend", "restore", "feature", "unfeature"]) }), request.body);
    const game = await db.query.games.findFirst({ where: eq(games.id, id) });
    if (!game) throw notFound("Game");
    if (action === "suspend") {
      await switchOff(game);
    } else if (action === "restore") {
      if (game.status !== "suspended") throw new HttpError(409, "not_suspended", "This game is not suspended");
      await db.update(games).set({ status: game.liveVersionId ? "live" : "draft" }).where(eq(games.id, id));
      if (game.liveVersionId) await storage.setRelease(game.slug, { game: game.slug, version: game.liveVersionId, status: "live" });
    } else {
      await db.update(games).set({ featured: action === "feature" }).where(eq(games.id, id));
    }
    if (action === "suspend" || action === "restore") {
      void tellOwner(game.studioId, action === "suspend" ? {
        subject: `${game.draft.title} was switched off`,
        text: ["We took your game offline while we look at a problem with it. Players cannot open it for now.", "Reply to this email if you think this is a mistake."],
      } : { subject: `${game.draft.title} is back`, text: ["We looked into it, and your game is available again."] });
    }
    await audit(db, admin.id, `game.${action}`, id, { game: game.slug });
    return { ok: true };
  });

  app.post<ById>("/admin/takedowns/:id", async (request) => {
    const admin = await requireAdmin(ctx, request);
    const id = parse(z.uuid(), request.params.id);
    const { decision, note } = parse(
      z.object({ decision: z.enum(["accepted", "refused"]), note: z.string().trim().max(2000).default("") })
        .refine((b) => b.decision === "accepted" || b.note.length >= 10, { path: ["note"], error: "Tell them why, in at least 10 characters" }),
      request.body,
    );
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
      void tellOwner(game.studioId, {
        subject: `${title} was taken down after a copyright claim`,
        text: [`${claim.name} says the game uses their work without permission. We looked at it and took the game offline. This is what they wrote:`, claim.work, ...(note ? [`From our team: ${note}`] : []), "If you have the rights, answer this email and show us, for example with a licence or your original files. If we got it wrong, the game comes back."],
      });
    }
    void sendEmail(claim.email, decision === "accepted" ? {
      subject: `${title} is offline`,
      text: ["We looked at your copyright claim and took the game offline. The developer can answer it, and we tell you if that changes the result.", ...(note ? [note] : [])],
    } : {
      subject: `Your claim about ${title}`,
      text: ["We looked at your copyright claim and the game stays online. This is why:", note, "Answer this email if there is something we missed."],
    }).catch((error) => ctx.alert("The result of a copyright claim", error));
    return { ok: true };
  });

  app.post<ById>("/admin/reports/:id/resolve", async (request) => {
    const admin = await requireAdmin(ctx, request);
    const id = parse(z.uuid(), request.params.id);
    await db.update(reports).set({ resolvedAt: new Date() }).where(eq(reports.id, id));
    await audit(db, admin.id, "report.resolve", id);
    return { ok: true };
  });
}
