import { folderKey } from "@hiii/game-edge/files";
import { and, eq, isNotNull, lt, sql } from "drizzle-orm";
import type { Context } from "./context.ts";
import { type Typical, games, playDays, plays, session, verification, versions, visitDays } from "./db/schema.ts";
import { giveUp } from "./jobs.ts";
import { forgetLimits } from "./limits.ts";
import { syncRelease } from "./releases.ts";
import { zipKey } from "./storage.ts";

const DAY = 86_400_000;
const GB = 1024 ** 3;
/** Fewer loads than this say more about one player's connection than about the game. */
export const ENOUGH_LOADS = 20;
/** How long single plays are kept. Afterwards only the numbers per day are left. */
const GUEST_DAYS = 30, PLAYER_DAYS = 90;

/** Every ten minutes: finishes what broke off halfway. */
export async function repair(ctx: Context) {
  const open = await ctx.db.select({ id: games.id }).from(games).where(eq(games.releasePending, true)).limit(20);
  for (const { id } of open) await syncRelease(ctx, id);
  await giveUp(ctx);
}

/** Once a night. Each part runs, also when an earlier one failed. */
export async function nightly(ctx: Context, now = new Date()) {
  const parts: [string, (ctx: Context, now: Date) => Promise<unknown>][] = [
    ["Counting the plays", countDays], ["Typical numbers", findTypical], ["Removing old plays", forgetPlays], ["Removing old uploads", forgetUploads],
    ["Removing old versions", forgetVersions], ["Removing old sign-ins", forgetSessions], ["Looking at the free limits", watchUsage],
  ];
  for (const [name, work] of parts) await work(ctx, now).catch((error) => ctx.alert(`The nightly clean-up: ${name}`, error));
}

const midnight = (time: Date) => new Date(Math.floor(time.getTime() / DAY) * DAY);

/** Adds up finished days. It does the last three again, in case a night was missed. */
async function countDays({ db }: Context, now: Date) {
  const until = midnight(now).getTime();
  await db.run(sql`
    insert into play_days (game_id, day, plays, loaded, mobile)
    select game_id, strftime('%Y-%m-%d', created_at / 1000, 'unixepoch'), count(*), sum(loaded), sum(mobile)
    from plays where created_at >= ${until - 3 * DAY} and created_at < ${until} group by 1, 2
    on conflict (game_id, day) do update set plays = excluded.plays, loaded = excluded.loaded, mobile = excluded.mobile`);
}

/** Medians of the last 28 days, saved with the game. Working them out reads every play, so once a night is enough. */
async function findTypical({ db }: Context, now: Date) {
  const since = now.getTime() - 28 * DAY;
  const median = (kind: string, value: string, where: string) => sql.raw(`
    select game_id, '${kind}' as kind, cast(avg(v) as integer) as value, max(c) as count from (
      select game_id, ${value} as v, row_number() over (partition by game_id order by ${value}) as n, count(*) over (partition by game_id) as c
      from recent where ${where}
    ) where n in ((c + 1) / 2, (c + 2) / 2) group by game_id`);
  const rows = await db.all<{ game_id: string; kind: "phone" | "computer" | "load" | "seconds"; value: number; count: number }>(sql`
    with recent as (select game_id, mobile, loaded, load_ms, seconds from plays where created_at >= ${since})
    ${sql.join([
      median("phone", "load_ms", "load_ms is not null and mobile = 1"), median("computer", "load_ms", "load_ms is not null and mobile = 0"),
      median("load", "load_ms", "load_ms is not null"), median("seconds", "seconds", "loaded = 1"),
    ], sql` union all `)}`);
  const found = new Map<string, Typical>();
  for (const { game_id, kind, value, count } of rows) {
    const typical = found.get(game_id) ?? { phoneMs: null, computerMs: null, loadMs: null, seconds: null };
    if (kind === "load") typical.loadMs = value;
    else if (kind === "seconds") typical.seconds = value;
    else if (count >= ENOUGH_LOADS) typical[`${kind}Ms`] = value;
    found.set(game_id, typical);
  }
  const changes = [...found].map(([id, typical]) => db.update(games).set({ typical }).where(eq(games.id, id)));
  for (let i = 0; i < changes.length; i += 50) {
    const [first, ...rest] = changes.slice(i, i + 50);
    await db.batch([first!, ...rest]);
  }
}

