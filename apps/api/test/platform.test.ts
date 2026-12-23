import { readFile } from "node:fs/promises";
import path from "node:path";
import { inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { plays, versions } from "../src/db/schema.ts";
import { DETAILS, INDEX, PASSWORD, cover, startServer, zip } from "./helpers.ts";

let s: Awaited<ReturnType<typeof startServer>>;
beforeAll(async () => { s = await startServer(); }, 30_000);
afterAll(() => s.stop());

const release = async (id: string) => JSON.parse(await readFile(path.join(s.dataDir, "storage/live", `${id}.json`), "utf8"));

test("accounts: adults only, confirmed email, and nobody can make themselves an admin", async () => {
  const b = s.browser();
  const person = { email: "young@example.com", password: PASSWORD, name: "Young" };
  expect((await b.post("/auth/sign-up/email", { ...person, adult: false })).status).toBe(400);
  await b.post("/auth/sign-up/email", { ...person, email: "new@example.com", adult: true, role: "admin" });
  expect((await b.post("/auth/sign-in/email", { email: "new@example.com", password: PASSWORD })).status).toBe(403);
  const roles = await s.ctx.db.query.user.findMany();
  expect(roles.map((u) => u.role)).not.toContain("admin");
});

test("a game goes from upload through review to players", async () => {
  const [dev, admin] = await Promise.all([s.signUp("dev@example.com", "Dev"), s.admin()]);
  expect((await dev.post("/v1/studio", { name: "Mango Works", agree: true })).status).toBe(201);
  // A title is enough to start.
  const { id } = (await dev.post("/v1/studio/games", { title: DETAILS.title })).json;

  const first = await s.upload(dev, id, zip({ "build/index.html": INDEX, "build/main.js": "fetch('https://ads.badsite.io/x')", "__MACOSX/x": "junk" }));
  expect(first.status).toBe(202);
  let game = (await dev.get(`/v1/studio/games/${id}`)).json;
  expect(game.versions[0]).toMatchObject({ status: "ready", fileCount: 2 });
  expect(game.versions[0].findings.filter((f: any) => f.level !== "pass")).toEqual([{ level: "warning", message: expect.stringContaining("ads.badsite.io") }]);
  const preview = new URL(game.versions[0].previewOrigin).hostname.split(".")[0]!;
  expect(await release(preview)).toMatchObject({ game: "mango-drop", version: first.id });

  // Not public, and the same upload address does not work twice.
  expect((await s.browser().get("/v1/games/mango-drop")).status).toBe(404);
  const again = await dev.put(first.url.pathname.replace("/api", ""), zip({ "index.html": "swapped" }), { "content-type": "application/zip" });
  expect(again.status).toBe(409);

  const submit = () => dev.post(`/v1/studio/games/${id}/submit`, { versionId: first.id });
  expect((await submit()).json.error.code).toBe("two_factor_required");
  await s.enableTwoFactor(dev);
  expect((await submit()).json.error.code).toBe("no_details");
  expect((await dev.call("PUT", `/v1/studio/games/${id}`, DETAILS)).status).toBe(200);
  expect((await submit()).json.error.code).toBe("no_cover");
  expect((await dev.put(`/v1/studio/games/${id}/cover`, Buffer.from("<svg onload=alert(1)>"), { "content-type": "image/png" })).status).toBe(400);
  expect((await dev.put(`/v1/studio/games/${id}/cover`, await cover(), { "content-type": "image/png" })).status).toBe(200);
  expect((await submit()).status).toBe(200);
  await expect.poll(() => s.lastEmail("admin@example.com")).toContain("Waiting for review: Mango Drop");
  await expect.poll(() => s.lastEmail("dev@example.com")).toContain("We received Mango Drop");
  // Nothing can change while a person is reviewing it.
  expect((await dev.call("PUT", `/v1/studio/games/${id}`, DETAILS)).status).toBe(409);

  const decide = (body: object) => admin.post(`/v1/admin/versions/${first.id}/decision`, body);
  expect((await decide({ decision: "rejected", note: "" })).status).toBe(400);
  expect((await decide({ decision: "approved" })).status).toBe(200);
  expect((await decide({ decision: "approved" })).status).toBe(409);
  await expect.poll(() => s.lastEmail("dev@example.com")).toContain("Mango Drop is live");
  expect(await release("mango-drop")).toMatchObject({ version: first.id, status: "live" });
  expect((await s.browser().get("/v1/games?q=mango")).json.games).toHaveLength(1);
  expect((await s.browser().get("/v1/games?q=%25")).json.games).toHaveLength(0);

  // Edits to a live game wait for the next review.
  await dev.call("PUT", `/v1/studio/games/${id}`, { ...DETAILS, title: "Totally Different" });
  expect((await s.browser().get("/v1/games/mango-drop")).json.title).toBe("Mango Drop");

  // The emergency switch, which the developer cannot undo.
  await admin.post(`/v1/admin/games/${id}`, { action: "suspend" });
  expect(await release("mango-drop")).toMatchObject({ status: "suspended" });
  expect((await s.browser().get("/v1/games/mango-drop")).status).toBe(404);
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: first.id })).status).toBe(409);
  await admin.post(`/v1/admin/games/${id}`, { action: "restore" });
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: null })).status).toBe(200);
  await expect(release("mango-drop")).rejects.toThrow();
  expect((await dev.post(`/v1/studio/games/${id}/live`, { versionId: first.id })).status).toBe(200);
}, 30_000);

