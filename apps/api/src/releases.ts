import { and, eq, sql } from "drizzle-orm";
import type { Context } from "./context.ts";
import { games } from "./db/schema.ts";

/**
 * Writes the record that the games Worker serves from, so it says the same as the database.
 * The two cannot change in one step. So the database remembers with `release_pending` that this still has to happen,
 * and the clean-up in tidy.ts does it again if it failed here.
 */
export async function syncRelease({ db, storage }: Pick<Context, "db" | "storage">, gameId: string) {
  for (let tries = 0; tries < 5; tries++) {
    const game = await db.query.games.findFirst({ where: eq(games.id, gameId) });
    if (!game) return;
    const { slug, status, liveVersionId } = game;
    if (liveVersionId && (status === "live" || status === "suspended")) await storage.setRelease(slug, { game: slug, version: liveVersionId, status });
    else await storage.removeRelease(slug);
    const done = await db.update(games).set({ releasePending: false })
      .where(and(eq(games.id, gameId), eq(games.status, status), sql`${games.liveVersionId} is ${liveVersionId}`)).returning({ id: games.id });
    // Otherwise someone changed the game in the meantime, and the record may already be old.
    if (done.length) return;
  }
  throw new Error(`The release of game ${gameId} keeps changing`);
}

/** The same, after the change is already saved. A problem is reported, and repaired by the next clean-up. */
export const settle = (ctx: Context, gameId: string) => syncRelease(ctx, gameId).catch((error) => ctx.alert("Putting a game live or offline", error));
