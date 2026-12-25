import { eq } from "drizzle-orm";
import type { FastifyRequest } from "fastify";
import type { z } from "zod";
import type { Alert } from "./alerts.ts";
import type { Auth } from "./auth.ts";
import type { Config } from "./config.ts";
import type { Db } from "./db/index.ts";
import { auditLogs, user } from "./db/schema.ts";
import type { Email, SendEmail } from "./email.ts";
import type { Storage } from "./storage.ts";
import type { createQueue } from "./versions.ts";

export type Context = {
  config: Config;
  db: Db;
  auth: Auth;
  /** The same accounts, for Google sign-ins that start in the Studio. */
  studioAuth: Auth;
  storage: Storage;
  sendEmail: SendEmail;
  alert: Alert;
  queue: ReturnType<typeof createQueue>;
};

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

export async function currentUser({ auth }: Context, request: FastifyRequest) {
  const headers = new Headers();
  if (request.headers.cookie) headers.set("cookie", request.headers.cookie);
  return (await auth.api.getSession({ headers }))?.user ?? null;
}
export async function requireUser(ctx: Context, request: FastifyRequest) {
  const user = await currentUser(ctx, request);
  if (!user) throw new HttpError(401, "signed_out", "Sign in first");
  return user;
}
export async function requireAdmin(ctx: Context, request: FastifyRequest) {
  const user = await requireUser(ctx, request);
  // Looks the same as a missing page to everyone else.
  if (user.role !== "admin") throw notFound("Page");
  if (!user.twoFactorEnabled) throw new HttpError(403, "two_factor_required", "Turn on two-step sign-in first");
  return user;
}

/** Tells people about something that already happened, so a mail problem never undoes it. */
export async function notify({ db, sendEmail }: Context, who: { id: string } | { role: "admin" }, email: Email) {
  try {
    const people = await db.select({ email: user.email }).from(user).where("id" in who ? eq(user.id, who.id) : eq(user.role, who.role)).limit(20);
    await Promise.all(people.map((p) => sendEmail(p.email, email)));
  } catch (error) {
    console.error("Notification not sent", error);
  }
}

export const audit = (db: Db, actorId: string, action: string, target: string, details: Record<string, unknown> = {}) =>
  db.insert(auditLogs).values({ actorId, action, target, details });
