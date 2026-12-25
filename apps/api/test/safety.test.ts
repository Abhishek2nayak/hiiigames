import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { DrizzleQueryError, eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { createAlerts } from "../src/alerts.ts";
import { config } from "../src/config.ts";
import { games, studios, user, versions } from "../src/db/schema.ts";
import type { Email } from "../src/email.ts";
import { DETAILS, PASSWORD, startServer } from "./helpers.ts";

let s: Awaited<ReturnType<typeof startServer>>;
beforeAll(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  s = await startServer({ alertEmail: "team@example.com", turnstileSiteKey: "site-key", turnstileSecret: "the-secret" });
}, 30_000);
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => { vi.restoreAllMocks(); await s.stop(); });

const mails = async (to: string) => {
  const outbox = path.join(s.dataDir, "outbox");
  const files = (await readdir(outbox).catch(() => [])).filter((f) => f.endsWith(`-${to}.txt`));
  return Promise.all(files.map((f) => readFile(path.join(outbox, f), "utf8")));
};

test("the same problem is emailed once an hour, without anyone's data", async () => {
  let clock = 0;
  const sent: Email[] = [];
  const alert = createAlerts({ alertEmail: "team@example.com", siteOrigin: "https://x.example" }, async (_to, email) => { sent.push(email); }, () => clock);
  const broken = new DrizzleQueryError("select * from user where email = $1", ["mina@example.com"], new Error("connection refused"));
  for (let i = 0; i < 5; i++) await alert("GET /api/v1/games", broken);
  expect(sent).toHaveLength(1);
  expect(sent[0]!.subject).toBe("Something broke: GET /api/v1/games");
  expect(JSON.stringify(sent)).toContain("connection refused");
  expect(JSON.stringify(sent)).not.toContain("mina@example.com");

  clock += 61 * 60_000;
  await alert("GET /api/v1/games", broken);
  expect(sent[1]!.text.join()).toContain("4 more times");

  // Everything breaking at once does not fill the inbox.
  for (let i = 0; i < 50; i++) await alert(`Page ${i}`, new Error("down"));
  expect(sent).toHaveLength(11);
});

test("a lost alert is tried again soon, and never breaks what it reports on", async () => {
  let clock = 0;
  const send = vi.fn().mockRejectedValueOnce(new Error("mail is down")).mockResolvedValue(undefined);
  const alert = createAlerts({ alertEmail: "team@example.com", siteOrigin: "https://x.example" }, send, () => clock);
  await alert("Uploads", new Error("disk full"));
  clock += 6 * 60_000;
  await alert("Uploads", new Error("disk full"));
  expect(send).toHaveBeenCalledTimes(2);
});

test("an error in the API reaches the team, and only our own sites can report one", async () => {
  vi.spyOn(s.ctx.storage, "read").mockRejectedValueOnce(new Error("the bucket is gone"));
  const answer = await s.browser().get(`/v1/covers/${"a".repeat(64)}.webp`);
  expect(answer.status).toBe(500);
  expect(JSON.stringify(answer.json)).not.toContain("bucket");
  await expect.poll(async () => (await mails("team@example.com")).join()).toContain("the bucket is gone");

  const report = (headers: Record<string, string>) => s.browser(config.siteOrigin).call("POST", "/internal/problem", { site: "Player site", path: "/game/x" }, headers);
  expect((await report({})).status).toBe(404);
  expect((await report({ "x-hiii-internal": "guess" })).status).toBe(404);
  expect((await report({ "x-hiii-internal": config.internalKey })).status).toBe(202);
  await expect.poll(async () => (await mails("team@example.com")).join()).toContain("For example: /game/x");
});

test("sign-up needs a real answer from the person check", async () => {
  let answer: object = { success: true, action: "signup", hostname: "localhost" };
  const asked: any[] = [];
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url !== "https://challenges.cloudflare.com/turnstile/v0/siteverify") throw new Error(`Unexpected request to ${url}`);
    asked.push(JSON.parse(String(init?.body)));
    return Response.json(answer);
  });
  const person = { email: "real@example.com", password: PASSWORD, name: "Real", adult: true };
  const signUp = (url = "/auth/sign-up/email", token?: string) => s.browser().call("POST", url, person, token ? { "x-captcha-response": token } : {});
  const exists = async () => Boolean(await s.ctx.db.query.user.findFirst({ where: eq(user.email, person.email) }));

  // Without an answer, also when the address is written another way.
  for (const url of ["/auth/sign-up/email", "/auth/sign-up/email/", "/auth//sign-up/email", "/auth/sign-up/email?x=1", "/auth/sign-up/%65mail", "/auth/sign-up/email%2F", "/auth/./sign-up/email", "/auth/SIGN-UP/EMAIL"]) {
    expect((await signUp(url)).status, url).toBeGreaterThanOrEqual(400);
    expect(await exists(), url).toBe(false);
  }
  expect(asked).toEqual([]);

  for (const wrong of [{ success: false, "error-codes": ["timeout-or-duplicate"] }, { success: true, action: "login", hostname: "localhost" }, { success: true, action: "signup", hostname: "evil.example" }]) {
    answer = wrong;
    expect((await signUp(undefined, "token")).json.code).toBe("VERIFICATION_FAILED");
  }
  expect(await exists()).toBe(false);

  answer = { success: true, action: "signup", hostname: "localhost" };
  expect((await signUp(undefined, "token")).status).toBe(200);
  expect(await exists()).toBe(true);
  expect(asked.at(-1)).toMatchObject({ secret: "the-secret", response: "token", remoteip: expect.stringMatching(/^10\.0\.0\./) });
  // Signing in has no check.
  expect((await s.browser().post("/auth/sign-in/email", { email: person.email, password: PASSWORD })).json.code).toBe("EMAIL_NOT_VERIFIED");
}, 30_000);

