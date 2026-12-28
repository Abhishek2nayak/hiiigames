import { DrizzleQueryError } from "drizzle-orm";
import type { Config } from "./config.ts";
import type { SendEmail } from "./email.ts";

const HOUR = 60 * 60_000;
/** Different problems per hour. When everything breaks at once, ten emails say as much as a thousand. */
const MOST = 10;

/** A failed query lists its values, which can be someone's email. The cause says what went wrong without them. */
function describe(error: unknown) {
  const real = error instanceof DrizzleQueryError ? (error.cause ?? new Error("A database query failed")) : error;
  return (real instanceof Error ? `${real.name}: ${real.message}` : String(real)).slice(0, 500);
}
function trace(error: unknown) {
  const stack = error instanceof Error ? (error.stack ?? "") : "";
  const start = stack.search(/\n\s+at /);
  return start < 0 ? "" : stack.slice(start + 1).split("\n").slice(0, 6).map((line) => line.trim()).join("\n");
}

export type Alert = (where: string, error: unknown, example?: string) => Promise<void>;

/**
 * Logs a problem and emails it to the team. The same problem is sent once an hour, with a count of what came in between.
 * Cloudflare runs many copies of this Worker. `first` asks the database whether another copy was quicker.
 */
export function createAlerts({ alertEmail, siteOrigin }: Pick<Config, "alertEmail" | "siteOrigin">, sendEmail: SendEmail, first: (problem: string) => Promise<boolean> = async () => true, now = Date.now): Alert {
  const known = new Map<string, { quietUntil: number; missed: number }>();
  return async (where, error, example) => {
    console.error(where, error);
    if (!alertEmail) return;
    const problem = describe(error);
    const key = `${where} ${problem}`;
    const before = known.get(key);
    if (before && before.quietUntil > now()) return void before.missed++;
    if ([...known.values()].filter((k) => k.quietUntil > now()).length >= MOST) return;
    // Old ones that never came back make room.
    for (const [old, { quietUntil }] of known) if (quietUntil < now() - 24 * HOUR) known.delete(old);
    const state = { quietUntil: now() + HOUR, missed: 0 };
    known.set(key, state);
    // The database itself can be what is broken. Then one email too many is better than none.
    if (!(await first(key).catch(() => true))) return;
    try {
      await sendEmail(alertEmail, {
        subject: `Something broke: ${where}`,
        text: [problem, ...(example ? [`For example: ${example}`] : []), ...(before?.missed ? [`It happened ${before.missed} more times since the last email about it.`] : []), ...(trace(error) ? [trace(error)] : [])],
        note: `From ${siteOrigin}. The same problem is sent at most once an hour. The log in the Cloudflare dashboard has the rest.`,
      });
    } catch (cause) {
      console.error("Alert not sent", cause);
      // The email service may be back soon.
      state.quietUntil = now() + 5 * 60_000;
    }
  };
}
