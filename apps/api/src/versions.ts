import { and, eq } from "drizzle-orm";
import type { Db } from "./db/index.ts";
import { games, versions } from "./db/schema.ts";
import type { Storage } from "./storage.ts";
import { UploadError, unpack } from "./unpack.ts";

export const zipKey = (versionId: string) => `quarantine/${versionId}.zip`;
export const folderKey = (slug: string, versionId: string) => `games/${slug}/${versionId}`;

/** Checks and unpacks one uploaded ZIP. Safe to run again after a crash. */
export async function processVersion(db: Db, storage: Storage, versionId: string) {
  const [row] = await db
    .select({ slug: games.slug, previewId: versions.previewId })
    .from(versions)
    .innerJoin(games, eq(games.id, versions.gameId))
    .where(and(eq(versions.id, versionId), eq(versions.status, "processing")));
  if (!row) return;
  const folder = folderKey(row.slug, versionId);
  try {
    await storage.remove(folder);
    const result = await unpack(storage.path(zipKey(versionId)), storage.path(folder));
    const filesHash = await storage.hashFolder(folder);
    await storage.setRelease(row.previewId, { game: row.slug, version: versionId, status: "live" });
    await db.update(versions).set({ ...result, filesHash, status: "ready" }).where(eq(versions.id, versionId));
  } catch (error) {
    if (!(error instanceof UploadError)) console.error(error);
    await storage.remove(folder);
    const message = error instanceof UploadError ? error.message : "Something went wrong on our side. Upload the file again.";
    await db.update(versions).set({ status: "failed", findings: [{ level: "error", message }] }).where(eq(versions.id, versionId));
  } finally {
    await storage.remove(zipKey(versionId));
  }
}

/** Runs uploads one at a time, so several large ZIPs cannot exhaust the server. */
export function createQueue(db: Db, storage: Storage) {
  let tail = Promise.resolve();
  const add = (versionId: string) => {
    tail = tail.then(() => processVersion(db, storage, versionId)).catch(console.error);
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
