import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { and, eq, notInArray } from "drizzle-orm";
import type { Context } from "./context.ts";
import { type GameDetails, games, studios, versions } from "./db/schema.ts";
import { copyInto } from "./storage.ts";
import { folderKey } from "./versions.ts";

const root = path.resolve(import.meta.dirname, "../../../games");
const sdk = path.resolve(import.meta.dirname, "../../../packages/sdk/dist/v1.js");

/** Publishes our own games from the repository. A game whose files did not change is left alone. */
export async function seed({ db, storage }: Pick<Context, "db" | "storage">) {
  await db.insert(studios).values({ name: "hiiigames", slug: "hiiigames", agreedAt: new Date() }).onConflictDoNothing();
  const studio = (await db.query.studios.findFirst({ where: eq(studios.slug, "hiiigames") }))!;
  const catalog = JSON.parse(await readFile(path.join(root, "catalog.json"), "utf8")) as (Omit<GameDetails, "cover"> & { slug: string; ownShell?: boolean })[];

  // The games Worker serves the SDK from the bucket. Locally the games server reads the build itself.
  if (await stat(sdk).catch(() => null)) await storage.write("sdk/v1.js", await readFile(sdk));

  const gone = await db.update(games).set({ status: "unpublished" })
    .where(and(eq(games.studioId, studio.id), eq(games.status, "live"), notInArray(games.slug, catalog.map((g) => g.slug)))).returning({ slug: games.slug });
  for (const { slug } of gone) await storage.removeRelease(slug);

  for (const { slug, ownShell, ...rest } of catalog) {
    const details: GameDetails = { ...rest, cover: null };
    let game = await db.query.games.findFirst({ where: eq(games.slug, slug) });
    if (game && game.studioId !== studio.id) throw new Error(`"${slug}" belongs to another studio`);
    game ??= (await db.insert(games).values({ slug, studioId: studio.id, draft: details }).returning())[0]!;

    const id = crypto.randomUUID();
    const work = storage.work(id);
    if (!ownShell) await copyInto(path.join(root, "kit"), work);
    await copyInto(path.join(root, slug, "public"), work);
    const live = game.liveVersionId ? await db.query.versions.findFirst({ where: eq(versions.id, game.liveVersionId) }) : null;
    if (live && live.filesHash === (await storage.hashLocal(work)) && live.bytes !== null) {
      await storage.removeWork(id);
      await db.update(games).set({ draft: details, published: details }).where(eq(games.id, game.id));
      continue;
    }
    const files = await storage.addFolder(work, folderKey(slug, id));
    await storage.removeWork(id);
    await db.insert(versions).values({ id, gameId: game.id, number: (live?.number ?? 0) + 1, status: "approved", ...files, previewId: `p-${id}` });
    // A game an admin switched off stays off.
    const status = game.status === "suspended" ? "suspended" : "live";
    await db.update(games).set({ status, draft: details, published: details, liveVersionId: id, publishedAt: game.publishedAt ?? new Date() }).where(eq(games.id, game.id));
    await storage.setRelease(slug, { game: slug, version: id, status });
  }
}
