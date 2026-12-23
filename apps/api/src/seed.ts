import { cp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import type { Context } from "./context.ts";
import { type GameDetails, games, studios, versions } from "./db/schema.ts";
import { folderKey } from "./versions.ts";

const root = path.resolve(import.meta.dirname, "../../../games");

/** Publishes our own games from the repository. A game whose files did not change is left alone. */
export async function seed({ db, storage }: Pick<Context, "db" | "storage">) {
  await db.insert(studios).values({ name: "hiiigames", slug: "hiiigames", agreedAt: new Date() }).onConflictDoNothing();
  const studio = (await db.query.studios.findFirst({ where: eq(studios.slug, "hiiigames") }))!;
  const catalog = JSON.parse(await readFile(path.join(root, "catalog.json"), "utf8")) as (Omit<GameDetails, "cover"> & { slug: string; ownShell?: boolean })[];

  for (const { slug, ownShell, ...rest } of catalog) {
    const details: GameDetails = { ...rest, cover: null };
    let game = await db.query.games.findFirst({ where: eq(games.slug, slug) });
    if (game && game.studioId !== studio.id) throw new Error(`"${slug}" belongs to another studio`);
    game ??= (await db.insert(games).values({ slug, studioId: studio.id, draft: details }).returning())[0]!;

    const id = crypto.randomUUID();
    const folder = folderKey(slug, id);
    if (!ownShell) await cp(path.join(root, "kit"), storage.path(folder), { recursive: true });
    await cp(path.join(root, slug, "public"), storage.path(folder), { recursive: true });
    const filesHash = await storage.hashFolder(folder);
    const live = game.liveVersionId ? await db.query.versions.findFirst({ where: eq(versions.id, game.liveVersionId) }) : null;
    if (live?.filesHash === filesHash) {
      await rm(storage.path(folder), { recursive: true });
      await db.update(games).set({ draft: details, published: details }).where(eq(games.id, game.id));
      continue;
    }
    await db.insert(versions).values({ id, gameId: game.id, number: (live?.number ?? 0) + 1, status: "approved", filesHash, previewId: `p-${id}` });
    // A game an admin switched off stays off.
    const status = game.status === "suspended" ? "suspended" : "live";
    await db.update(games).set({ status, draft: details, published: details, liveVersionId: id, publishedAt: game.publishedAt ?? new Date() }).where(eq(games.id, game.id));
    await storage.setRelease(slug, { game: slug, version: id, status });
  }
}
