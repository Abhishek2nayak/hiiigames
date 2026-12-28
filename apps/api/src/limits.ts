import { lt, sql } from "drizzle-orm";
import type { Db } from "./db/index.ts";
import { limits } from "./db/schema.ts";
import { sha256 } from "@hiii/game-edge/files";

/** Counts one more in the database and says whether that is still fine. For rare things only, because every call is a write. */
export async function countUp(db: Db, what: string, who: string, max: number, seconds: number): Promise<boolean> {
  const now = Date.now();
  const resetsAt = new Date(now + seconds * 1000);
  const over = sql`${limits.resetsAt} <= ${now}`;
  const [row] = await db.insert(limits)
    // Hashed, so the table does not hold anyone's address.
    .values({ key: `${what}:${await sha256(who)}`, count: 1, resetsAt })
    .onConflictDoUpdate({
      target: limits.key,
      set: { count: sql`case when ${over} then 1 else ${limits.count} + 1 end`, resetsAt: sql`case when ${over} then ${resetsAt.getTime()} else ${limits.resetsAt} end` },
    })
    .returning({ count: limits.count });
  return row!.count <= max;
}
export const forgetLimits = (db: Db) => db.delete(limits).where(lt(limits.resetsAt, new Date()));
