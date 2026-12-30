import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { account, games, playDays, plays, studios, user, versions } from "../src/db/schema.ts";
import { hashPassword } from "../src/passwords.ts";
import { nightly } from "../src/tidy.ts";
import { type Server, config, startServer, totp } from "./helpers.ts";

let s: Server;
beforeAll(async () => { s = await startServer({ ownerEmail: "owner@example.com", studioEmails: ["owner@example.com", "asha@example.com", "ben@example.com"] }); });
afterAll(() => s.stop());

/** On the team's own site. */
const member = async (email: string) => { const b = await s.signIn(email, "Member", s.browser(config.adminOrigin)); await s.enableTwoFactor(b); return b; };
const role = async (email: string) => (await s.ctx.db.query.user.findFirst({ where: eq(user.email, email) }))?.role;
const PAGES = ["numbers", "games", "overview", "team"];
const sees = async (b: Awaited<ReturnType<typeof member>>) => Promise.all(PAGES.map(async (page) => (await b.get(`/v1/admin/${page}`)).status));

test("the owner is an admin, the team are reviewers, and everyone sees only what their role allows", { timeout: 30_000 }, async () => {
  const owner = await s.signIn("owner@example.com", "Owner", s.browser(config.adminOrigin));
  expect((await owner.get("/v1/admin/numbers")).json.error.code).toBe("two_factor_required");
  await s.enableTwoFactor(owner);
  const asha = await member("asha@example.com"), stranger = await member("stranger@example.com");
  expect(await sees(owner)).toEqual([200, 200, 200, 200]);
  expect(await sees(asha)).toEqual([200, 200, 200, 404]);
  expect(await sees(stranger)).toEqual([404, 404, 404, 404]);
  expect((await s.browser(config.adminOrigin).get("/v1/admin/numbers")).status).toBe(401);
  // On the other two sites, the pages do not even ask who is there.
  for (const origin of [config.studioOrigin, config.siteOrigin]) {
    expect((await s.browser(origin).get("/v1/admin/numbers")).status).toBe(404);
  }

  const list = (await owner.get("/v1/admin/team")).json.people;
  expect(list).toMatchObject([
    { email: "owner@example.com", role: "admin", owner: true, joined: true }, { email: "asha@example.com", role: "reviewer", joined: true, twoStep: true }, { email: "ben@example.com", role: "reviewer", joined: false },
  ]);

  const give = (b: typeof owner, email: string, to: string) => b.post("/v1/admin/team", { email, role: to });
  expect((await give(asha, "asha@example.com", "admin")).status).toBe(404);
  expect((await give(owner, "owner@example.com", "viewer")).status).toBe(409);
  expect((await give(owner, "asha@example.com", "boss")).status).toBe(400);

  // A viewer can look, and nothing else.
  expect((await give(owner, "Asha@example.com", "viewer")).status).toBe(200);
  expect(await sees(asha)).toEqual([200, 200, 404, 404]);
  for (const path of [`versions/${crypto.randomUUID()}/decision`, `games/${crypto.randomUUID()}`, `takedowns/${crypto.randomUUID()}`, `reports/${crypto.randomUUID()}/resolve`]) expect((await asha.post(`/v1/admin/${path}`)).status, path).toBe(404);

  // Another admin can be made, but nobody takes the owner's place, or their own.
  await give(owner, "asha@example.com", "admin");
  expect((await give(asha, "owner@example.com", "player")).status).toBe(409);
  expect((await give(asha, "asha@example.com", "viewer")).status).toBe(409);
  await give(owner, "asha@example.com", "player");
  expect(await sees(asha)).toEqual([404, 404, 404, 404]);
});

