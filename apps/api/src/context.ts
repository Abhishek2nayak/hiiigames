import { eq, inArray } from "drizzle-orm";
import type { Context as Request } from "hono";
import type { z } from "zod";
import { type Alert, createAlerts } from "./alerts.ts";
import { type Auth, createAuth } from "./auth.ts";
import { type Config, type Env, readConfig } from "./config.ts";
import { type Db, openDatabase } from "./db/index.ts";
import { ROLES, type Role, auditLogs, user } from "./db/schema.ts";
import { type Email, type SendEmail, createEmail } from "./email.ts";
import { countUp } from "./limits.ts";
import { type Storage, createStorage } from "./storage.ts";

/** Lives as long as this copy of the Worker, and holds nothing about a single visitor. */
export type Context = {
  env: Env;
  config: Config;
  db: Db;
  auth: Auth;
  /** The same accounts, for Google sign-ins that start in the Studio. */
  studioAuth: Auth;
  storage: Storage;
  sendEmail: SendEmail;
  alert: Alert;
};

export function createContext(env: Env, replace: { config?: Partial<Config>; sendEmail?: SendEmail } = {}): Context {
  const config = { ...readConfig(env), ...replace.config };
  const db = openDatabase(env.DB);
  const sendEmail = replace.sendEmail ?? createEmail(config);
  return {
    env, config, db, sendEmail,
    storage: createStorage(env.GAMES),
    alert: createAlerts(config, sendEmail, (problem) => countUp(db, "alert", problem, 1, 3600)),
    auth: createAuth(db, config, sendEmail),
    studioAuth: createAuth(db, config, sendEmail, config.studioOrigin),
  };
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const notFound = (what: string) => new HttpError(404, "not_found", `${what} not found`);

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0]!;
  const field = issue.path.join(".");
  throw new HttpError(400, "invalid", field ? `${field}: ${issue.message}` : issue.message);
}

/** Reads what was sent, and stops as soon as it is more than allowed. */
export async function readBody(request: globalThis.Request, most: number): Promise<Uint8Array<ArrayBuffer>> {
  const tooLarge = new HttpError(413, "too_large", "That is too much data");
  if (Number(request.headers.get("content-length") ?? 0) > most) throw tooLarge;
  const parts: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    for await (const part of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += part.length;
      if (size > most) throw tooLarge;
      parts.push(part);
    }
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return all;
}
/** The JSON that was sent, checked against a schema. */
export async function body<T extends z.ZodType>(c: Request, schema: T, most = 64 * 1024): Promise<z.infer<T>> {
  const text = new TextDecoder().decode(await readBody(c.req.raw, most));
  let value: unknown = {};
  try {
    if (text) value = JSON.parse(text);
  } catch {
    throw new HttpError(400, "invalid", "This is not valid JSON");
  }
  return parse(schema, value);
}

/** Set by Cloudflare itself, so visitors cannot make one up. */
export const visitor = (c: Request) => c.req.header("cf-connecting-ip") ?? "unknown";
/** For work that goes on after the answer. Its problems have to be handled inside. */
export const later = (c: Request, work: Promise<unknown>) => c.executionCtx.waitUntil(work);

export async function limited(limit: RateLimit | Promise<boolean>, key = "") {
  const fine = limit instanceof Promise ? await limit : (await limit.limit({ key })).success;
  if (!fine) throw new HttpError(429, "slow_down", "Too many requests. Wait a minute, then try again");
}

export async function currentUser({ auth }: Context, c: Request) {
  const cookie = c.req.header("cookie");
  return cookie ? ((await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user ?? null) : null;
}
export async function requireUser(ctx: Context, c: Request) {
  const user = await currentUser(ctx, c);
  if (!user) throw new HttpError(401, "signed_out", "Sign in first");
  return user;
}
/** Someone of the team whose role is at least this one. */
export async function requireTeam(ctx: Context, c: Request, role: Exclude<Role, "player">) {
  const user = await requireUser(ctx, c);
  // Looks the same as a missing page to everyone else.
  if (ROLES.indexOf(user.role as Role) < ROLES.indexOf(role)) throw notFound("Page");
  if (!user.twoFactorEnabled) throw new HttpError(403, "two_factor_required", "Turn on two-step sign-in first");
  return user;
}

/** Tells people about something that already happened, so a mail problem never undoes it. */
export async function notify({ db, sendEmail }: Pick<Context, "db" | "sendEmail">, who: { id: string } | "reviewers", email: Email) {
  try {
    const people = await db.select({ email: user.email }).from(user).where(who === "reviewers" ? inArray(user.role, ["reviewer", "admin"]) : eq(user.id, who.id)).limit(20);
    // One after the other. A Worker may only have a few connections open at a time.
    for (const person of people) await sendEmail(person.email, email);
  } catch (error) {
    console.error("Notification not sent", error);
  }
}

/** Not sent yet: `await` it, or put it into a `db.batch`. */
export const audit = (db: Db, actorId: string, action: string, target: string, details: Record<string, unknown> = {}) =>
  db.insert(auditLogs).values({ actorId, action, target, details });
