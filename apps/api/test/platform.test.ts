import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { games, playDays, plays, versions } from "../src/db/schema.ts";
import { nightly } from "../src/tidy.ts";
import { DETAILS, INDEX, type Server, cover, startServer, totp, zip } from "./helpers.ts";

let s: Server;
beforeAll(async () => { s = await startServer(); }, 30_000);
afterAll(() => s.stop());

test("accounts: a code by email, adults only, and nobody can make themselves an admin", async () => {
  const b = s.browser();
  const email = "young@example.com";
  const ask = () => b.post("/auth/email-otp/send-verification-otp", { email, type: "sign-in" });
  await ask();
  expect((await b.post("/auth/sign-in/email-otp", { email, otp: "000000", name: "Young", adult: true })).status).toBe(400);
  expect((await b.post("/auth/sign-in/email-otp", { email, otp: s.code(email), name: "Young", adult: false })).status).toBe(400);
  await ask();
  const otp = s.code(email);
  await b.post("/auth/sign-in/email-otp", { email, otp, name: "Young", adult: true, role: "admin" });
  const people = await s.ctx.db.query.user.findMany();
  expect(people.map((u) => u.role)).not.toContain("admin");

  await s.signIn("new@example.com", "New");
  // A code works once.
  expect((await s.browser().post("/auth/sign-in/email-otp", { email: "new@example.com", otp: s.code("new@example.com") })).status).toBe(400);
  // Players have no password, and there is no way to set one.
  for (const [path, body] of [["/auth/sign-up/email", { email: "x@example.com", password: "correct horse battery", name: "X", adult: true }], ["/auth/sign-in/email", { email, password: "correct horse battery" }], ["/auth/reset-password", { token: "guess", newPassword: "correct horse battery" }], ["/auth/email-otp/reset-password", { email, otp, password: "correct horse battery" }]] as const) {
    expect((await s.browser().post(path, body)).status, path).toBeGreaterThanOrEqual(400);
  }
  await s.browser().post("/auth/request-password-reset", { email });
  await s.settled();
  expect(s.mails(email).join()).not.toContain("password for your");
  expect((await s.ctx.db.query.account.findMany()).filter((a) => a.password)).toEqual([]);
});

test("two-step sign-in is also asked for after a code by email", async () => {
  const b = await s.signIn("careful@example.com");
  const secret = await s.enableTwoFactor(b);
  const next = s.browser();
  await next.post("/auth/email-otp/send-verification-otp", { email: "careful@example.com", type: "sign-in" });
  const half = await next.post("/auth/sign-in/email-otp", { email: "careful@example.com", otp: s.code("careful@example.com") });
  expect(half.json).toMatchObject({ twoFactorRedirect: true });
  expect((await next.get("/auth/get-session")).json).toBeNull();
  expect((await next.get("/v1/me/library")).status).toBe(401);
  expect((await next.post("/auth/two-factor/verify-totp", { code: totp(secret) })).status).toBe(200);
  expect((await next.get("/auth/get-session")).json.user.email).toBe("careful@example.com");
});

test("nobody can fill a stranger's inbox with codes", async () => {
  const ask = () => s.browser().post("/auth/email-otp/send-verification-otp", { email: "victim@example.com", type: "sign-in" });
  const answers = [];
  for (let i = 0; i < 7; i++) answers.push((await ask()).status);
  expect(answers).toEqual([200, 200, 200, 200, 200, 429, 429]);
  expect(s.mails("victim@example.com")).toHaveLength(5);
  // An email that could not be sent is not called sent.
  expect((await s.browser().post("/auth/email-otp/send-verification-otp", { email: "bounce@example.com", type: "sign-in" })).json.code).toBe("NOT_SENT");
});

