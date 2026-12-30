import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { connect } from "@hiii/processor/api";
import { processNext } from "@hiii/processor/job";
import type { Scan } from "@hiii/processor/virus";
import { eq } from "drizzle-orm";
import { getPlatformProxy } from "wrangler";
import { createApp } from "../src/app.ts";
import { type Config, type Env, readConfig } from "../src/config.ts";
import { createContext } from "../src/context.ts";
import { user as users } from "../src/db/schema.ts";
import { type Email, render } from "../src/email.ts";
import { totp } from "./things.ts";

export * from "./things.ts";
/** The settings of a computer without any. */
export const config = readConfig({ LOCAL: "1" });
const migrations = path.resolve(import.meta.dirname, "../migrations");

/** A bucket in this process refuses streams of unknown length. The real one gets the length with the request. */
function patient(bucket: R2Bucket): R2Bucket {
  return new Proxy(bucket, {
    get(target, name) {
      if (name === "put") return async (key: string, value: unknown, options?: R2PutOptions) => target.put(key, value instanceof ReadableStream ? await new Response(value).arrayBuffer() : (value as string), options);
      const own = Reflect.get(target, name) as unknown;
      return typeof own === "function" ? own.bind(target) : own;
    },
  });
}

/** The API on a real local database and real local buckets, both empty. */
export async function startServer(settings: Partial<Config> = {}) {
  const platform = await getPlatformProxy({ configPath: path.resolve(import.meta.dirname, "../wrangler.jsonc"), persist: false, envFiles: [] });
  const bindings = platform.env as unknown as Env;
  const env = { ...bindings, LOCAL: "1", QUARANTINE: patient(bindings.QUARANTINE), GAMES: patient(bindings.GAMES) } as Env;
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort()) {
    await env.DB.batch((await readFile(path.join(migrations, file), "utf8")).split("--> statement-breakpoint").map((sql) => env.DB.prepare(sql)));
  }
  const emails: { to: string; email: Email; text: string }[] = [];
  const ctx = createContext(env, { config: settings, sendEmail: async (to, email) => { if (to.startsWith("bounce@")) throw new Error("The mail service is down"); emails.push({ to, email, text: `${email.subject}\n\n${render(email).plain}` }); } });
  const app = createApp(ctx);
  /** What goes on after an answer. */
  const after: Promise<unknown>[] = [];
  const execution = { waitUntil: (work: Promise<unknown>) => void after.push(work), passThroughOnException() {}, props: {} } as unknown as ExecutionContext;
  const send = async (request: Request) => app.fetch(request as never, env, execution);
  let visitors = 0;

  /** A browser: keeps its cookies and has its own address. */
  function browser(origin = config.studioOrigin) {
    const jar = new Map<string, string>();
    const address = `10.0.0.${++visitors}`;
    async function call(method: "GET" | "POST" | "PUT", url: string, body?: unknown, headers: Record<string, string> = {}) {
      const raw = body instanceof Uint8Array ? body : null;
      const response = await send(new Request(`${origin}/api${url}`, {
        method,
        headers: {
          origin, "cf-connecting-ip": address, cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
          ...(raw ? { "content-length": String(raw.length) } : body === undefined ? {} : { "content-type": "application/json" }), ...headers,
        },
        ...(body === undefined ? {} : { body: raw ? Uint8Array.from(raw) : JSON.stringify(body) }),
      }));
      for (const cookie of response.headers.getSetCookie()) {
        const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(cookie)!;
        if (value && !/max-age=0/i.test(cookie)) jar.set(name, value); else jar.delete(name);
      }
      const text = await response.text();
      let json: any = null;
      try { json = JSON.parse(text); } catch { /* not every answer has a body */ }
      return { status: response.status, json, headers: response.headers };
    }
    return {
      call,
      get: (url: string) => call("GET", url),
      post: (url: string, body: unknown = {}) => call("POST", url, body),
      put: (url: string, body: unknown, headers?: Record<string, string>) => call("PUT", url, body, headers),
    };
  }
  type Browser = ReturnType<typeof browser>;

  const mails = (to: string) => emails.filter((e) => e.to === to).map((e) => e.text);
  const lastEmail = (to: string) => mails(to).at(-1) ?? "";
  const code = (to: string) => mails(to).filter((m) => m.includes("is your hiiigames code")).at(-1)!.slice(0, 6);
  /** The same for a new account and for an old one. The name is only used the first time. */
  async function signIn(email: string, name = "Test Person", b = browser()) {
    const asked = await b.call("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" }, { "x-captcha-response": "token" });
    if (asked.status !== 200) throw new Error(JSON.stringify(asked.json));
    const done = await b.post("/auth/sign-in/email-otp", { email, otp: code(email), name, adult: true });
    if (done.status !== 200) throw new Error(JSON.stringify(done.json));
    return b;
  }
  async function enableTwoFactor(b: Browser) {
    const { json } = await b.post("/auth/two-factor/enable", {});
    const secret = new URL(json.totpURI).searchParams.get("secret")!;
    const done = await b.post("/auth/two-factor/verify-totp", { code: totp(secret) });
    if (done.status !== 200) throw new Error(JSON.stringify(done.json));
    return secret;
  }
  async function admin(email = "admin@example.com") {
    const b = await signIn(email, "Admin", browser(config.adminOrigin));
    await ctx.db.update(users).set({ role: "admin" }).where(eq(users.email, email));
    await enableTwoFactor(b);
    return b;
  }

  // ---- The other computer, which checks the uploads.
  const folder = await mkdtemp(path.join(tmpdir(), "hiii-api-"));
  const api = connect({ origin: config.siteOrigin, key: config.processorKey, worker: "test", send, pause: 1 });
  const scanner: Scan = { name: "Test", scan: async () => false };
  const process = (more: Partial<Parameters<typeof processNext>[1]> = {}) => processNext(api, { folder, scanner, log: () => {}, ...more });

  /** Sends a ZIP the way the Studio does, without checking it yet. */
  async function sendZip(b: Browser, gameId: string, file: Buffer) {
    const { json, status } = await b.post(`/v1/studio/games/${gameId}/versions`, { notes: "", bytes: file.length });
    if (status !== 201) return { id: "", status, json, address: "" };
    const address = new URL(json.upload.url).pathname.replace("/api", "");
    const sent = await b.put(address, file, json.upload.headers);
    if (sent.status !== 200) return { id: json.id as string, status: sent.status, json: sent.json, address };
    const done = await b.post(`/v1/studio/games/${gameId}/versions/${json.id}/uploaded`);
    return { id: json.id as string, status: done.status, json: done.json, address };
  }
  async function upload(b: Browser, gameId: string, file: Buffer) {
    const sent = await sendZip(b, gameId, file);
    return { ...sent, outcome: sent.status === 202 ? await process() : null };
  }
  const release = async (id: string) => (await env.GAMES.get(`live/${id}.json`))?.json<Record<string, unknown>>() ?? null;
  return {
    ctx, env, emails, mails, lastEmail, code, browser, signIn, enableTwoFactor, admin, sendZip, upload, process, api, folder, release,
    /** Waits for the emails and everything else that happens after an answer. */
    async settled() { while (after.length) await after.shift(); },
    async stop() {
      await Promise.allSettled(after);
      await platform.dispose();
      await rm(folder, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
export type Server = Awaited<ReturnType<typeof startServer>>;