test("a role waits for somebody without an account, and removing them before that works too", { timeout: 30_000 }, async () => {
  const admin = await s.admin("second@example.com");
  await admin.post("/v1/admin/team", { email: "new@example.com", role: "viewer" });
  await admin.post("/v1/admin/team", { email: "ben@example.com", role: "player" });
  await s.settled();
  expect(s.lastEmail("new@example.com")).toContain("You are on the hiiigames team");
  expect(s.mails("ben@example.com")).toEqual([]);
  await s.signIn("new@example.com");
  await s.signIn("ben@example.com");
  expect([await role("new@example.com"), await role("ben@example.com")]).toEqual(["viewer", "player"]);
  expect((await admin.get("/v1/admin/team")).json.people.filter((p: any) => p.email === "new@example.com")).toMatchObject([{ joined: true, role: "viewer" }]);
  // Team members who are not in the settings may open a studio.
  expect((await (await s.signIn("new@example.com")).post("/v1/studio", { name: "New Games", agree: true })).status).toBe(201);
  expect((await (await s.signIn("nobody@example.com")).post("/v1/studio", { name: "Nobody", agree: true })).status).toBe(403);
});

test("the team signs in with a password, gets no codes, and can set a new password", { timeout: 30_000 }, async () => {
  const email = "pass@example.com", first = "first-password-1", next = "second-password-2";
  const old = await s.signIn(email);
  const [person] = await s.ctx.db.update(user).set({ role: "reviewer" }).where(eq(user.email, email)).returning();
  await s.ctx.db.insert(account).values({ id: "pass", accountId: person!.id, providerId: "credential", userId: person!.id, password: await hashPassword(config.authSecret, first) });
  const enter = async (password: string, b = s.browser()) => ({ b, ...(await b.post("/auth/sign-in/email", { email, password })) });

  const code = await s.browser().post("/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
  expect(code.json.code).toBe("USE_PASSWORD");
  expect((await enter("wrong-password-9")).status).toBe(401);
  expect((await enter(first)).status).toBe(200);

  // Two-step sign-in asks for the password when it is set up, and for the app afterwards.
  const { b } = await enter(first);
  expect((await b.post("/auth/two-factor/enable", {})).status).toBe(400);
  const { json } = await b.post("/auth/two-factor/enable", { password: first });
  await b.post("/auth/two-factor/verify-totp", { code: totp(new URL(json.totpURI).searchParams.get("secret")!) });
  expect((await enter(first)).json).toMatchObject({ twoFactorRedirect: true });

  await s.browser().post("/auth/request-password-reset", { email });
  await s.settled();
  const token = /#reset=([\w-]+)/.exec(s.lastEmail(email))![1];
  const reset = (newPassword: string) => s.browser().post("/auth/reset-password", { token, newPassword });
  expect((await reset("short")).json.code).toBe("PASSWORD_TOO_SHORT");
  expect((await reset(next)).status).toBe(200);
  expect((await reset(first)).status).toBe(400); // The link works once.
  expect((await old.get("/auth/get-session")).json).toBeNull();
  expect((await enter(first)).status).toBe(401);
  // Neither a new password nor the old session gets around the second step.
  expect((await enter(next)).json).toMatchObject({ twoFactorRedirect: true });

  const guesser = s.browser();
  let last = 0;
  for (let i = 0; i < 11; i++) last = (await enter(`guess-number-${i}`, guesser)).status;
  expect(last).toBe(429);
  expect((await enter(next)).status).toBe(200);
});

test("signing in without an account says so, in a way the form understands", async () => {
  const b = s.browser(), email = "typo@example.com";
  await b.post("/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
  const answer = await b.post("/auth/sign-in/email-otp", { email, otp: s.code(email) });
  expect([answer.status, answer.json.code]).toEqual([400, "ADULTS_ONLY"]);
  expect(await role(email)).toBeUndefined();
});

test("an account from before the setting becomes the owner's at the next sign-in", async () => {
  await s.ctx.db.update(user).set({ role: "player", twoFactorEnabled: false }).where(eq(user.email, "owner@example.com"));
  await s.signIn("owner@example.com");
  expect(await role("owner@example.com")).toBe("admin");
});

test("visits, plays and the stage of each game reach the team", { timeout: 30_000 }, async () => {
  const visit = (body: object, headers: Record<string, string> = {}) => s.browser(config.siteOrigin).call("POST", "/v1/visits", body, headers);
  expect((await visit({ firstToday: true, mobile: true }, { "cf-ipcountry": "IN" })).status).toBe(204);
  await visit({ firstToday: false, mobile: false }, { "cf-ipcountry": "IN" });
  await visit({ firstToday: true, mobile: false }, { "cf-ipcountry": "<b>" });
  await visit({ firstToday: true, mobile: false }, { "user-agent": "Googlebot/2.1" });
  expect((await visit({ firstToday: "yes" })).status).toBe(400);

  const [owner] = await s.ctx.db.select().from(user).where(eq(user.email, "asha@example.com"));
  const [studio] = await s.ctx.db.insert(studios).values({ slug: "asha", name: "Asha", ownerId: owner!.id, agreedAt: new Date() }).returning();
  const [game, empty] = await s.ctx.db.insert(games).values(["mango", "empty"].map((slug) => ({ slug, studioId: studio!.id, draft: { title: slug, cover: null } as any }))).returning();
  await s.ctx.db.insert(versions).values([1, 2].map((number) => ({ gameId: game!.id, number, status: number === 1 ? "approved" as const : "in_review" as const, previewId: `p${number}` })));
  const ago = (days: number) => new Date(Date.now() - days * 86_400_000);
  await s.ctx.db.insert(plays).values([0, 0, 1].map((d) => ({ gameId: game!.id, mobile: false, createdAt: ago(d) })));
  await s.ctx.db.insert(playDays).values({ gameId: game!.id, day: ago(5).toISOString().slice(0, 10), plays: 7, loaded: 7, mobile: 0 });

  const admin = await s.admin("numbers@example.com");
  const { days, countries, now } = (await admin.get("/v1/admin/numbers")).json;
  expect(days).toHaveLength(28);
  expect(days.at(-1)).toMatchObject({ visitors: 2, visits: 3, mobile: 1, plays: 2 });
  expect(days.at(-1).accounts).toBeGreaterThan(3);
  expect([days.at(-2).plays, days.at(-6).plays]).toEqual([1, 7]);
  expect(countries).toEqual([{ country: "IN", visits: 2 }, { country: "", visits: 1 }]);
  expect(now).toMatchObject({ live: 0, reviews: 1, checks: 0 });
  // Adding up finished days in the night counts nothing twice.
  await nightly(s.ctx);
  expect((await admin.get("/v1/admin/numbers")).json.days.map((d: any) => d.plays)).toEqual(days.map((d: any) => d.plays));

  const list = (await admin.get("/v1/admin/games")).json.games;
  expect(list).toHaveLength(2);
  expect(list.find((g: any) => g.id === game!.id)).toMatchObject({ title: "mango", studio: "Asha", version: { number: 2, status: "in_review" }, reports: 0 });
  expect(list.find((g: any) => g.id === empty!.id).version).toBeNull();
});

test("somebody who may not open a studio yet can ask for one, and the team gets an email", { timeout: 30_000 }, async () => {
  const b = await s.signIn("hopeful@example.com");
  expect((await b.get("/v1/studio")).json).toMatchObject({ studio: null, open: false });
  const ask = (body: object) => b.post("/v1/studio/request", body);
  expect((await ask({ link: "javascript:alert(1)", about: "A game about mangoes" })).status).toBe(400);
  expect((await ask({ link: "https://games.example/mango", about: "A game about mangoes" })).status).toBe(202);
  await s.settled();
  expect(s.emails.some((e) => e.text.includes("asks for a studio") && e.text.includes("https://games.example/mango"))).toBe(true);
  await ask({ link: "https://games.example/mango", about: "A game about mangoes" });
  expect((await ask({ link: "https://games.example/mango", about: "A game about mangoes" })).status).toBe(429);
});