test("a game goes from upload through review to players", async () => {
  const [dev, admin] = await Promise.all([s.signIn("dev@example.com", "Dev"), s.admin()]);
  expect((await dev.post("/v1/studio", { name: "Mango Works", agree: true })).status).toBe(201);
  expect((await dev.post("/v1/studio", { name: "Second Works", agree: true })).json.error.code).toBe("taken");
  // A title is enough to start.
  const { id } = (await dev.post("/v1/studio/games", { title: DETAILS.title })).json;
  expect((await dev.post("/v1/studio/games", { title: DETAILS.title })).json.error.code).toBe("taken");

  const file = zip({ "build/index.html": INDEX, "build/main.js": "fetch('https://ads.badsite.io/x')", "build/empty.css": "", "__MACOSX/x": "junk" });
  const first = await s.upload(dev, id, file);
  expect(first).toMatchObject({ status: 202, outcome: "ready" });
  await s.settled();
  expect(s.lastEmail("admin@example.com")).toContain("An upload is waiting to be checked");
  let game = (await dev.get(`/v1/studio/games/${id}`)).json;
  expect(game.versions[0]).toMatchObject({ status: "ready", fileCount: 3 });
  expect(game.versions[0].findings.filter((f: any) => f.level !== "pass")).toEqual([{ level: "warning", message: expect.stringContaining("ads.badsite.io") }]);
  const preview = new URL(game.versions[0].previewOrigin).hostname.split(".")[0]!;
  expect(await s.release(preview)).toMatchObject({ game: "mango-drop", version: first.id });
  expect((await dev.get("/v1/studio")).json.games).toMatchObject([{ slug: "mango-drop", latest: { number: 1, status: "ready" } }]);

  // Not public, and the same upload address does not work twice.
  expect((await s.browser().get("/v1/games/mango-drop")).status).toBe(404);
  expect((await dev.put(first.address, file)).status).toBe(409);

  const submit = () => dev.post(`/v1/studio/games/${id}/submit`, { versionId: first.id });
  expect((await submit()).json.error.code).toBe("two_factor_required");
  await s.enableTwoFactor(dev);
  expect((await submit()).json.error.code).toBe("no_details");
  expect((await dev.call("PUT", `/v1/studio/games/${id}`, DETAILS)).status).toBe(200);
  expect((await submit()).json.error.code).toBe("no_cover");
  expect((await dev.put(`/v1/studio/games/${id}/cover`, Buffer.from("<svg onload=alert(1)>"), { "content-type": "image/png" })).status).toBe(400);
  const { cover: name } = (await dev.put(`/v1/studio/games/${id}/cover`, await cover(), { "content-type": "image/png" })).json;
  expect((await s.browser().get(`/v1/covers/${name}`)).headers.get("content-type")).toBe("image/webp");
  expect((await submit()).status).toBe(200);
  await s.settled();
  expect(s.lastEmail("admin@example.com")).toContain("Waiting for review: Mango Drop");
  expect(s.lastEmail("dev@example.com")).toContain("We received Mango Drop");
  // Nothing can change while a person is reviewing it.
  expect((await dev.call("PUT", `/v1/studio/games/${id}`, DETAILS)).status).toBe(409);
  expect((await dev.put(`/v1/studio/games/${id}/cover`, await cover(), { "content-type": "image/png" })).status).toBe(409);
  // And there is only one review at a time.
  const second = await s.upload(dev, id, zip({ "index.html": INDEX }));
  expect((await dev.post(`/v1/studio/games/${id}/submit`, { versionId: second.id })).json.error.code).toBe("in_review");

  const decide = (body: object) => admin.post(`/v1/admin/versions/${first.id}/decision`, body);
  expect((await admin.get("/v1/admin/overview")).json.queue).toMatchObject([{ id: first.id, isUpdate: false, studio: "Mango Works" }]);
  expect((await decide({ decision: "rejected", note: "" })).status).toBe(400);
  // Two admins press the button at the same moment. Only one of them decides.
  const both = await Promise.all([decide({ decision: "approved" }), decide({ decision: "approved" })]);
  expect(both.map((a) => a.status).sort()).toEqual([200, 409]);
  expect(await s.ctx.db.query.reviews.findMany()).toHaveLength(1);
  await s.settled();
  expect(s.lastEmail("dev@example.com")).toContain("Mango Drop is live");
  expect(await s.release("mango-drop")).toMatchObject({ version: first.id, status: "live" });
  expect((await s.browser().get("/v1/games?q=mango")).json.games).toHaveLength(1);
  expect((await s.browser().get("/v1/games?q=%25")).json.games).toHaveLength(0);
  expect((await s.browser().get(`/v1/games?q=${"long ".repeat(12)}`)).status).toBe(200);
  expect((await s.browser().get("/v1/games?category=arcade&sort=new&studio=mango-works&slugs=mango-drop")).json.games).toMatchObject([{ slug: "mango-drop", studio: { name: "Mango Works" } }]);
  expect((await s.browser().get("/v1/games?category=puzzle")).json).toEqual({ games: [], more: false });

  // Edits to a live game wait for the next review.
  await dev.call("PUT", `/v1/studio/games/${id}`, { ...DETAILS, title: "Totally Different" });
  expect((await s.browser().get("/v1/games/mango-drop")).json.title).toBe("Mango Drop");

  // The emergency switch, which the developer cannot undo.
  await admin.post(`/v1/admin/games/${id}`, { action: "suspend" });
  expect(await s.release("mango-drop")).toMatchObject({ status: "suspended" });
  expect((await s.browser().get("/v1/games/mango-drop")).status).toBe(404);
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: first.id })).status).toBe(409);
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: null })).status).toBe(409);
  await admin.post(`/v1/admin/games/${id}`, { action: "restore" });
  expect((await admin.post(`/v1/admin/games/${id}`, { action: "restore" })).status).toBe(409);
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: null })).status).toBe(200);
  expect(await s.release("mango-drop")).toBeNull();
  // Only what was approved can come back.
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: second.id })).json.error.code).toBe("not_approved");
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: first.id })).status).toBe(200);
  expect(await s.release("mango-drop")).toMatchObject({ version: first.id, status: "live" });
}, 30_000);

