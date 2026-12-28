import { folderKey } from "@hiii/game-edge/files";
import { and, asc, eq, gt, gte, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { Context } from "./context.ts";
import { written } from "./db/index.ts";
import { type Finding, games, jobs, versions } from "./db/schema.ts";

/** How long a processor has a job for itself. It asks for more time while it works. */
export const LEASE_MS = 10 * 60_000;
/** After this many tries that broke off, a person has to look. */
export const TRIES = 3;

const waiting = ["waiting_for_checks", "checking"] as const;

/** Puts an uploaded ZIP into the queue. Doing it twice changes nothing. */
export async function enqueue({ db }: Context, versionId: string) {
  const [, changed] = await db.batch([
    written(db, sql`insert into jobs (version_id) select id from game_versions where id = ${versionId} and status = 'uploading' on conflict do nothing`),
    db.update(versions).set({ status: "waiting_for_checks" }).where(and(eq(versions.id, versionId), eq(versions.status, "uploading"))).returning({ id: versions.id }),
  ]);
  return changed.length > 0;
}

/** Gives the oldest free job to one processor. One statement, so two of them can never get the same. */
export async function claim(ctx: Context, worker: string) {
  const { db, storage } = ctx;
  await giveUp(ctx);
  const now = new Date();
  const next = db.select({ id: jobs.versionId }).from(jobs)
    .where(and(or(isNull(jobs.leaseUntil), lte(jobs.leaseUntil, now)), lt(jobs.attempts, TRIES))).orderBy(asc(jobs.createdAt)).limit(1);
  const [job] = await db.update(jobs)
    .set({ token: crypto.randomUUID(), worker, leaseUntil: new Date(now.getTime() + LEASE_MS), attempts: sql`${jobs.attempts} + 1`, stage: "starting" })
    .where(inArray(jobs.versionId, next)).returning();
  if (!job) return null;
  const [row] = await db.select({ slug: games.slug, number: versions.number, previewId: versions.previewId })
    .from(versions).innerJoin(games, eq(games.id, versions.gameId)).where(eq(versions.id, job.versionId));
  await db.update(versions).set({ status: "checking" }).where(and(eq(versions.id, job.versionId), inArray(versions.status, waiting)));
  // An earlier try may have left files behind.
  if (job.attempts > 1) await storage.removeFolder(folderKey(row!.slug, job.versionId));
  return { id: job.versionId, token: job.token!, attempt: job.attempts, ...row! };
}

/** The job, but only for the processor that has it right now. */
export async function heldJob({ db }: Context, id: string, token: string) {
  const [row] = await db.select({ job: jobs, version: versions, game: games }).from(jobs)
    .innerJoin(versions, eq(versions.id, jobs.versionId)).innerJoin(games, eq(games.id, versions.gameId))
    .where(and(eq(jobs.versionId, id), eq(jobs.token, token), gt(jobs.leaseUntil, new Date())));
  return row ?? null;
}

/** Ends a job with a reason the developer can read, and removes what was already unpacked. */
export async function refuse({ db, storage }: Context, slug: string, versionId: string, findings: Finding[]) {
  await db.batch([
    db.update(versions).set({ status: "failed", findings }).where(and(eq(versions.id, versionId), inArray(versions.status, waiting))),
    db.delete(jobs).where(eq(jobs.versionId, versionId)),
  ]);
  await storage.removeFolder(folderKey(slug, versionId));
}

/** Jobs that broke off too often. */
export async function giveUp(ctx: Context) {
  const stuck = await ctx.db.select({ id: jobs.versionId, slug: games.slug, error: jobs.lastError, stage: jobs.stage }).from(jobs)
    .innerJoin(versions, eq(versions.id, jobs.versionId)).innerJoin(games, eq(games.id, versions.gameId))
    .where(and(gte(jobs.attempts, TRIES), or(isNull(jobs.leaseUntil), lte(jobs.leaseUntil, new Date())))).limit(5);
  for (const { id, slug, error, stage } of stuck) {
    await refuse(ctx, slug, id, [{ level: "error", message: "Something went wrong on our side. Upload the file again." }]);
    await ctx.alert("Checking an upload", new Error(error ?? `The processor stopped answering at "${stage}"`), `${slug}, version ${id}`);
  }
}
