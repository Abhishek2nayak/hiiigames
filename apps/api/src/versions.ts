import { and, eq, lt } from "drizzle-orm";
import type { Alert } from "./alerts.ts";
import type { Config } from "./config.ts";
import type { Db } from "./db/index.ts";
import { games, session, verification, versions } from "./db/schema.ts";
import type { Storage } from "./storage.ts";
import { UploadError, unpack } from "./unpack.ts";
import { scanForViruses } from "./virus.ts";

/** In the work folder of this machine. */
export const zipKey = (versionId: string) => `${versionId}.zip`;
export const folderKey = (slug: string, versionId: string) => `games/${slug}/${versionId}`;

/** Checks and unpacks one uploaded ZIP. Safe to run again after a crash. */
export async function processVersion(db: Db, storage: Storage, clamav: string, alert: Alert, versionId: string) {
  const [row] = await db
    .select({ slug: games.slug, previewId: versions.previewId })
    .from(versions)
    .innerJoin(games, eq(games.id, versions.gameId))
    .where(and(eq(versions.id, versionId), eq(versions.status, "processing")));
  if (!row) return;
  const folder = folderKey(row.slug, versionId);
  try {
    await Promise.all([storage.removeWork(versionId), storage.removeFolder(folder)]);
    const zip = storage.work(zipKey(versionId));
    // Before anything is unpacked. When the scanner does not answer, the upload fails instead of slipping through.
    if (clamav && (await scanForViruses(clamav, zip))) throw new UploadError("The antivirus scan found something harmful in this ZIP.");
    const { findings } = await unpack(zip, storage.work(versionId));
    if (clamav) findings.push({ level: "pass", message: "The antivirus scan found nothing" });
    const files = await storage.addFolder(storage.work(versionId), folder);
    await storage.setRelease(row.previewId, { game: row.slug, version: versionId, status: "live" });
    await db.update(versions).set({ ...files, findings, status: "ready" }).where(eq(versions.id, versionId));
  } catch (error) {
    if (!(error instanceof UploadError)) void alert("Checking an upload", error);
    await storage.removeFolder(folder).catch(console.error);
    const message = error instanceof UploadError ? error.message : "Something went wrong on our side. Upload the file again.";
    await db.update(versions).set({ status: "failed", findings: [{ level: "error", message }] }).where(eq(versions.id, versionId));
  } finally {
    await Promise.all([storage.removeWork(zipKey(versionId)), storage.removeWork(versionId)]);
  }
}

/** Runs uploads one at a time, so several large ZIPs cannot exhaust the server. */
export function createQueue(db: Db, storage: Storage, { clamav }: Pick<Config, "clamav">, alert: Alert) {
  let tail = Promise.resolve();
  const add = (versionId: string) => {
    tail = tail.then(() => processVersion(db, storage, clamav, alert, versionId)).catch((error) => alert("Checking an upload", error));
  };
  return {
    add,
    idle: () => tail,
    /** Picks up uploads that were being checked when the server last stopped. */
    async resume() {
      const rows = await db.select({ id: versions.id }).from(versions).where(eq(versions.status, "processing"));
      for (const { id } of rows) add(id);
    },
  };
}

/** Removes what nobody needs any more: uploads that never arrived, and expired sessions and links. */
export async function tidy(db: Db) {
  const now = new Date();
  await db.delete(versions).where(and(eq(versions.status, "uploading"), lt(versions.createdAt, new Date(now.getTime() - 86_400_000))));
  await db.delete(session).where(lt(session.expiresAt, now));
  await db.delete(verification).where(lt(verification.expiresAt, now));
}