test("studios cannot see or change each other's games", async () => {
  const [owner, other] = await Promise.all([s.signIn("owner@example.com"), s.signIn("other@example.com")]);
  await owner.post("/v1/studio", { name: "Owner Games", agree: true });
  await other.post("/v1/studio", { name: "Other Games", agree: true });
  const { id } = (await owner.post("/v1/studio/games", { title: "Owned Game" })).json;
  const attempts = await Promise.all([
    other.get(`/v1/studio/games/${id}`), other.get(`/v1/studio/games/${id}?numbers=1`), other.post(`/v1/studio/games/${id}/page`), other.call("PUT", `/v1/studio/games/${id}`, DETAILS),
    other.post(`/v1/studio/games/${id}/versions`, { bytes: 10 }), other.post(`/v1/studio/games/${id}/versions/${id}/uploaded`), other.post(`/v1/studio/games/${id}/live`, { versionId: null }),
    other.post(`/v1/studio/games/${id}/withdraw`), other.post(`/v1/studio/games/${id}/submit`, { versionId: id }), other.put(`/v1/studio/games/${id}/cover`, await cover(), { "content-type": "image/png" }),
  ]);
  expect(attempts.map((a) => a.status)).toEqual(Array(10).fill(404));
  expect((await other.get("/v1/admin/overview")).status).toBe(404);
  expect((await s.browser().get("/v1/studio")).status).toBe(401);
}, 30_000);

test("refuses changes from other websites and forged upload tickets", async () => {
  const thief = s.browser("https://evil.example");
  expect((await thief.post("/v1/plays", { gameId: crypto.randomUUID(), mobile: false })).status).toBe(403);
  const ticket = `${crypto.randomUUID()}.${Date.now() + 1e6}.10.forged`;
  expect((await s.browser().put(`/v1/uploads/${ticket}`, zip({ "index.html": INDEX }))).status).toBe(403);
});

test("a version whose files changed after the check cannot be approved", async () => {
  const [dev, admin] = await Promise.all([s.signIn("swap@example.com"), s.admin("admin2@example.com")]);
  await dev.post("/v1/studio", { name: "Swap Studio", agree: true });
  const { id } = (await dev.post("/v1/studio/games", { title: "Swap Game" })).json;
  const version = await s.upload(dev, id, zip({ "index.html": INDEX }));
  await s.env.GAMES.put(`games/swap-game/${version.id}/index.html`, "changed");
  await s.ctx.db.update(versions).set({ status: "in_review" }).where(eq(versions.id, version.id));
  expect((await admin.post(`/v1/admin/versions/${version.id}/decision`, { decision: "approved" })).json.error.code).toBe("files_changed");
}, 30_000);

