import { createHmac } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { strToU8, zipSync, type Zippable } from "fflate";
import sharp from "sharp";
import { createApp } from "../src/app.ts";
import { config } from "../src/config.ts";
import { user as users } from "../src/db/schema.ts";
import { createContext } from "../src/start.ts";

export const PASSWORD = "correct horse battery";

export async function startServer(settings: Partial<typeof config> = {}) {
  const dataDir = await mkdtemp(path.join(tmpdir(), "hiii-api-"));
  const ctx = await createContext({ ...config, dataDir, databaseUrl: "", quiet: true, ...settings }, true);
  const app = await createApp(ctx);
  let visitors = 0;

  /** A browser: keeps its cookies and has its own address. */
  function browser(origin = config.studioOrigin) {
    const jar = new Map<string, string>();
    const remoteAddress = `10.0.0.${++visitors}`;
    async function call(method: "GET" | "POST" | "PUT", url: string, body?: unknown, headers: Record<string, string> = {}) {
      const raw = Buffer.isBuffer(body);
      const response = await app.inject({
        method, url: `/api${url}`, remoteAddress,
        headers: { origin, cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), ...(body !== undefined && !raw ? { "content-type": "application/json" } : {}), ...headers },
        ...(body === undefined ? {} : { payload: raw ? body : JSON.stringify(body) }),
      });
      for (const { name, value } of response.cookies) if (value) jar.set(name, value); else jar.delete(name);
      let json: any = null;
      try { json = response.json(); } catch { /* not every answer has a body */ }
      return { status: response.statusCode, json, headers: response.headers };
    }
    return {
      call,
      get: (url: string) => call("GET", url),
      post: (url: string, body: unknown = {}) => call("POST", url, body),
      put: (url: string, body: unknown, headers?: Record<string, string>) => call("PUT", url, body, headers),
    };
  }
  type Browser = ReturnType<typeof browser>;

  async function lastEmail(to: string) {
    const outbox = path.join(dataDir, "outbox");
    const file = (await readdir(outbox)).filter((f) => f.endsWith(`-${to}.txt`)).sort().at(-1)!;
    return readFile(path.join(outbox, file), "utf8");
  }
  async function signUp(email: string, name = "Test Person") {
    const b = browser();
    const created = await b.post("/auth/sign-up/email", { email, password: PASSWORD, name, adult: true });
    if (created.status !== 200) throw new Error(JSON.stringify(created.json));
    const link = new URL((await lastEmail(email)).match(/http\S+/)![0]);
    await b.get(link.pathname.replace("/api", "") + link.search);
    const signedIn = await b.post("/auth/sign-in/email", { email, password: PASSWORD });
    if (signedIn.status !== 200) throw new Error(JSON.stringify(signedIn.json));
    return b;
  }
  async function enableTwoFactor(b: Browser) {
    const { json } = await b.post("/auth/two-factor/enable", { password: PASSWORD });
    const secret = new URL(json.totpURI).searchParams.get("secret")!;
    const done = await b.post("/auth/two-factor/verify-totp", { code: totp(secret) });
    if (done.status !== 200) throw new Error(JSON.stringify(done.json));
    return secret;
  }
  async function admin(email = "admin@example.com") {
    const b = await signUp(email, "Admin");
    await ctx.db.update(users).set({ role: "admin" }).where(eq(users.email, email));
    await enableTwoFactor(b);
    return b;
  }
  async function upload(b: Browser, gameId: string, zip: Buffer) {
    const { json } = await b.post(`/v1/studio/games/${gameId}/versions`, { notes: "" });
    const url = new URL(json.uploadUrl);
    const sent = await b.put(url.pathname.replace("/api", ""), zip, { "content-type": "application/zip" });
    await ctx.queue.idle();
    return { id: json.id as string, status: sent.status, url };
  }
  return {
    ctx, dataDir, browser, signUp, enableTwoFactor, admin, upload, lastEmail,
    async stop() {
      await app.close();
      await ctx.queue.idle();
      await ctx.close();
      await rm(dataDir, { recursive: true, force: true });
    },
  };
}

export function totp(secret: string) {
  const bits = [...secret.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", key).update(counter).digest();
  const at = hash.at(-1)! & 15;
  return String((hash.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export const zip = (files: Record<string, string | Uint8Array | [Uint8Array, object]>) =>
  Buffer.from(zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === "string" ? strToU8(v) : v])) as Zippable));
export const INDEX = '<script src="/_hiii/sdk/v1.js"></script>';
export const cover = () => sharp({ create: { width: 800, height: 600, channels: 3, background: "#ffb800" } }).png().toBuffer();
export const DETAILS = {
  title: "Mango Drop", tagline: "Catch the falling mangoes", description: "Move the basket and catch every mango before it lands.",
  category: "arcade", mobile: true, controls: [{ input: "Drag", action: "Move the basket" }],
};