test("a copyright claim is read by a person, and an accepted one takes the game offline", async () => {
  // Accounts straight in the database, because sign-up has the check on here.
  const account = async (email: string, name: string, role: "player" | "admin" = "player") => {
    await s.ctx.auth.api.signUpEmail({ body: { email, password: PASSWORD, name, adult: true } });
    const [row] = await s.ctx.db.update(user).set({ emailVerified: true, role }).where(eq(user.email, email)).returning();
    const b = s.browser();
    expect((await b.post("/auth/sign-in/email", { email, password: PASSWORD })).status).toBe(200);
    return { b, id: row!.id };
  };
  const [dev, admin] = await Promise.all([account("dev@example.com", "Dev"), account("admin@example.com", "Admin", "admin")]);
  await s.enableTwoFactor(admin.b);
  const [studio] = await s.ctx.db.insert(studios).values({ slug: "copy-cats", name: "Copy Cats", ownerId: dev.id, agreedAt: new Date() }).returning();
  const [game] = await s.ctx.db.insert(games).values({ slug: "mango-drop", studioId: studio!.id, draft: { ...DETAILS, cover: null } as any }).returning();
  const live = crypto.randomUUID();
  await s.ctx.db.insert(versions).values({ id: live, gameId: game!.id, number: 1, status: "approved", previewId: `p-${live}` });
  const claim = { game: "http://localhost:3000/game/mango-drop?from=x", name: "Asha Rao", email: "asha@example.com", work: "The mango drawings are mine: https://asha.example/mangoes", truthful: true };
  const send = (change: object = {}, b = s.browser(config.siteOrigin)) => b.post("/v1/takedowns", { ...claim, ...change });

  expect((await send()).json.error.code).toBe("no_game"); // Nobody learns about games that are not public.
  await s.ctx.db.update(games).set({ status: "live", liveVersionId: live, published: { ...DETAILS, cover: null } as any }).where(eq(games.id, game!.id));
  await s.ctx.storage.setRelease("mango-drop", { game: "mango-drop", version: live, status: "live" });
  for (const bad of [{ email: "nope" }, { work: "mine" }, { truthful: false }, { game: "https://evil.example/" }]) expect((await send(bad)).status, JSON.stringify(bad)).toBeGreaterThanOrEqual(400);

  expect((await send()).status).toBe(201);
  expect((await send({ game: "mango-drop" })).status).toBe(201);
  await expect.poll(async () => (await mails("admin@example.com")).join()).toContain("Copyright claim: Mango Drop");
  // The receipt goes to an address nobody confirmed, so it cannot carry someone's own message.
  await expect.poll(async () => (await mails("asha@example.com")).length).toBe(2);
  expect((await mails("asha@example.com")).join()).not.toContain("asha.example");

  const open = async () => (await admin.b.get("/v1/admin/overview")).json.claims;
  const [first, second] = await open();
  expect(first).toMatchObject({ slug: "mango-drop", studio: "Copy Cats", name: "Asha Rao", earlier: 0 });
  const decide = (id: string, body: object, b = admin.b) => b.post(`/v1/admin/takedowns/${id}`, body);
  expect((await decide(first.id, { decision: "accepted" }, dev.b)).status).toBe(404);
  expect((await decide(first.id, { decision: "refused", note: "" })).status).toBe(400);
  expect((await s.browser().get("/v1/games/mango-drop")).status).toBe(200);

  expect((await decide(first.id, { decision: "accepted" })).status).toBe(200);
  expect((await decide(first.id, { decision: "refused", note: "Changed my mind about it" })).status).toBe(409);
  expect((await s.browser().get("/v1/games/mango-drop")).status).toBe(404);
  expect(JSON.parse(await readFile(path.join(s.dataDir, "storage/live/mango-drop.json"), "utf8"))).toMatchObject({ status: "suspended" });
  await expect.poll(async () => (await mails("dev@example.com")).join()).toContain("taken down after a copyright claim");
  const told = (await mails("dev@example.com")).join();
  expect(told).toContain("https://asha.example/mangoes");
  expect(told).not.toContain("asha@example.com");
  await expect.poll(async () => (await mails("asha@example.com")).join()).toContain("Mango Drop is offline");

  // The next one shows that this studio did it before.
  expect(await open()).toMatchObject([{ id: second.id, earlier: 1, status: "suspended" }]);
  expect((await decide(second.id, { decision: "refused", note: "This is the same claim again" })).status).toBe(200);
  await expect.poll(async () => (await mails("asha@example.com")).join()).toContain("This is the same claim again");
  expect(await open()).toEqual([]);
}, 30_000);