test("ratings need real play time, and votes are counted once", async () => {
  const player = await s.signIn("player@example.com");
  const { id } = (await player.get("/v1/games/mango-drop")).json;
  const rate = (value: number) => player.call("PUT", `/v1/me/games/${id}/rating`, { value });
  expect((await rate(1)).json.error.code).toBe("not_played");
  expect((await player.post("/v1/plays", { gameId: crypto.randomUUID(), mobile: false })).status).toBe(404);

  const play = (await player.post("/v1/plays", { gameId: id, mobile: false })).json.id;
  await player.post(`/v1/plays/${play}`, { seconds: 9999 });
  expect((await rate(1)).status).toBe(403); // claimed time is capped by the clock
  await s.ctx.db.update(plays).set({ createdAt: new Date(Date.now() - 60_000) }).where(eq(plays.id, play));
  await player.post(`/v1/plays/${play}`, { seconds: 45, loadMs: 1800 });
  await player.post(`/v1/plays/${play}`, { seconds: 12, loadMs: 9 }); // neither goes backwards
  expect(await s.ctx.db.query.plays.findFirst({ where: eq(plays.id, play) })).toMatchObject({ seconds: 45, loadMs: 1800, loaded: true });

  // One player says little about a game, so nothing is shown until there are enough.
  await nightly(s.ctx);
  expect((await player.get("/v1/games/mango-drop")).json).toMatchObject({ loadMs: { computer: null, phone: null }, bytes: expect.any(Number) });
  const others = await s.ctx.db.insert(plays).values(Array.from({ length: 9 }, () => ({ gameId: id, mobile: false, loadMs: 2200 }))).returning({ id: plays.id });
  const more = await s.ctx.db.insert(plays).values(Array.from({ length: 10 }, () => ({ gameId: id, mobile: false, loadMs: 2200 }))).returning({ id: plays.id });
  await nightly(s.ctx);
  expect((await player.get("/v1/games/mango-drop")).json.loadMs).toEqual({ computer: 2200, phone: null });
  await s.ctx.db.delete(plays).where(inArray(plays.id, [...others, ...more].map((o) => o.id)));

  await rate(1); await rate(1);
  expect(await s.ctx.db.query.games.findFirst({ where: eq(games.id, id) })).toMatchObject({ likes: 1, dislikes: 0, plays: 1 });
  await rate(0); await rate(-1);
  expect(await s.ctx.db.query.games.findFirst({ where: eq(games.id, id) })).toMatchObject({ likes: 0, dislikes: 1, plays: 1 });

  await player.call("PUT", `/v1/me/games/${id}/save`, { data: { best: 12 } });
  expect((await player.call("PUT", `/v1/me/games/${id}/save`, { data: { much: "x".repeat(300_000) } })).status).toBe(413);
  await player.call("PUT", `/v1/me/games/${id}/favourite`, { on: true });
  expect((await player.get(`/v1/me/games/${id}`)).json).toEqual({ favourite: true, rating: -1, save: { best: 12 } });
  expect((await player.get("/v1/me/library")).json).toMatchObject({ favourites: [{ slug: "mango-drop" }], recent: [{ slug: "mango-drop" }] });

  expect((await player.post("/auth/delete-user", {})).status).toBe(200);
  expect(await s.ctx.db.query.saves.findMany()).toEqual([]);
  expect((await s.ctx.db.query.plays.findMany()).map((p) => p.userId)).toEqual([null]);
}, 30_000);

test("the busiest questions use an index", async () => {
  const plan = async (query: string) => (await s.ctx.db.all<{ detail: string }>(sql.raw(`explain query plan ${query}`))).map((r) => r.detail).join("; ");
  const list = (order: string) => `select g.id from games g join studios s on s.id = g.studio_id where g.status = 'live' order by ${order} desc, g.id limit 49`;
  expect(await plan(list("g.plays"))).toMatch(/games_live_popular/);
  expect(await plan(list("g.published_at"))).toMatch(/games_live_new/);
  for (const order of ["g.plays", "g.published_at"]) expect(await plan(list(order))).not.toMatch(/TEMP B-TREE/);
  expect(await plan("select id from plays where game_id = 'x' and created_at >= 1")).toMatch(/plays_game_id_created_at/);
  expect(await plan("select game_id, max(created_at) from plays where user_id = 'x' group by game_id")).toMatch(/plays_of_user/);
});