test("studios cannot see or change each other's games", async () => {
  const [owner, other] = await Promise.all([s.signUp("owner@example.com"), s.signUp("other@example.com")]);
  await owner.post("/v1/studio", { name: "Owner Games", agree: true });
  await other.post("/v1/studio", { name: "Other Games", agree: true });
  const { id } = (await owner.post("/v1/studio/games", { ...DETAILS, title: "Owned Game" })).json;
  const attempts = await Promise.all([
    other.get(`/v1/studio/games/${id}`), other.get(`/v1/studio/games/${id}/stats`), other.call("PUT", `/v1/studio/games/${id}`, DETAILS),
    other.post(`/v1/studio/games/${id}/versions`), other.post(`/v1/studio/games/${id}/live`, { versionId: null }), other.post(`/v1/studio/games/${id}/withdraw`),
    other.post(`/v1/studio/games/${id}/submit`, { versionId: id }), other.put(`/v1/studio/games/${id}/cover`, await cover(), { "content-type": "image/png" }),
  ]);
  expect(attempts.map((a) => a.status)).toEqual(Array(8).fill(404));
  expect((await other.get("/v1/admin/overview")).status).toBe(404);
  expect((await s.browser().get("/v1/studio")).status).toBe(401);
}, 30_000);

test("refuses changes from other websites and forged upload tickets", async () => {
  const thief = s.browser("https://evil.example");
  expect((await thief.post("/v1/plays", { gameId: crypto.randomUUID(), mobile: false })).status).toBe(403);
  const ticket = `${crypto.randomUUID()}.${Date.now() + 1e6}.forged`;
  expect((await s.browser().put(`/v1/uploads/${ticket}`, zip({ "index.html": INDEX }), { "content-type": "application/zip" })).status).toBe(403);
});

test("a version whose files changed after the check cannot be approved", async () => {
  const [dev, admin] = await Promise.all([s.signUp("swap@example.com"), s.admin("admin2@example.com")]);
  await dev.post("/v1/studio", { name: "Swap Studio", agree: true });
  const { id } = (await dev.post("/v1/studio/games", { ...DETAILS, title: "Swap Game" })).json;
  const version = await s.upload(dev, id, zip({ "index.html": INDEX }));
  await s.ctx.storage.write(`games/swap-game/${version.id}/index.html`, "changed");
  await s.ctx.db.update(versions).set({ status: "in_review" }).where(sql`${versions.id} = ${version.id}`);
  expect((await admin.post(`/v1/admin/versions/${version.id}/decision`, { decision: "approved" })).json.error.code).toBe("files_changed");
}, 30_000);

test("ratings need real play time, and votes are counted once", async () => {
  const player = await s.signUp("player@example.com");
  const { id } = (await player.get("/v1/games/mango-drop")).json;
  const rate = (value: number) => player.call("PUT", `/v1/me/games/${id}/rating`, { value });
  expect((await rate(1)).json.error.code).toBe("not_played");

  const play = (await player.post("/v1/plays", { gameId: id, mobile: false })).json.id;
  await player.post(`/v1/plays/${play}`, { seconds: 9999 });
  expect((await rate(1)).status).toBe(403); // claimed time is capped by the clock
  await s.ctx.db.update(plays).set({ createdAt: sql`now() - interval '1 minute'` }).where(sql`${plays.id} = ${play}`);
  await player.post(`/v1/plays/${play}`, { seconds: 45, loadMs: 1800 });
  // One player says little about a game, so nothing is shown until there are enough.
  expect((await player.get("/v1/games/mango-drop")).json).toMatchObject({ loadMs: { computer: null, phone: null }, bytes: expect.any(Number) });
  const others = await s.ctx.db.insert(plays).values(Array.from({ length: 19 }, () => ({ gameId: id, mobile: false, loadMs: 2200 }))).returning({ id: plays.id });
  expect((await player.get("/v1/games/mango-drop")).json.loadMs).toEqual({ computer: 2200, phone: null });
  await s.ctx.db.delete(plays).where(inArray(plays.id, others.map((o) => o.id)));
  await rate(1); await rate(1); await rate(-1);
  const game = await s.ctx.db.query.games.findFirst({ where: (g, { eq }) => eq(g.id, id) });
  expect(game).toMatchObject({ likes: 0, dislikes: 1, plays: 1 });

  await player.call("PUT", `/v1/me/games/${id}/save`, { data: { best: 12 } });
  await player.call("PUT", `/v1/me/games/${id}/favourite`, { on: true });
  expect((await player.get(`/v1/me/games/${id}`)).json).toEqual({ favourite: true, rating: -1, save: { best: 12 } });
  expect((await player.get("/v1/me/library")).json).toMatchObject({ favourites: [{ slug: "mango-drop" }], recent: [{ slug: "mango-drop" }] });

  expect((await player.post("/auth/delete-user", { password: PASSWORD })).status).toBe(200);
  expect(await s.ctx.db.query.saves.findMany()).toEqual([]);
  expect((await s.ctx.db.query.plays.findMany()).map((p) => p.userId)).toEqual([null]);
}, 30_000);