async function forgetPlays({ db }: Context, now: Date) {
  const before = (days: number) => new Date(now.getTime() - days * DAY);
  await db.delete(plays).where(and(sql`${plays.userId} is null`, lt(plays.createdAt, before(GUEST_DAYS))));
  await db.delete(plays).where(lt(plays.createdAt, before(PLAYER_DAYS)));
  const lastDay = before(800).toISOString().slice(0, 10);
  await db.delete(playDays).where(lt(playDays.day, lastDay));
  await db.delete(visitDays).where(lt(visitDays.day, lastDay));
}

/** Uploads that were started and never finished. */
async function forgetUploads({ db, env }: Context, now: Date) {
  const old = await db.select({ id: versions.id }).from(versions).where(and(eq(versions.status, "uploading"), lt(versions.createdAt, new Date(now.getTime() - DAY)))).limit(200);
  if (!old.length) return;
  await env.QUARANTINE.delete(old.map((v) => zipKey(v.id)));
  for (const { id } of old) await db.delete(versions).where(and(eq(versions.id, id), eq(versions.status, "uploading")));
}

/**
 * Files nobody can need any more. A version that was never approved keeps them for 30 days. Of the approved ones,
 * the live one and the last three stay, so there is always a way back. What was decided stays in the database.
 */
async function forgetVersions({ db, storage }: Context, now: Date) {
  const old = await db.all<{ id: string; slug: string; preview_id: string }>(sql`
    select v.id, g.slug, v.preview_id from game_versions v join games g on g.id = v.game_id
    where v.files_hash is not null and v.id is not g.live_version_id and (
      (v.status in ('ready', 'failed', 'changes_requested', 'rejected') and v.created_at < ${now.getTime() - 30 * DAY})
      or (v.status = 'approved' and (select count(*) from game_versions n where n.game_id = v.game_id and n.status = 'approved' and n.number > v.number) >= 3)
    ) order by v.created_at limit 10`);
  for (const { id, slug, preview_id } of old) {
    // First the note that there are no files, so nobody goes back to a version that is half gone.
    const [mine] = await db.update(versions).set({ filesHash: null })
      .where(and(eq(versions.id, id), isNotNull(versions.filesHash), sql`${versions.status} <> 'in_review'`, sql`not exists (select 1 from games where live_version_id = ${id})`)).returning({ id: versions.id });
    if (!mine) continue;
    await storage.removeRelease(preview_id);
    await storage.removeFolder(folderKey(slug, id));
  }
}

async function forgetSessions({ db }: Context, now: Date) {
  await db.delete(session).where(lt(session.expiresAt, now));
  await db.delete(verification).where(lt(verification.expiresAt, now));
  await forgetLimits(db);
}

/** Says so by email before something free runs out. Free: 10 GB in R2, 500 MB in D1. */
async function watchUsage({ db, alert }: Context) {
  const { meta } = await db.run(sql`select 1`);
  const [files] = await db.select({ bytes: sql<number>`coalesce(sum(${versions.bytes}), 0)` }).from(versions).where(isNotNull(versions.filesHash));
  if (meta.size_after > 400 * 1024 ** 2) await alert("The database is filling up", new Error(`${Math.round(meta.size_after / 1024 ** 2)} of 500 MB are used`));
  if (files!.bytes > 8 * GB) await alert("The file storage is filling up", new Error(`Game files use ${(files!.bytes / GB).toFixed(1)} of the free 10 GB`));
}