let pageDev: Awaited<ReturnType<Server["signIn"]>>;
test("the store page of a live game changes without a new version, after a review", async () => {
  const [dev, admin] = await Promise.all([s.signIn("page@example.com"), s.admin("admin3@example.com")]);
  await s.enableTwoFactor(dev);
  pageDev = dev;
  await dev.post("/v1/studio", { name: "Page Studio", agree: true });
  const { id } = (await dev.post("/v1/studio/games", { title: "Page Game" })).json;
  const page = `/v1/studio/games/${id}`;
  expect((await dev.post(`${page}/page`)).json.error.code).toBe("not_live");
  const version = await s.upload(dev, id, zip({ "index.html": INDEX }));
  await dev.put(page, { ...DETAILS, title: "Page Game" });
  await dev.put(`${page}/cover`, await cover(), { "content-type": "image/png" });
  await dev.post(`${page}/submit`, { versionId: version.id });
  expect((await admin.post(`/v1/admin/versions/${version.id}/decision`, { decision: "approved" })).status).toBe(200);
  expect((await dev.post(`${page}/page`)).json.error.code).toBe("no_changes");

  const edit = (tagline: string) => dev.put(page, { ...DETAILS, title: "Page Game", tagline });
  await edit("A better line");
  expect((await dev.post(`${page}/page`)).status).toBe(200);
  expect((await edit("Changed while it waits")).status).toBe(409);
  const waiting = async () => (await admin.get("/v1/admin/overview")).json.pages.find((p: any) => p.id === id);
  const seen = await waiting();
  expect(seen).toMatchObject({ details: { tagline: "A better line" }, published: { tagline: DETAILS.tagline } });
  const decide = (body: object) => admin.post(`/v1/admin/games/${id}/page`, body);

  // Taken back, changed and sent again: what the reviewer saw before no longer counts.
  await dev.post(`${page}/withdraw`);
  await edit("Something else entirely");
  await new Promise((resolve) => setTimeout(resolve, 5));
  await dev.post(`${page}/page`);
  expect((await decide({ decision: "approved", submittedAt: seen.submittedAt })).status).toBe(409);
  const { submittedAt } = await waiting();
  expect((await decide({ decision: "changes_requested", submittedAt, note: "" })).status).toBe(400);
  expect((await decide({ decision: "changes_requested", submittedAt, note: "Say what the game is about" })).status).toBe(200);
  expect((await dev.get(page)).json).toMatchObject({ status: "live", pageInReview: false, pageNote: "Say what the game is about", pendingEdits: true });

  await edit("Catch mangoes");
  await dev.post(`${page}/page`);
  expect((await decide({ decision: "approved", submittedAt: (await waiting()).submittedAt })).status).toBe(200);
  expect((await s.browser().get("/v1/games/page-game")).json.tagline).toBe("Catch mangoes");
  expect((await dev.get(page)).json).toMatchObject({ pendingEdits: false, pageNote: null, publicUrl: expect.stringContaining("/game/page-game") });
}, 30_000);

test("the first page of the Studio has all its numbers in one answer", async () => {
  const dev = pageDev;
  const game = (await dev.get("/v1/studio")).json.games[0];
  const ago = (days: number) => new Date(Date.now() - days * 86_400_000);
  await s.ctx.db.insert(plays).values([0, 0, 1].map((d) => ({ gameId: game.id, mobile: false, createdAt: ago(d) })));
  await s.ctx.db.insert(playDays).values([[5, 7], [30, 4]].map(([d, count]) => ({ gameId: game.id, day: ago(d!).toISOString().slice(0, 10), plays: count!, loaded: count!, mobile: 0 })));
  const { days, before } = (await dev.get("/v1/studio")).json;
  expect(days).toHaveLength(28);
  expect([days.at(-1).plays, days.at(-2).plays, days.at(-6).plays, before.plays]).toEqual([2, 1, 7, 4]);
  // The numbers of one game only come when they are asked for.
  expect((await dev.get(`/v1/studio/games/${game.id}`)).json.stats).toBeUndefined();
  expect((await dev.get(`/v1/studio/games/${game.id}?numbers=1`)).json.stats.total.plays).toBe(10);
}, 30_000);
