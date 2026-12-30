import { readdir } from "node:fs/promises";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { games, jobs, plays, playDays, versions } from "../src/db/schema.ts";
import { uploadAddress } from "../src/secrets.ts";
import { nightly, repair } from "../src/tidy.ts";
import { DETAILS, INDEX, type Server, config, startServer, zip } from "./helpers.ts";

let s: Server, dev: Awaited<ReturnType<Server["signIn"]>>, game: string;
beforeAll(async () => {
  for (const kind of ["error", "warn"] as const) vi.spyOn(console, kind).mockImplementation(() => {});
  s = await startServer({ alertEmail: "team@example.com" });
  dev = await s.signIn("dev@example.com");
  await dev.post("/v1/studio", { name: "Mango Works", agree: true });
  game = (await dev.post("/v1/studio/games", { title: "Mango Drop" })).json.id;
}, 30_000);
afterAll(async () => { vi.restoreAllMocks(); await s.stop(); });
beforeEach(async () => { await s.ctx.db.delete(jobs); await s.ctx.db.update(versions).set({ createdAt: new Date(Date.now() - 2 * 86_400_000) }); });

const good = zip({ "index.html": INDEX, "art/a (1).js": "1" });
const status = async (id: string) => (await s.ctx.db.query.versions.findFirst({ where: eq(versions.id, id) }))?.status;
const job = async (id: string) => s.ctx.db.query.jobs.findFirst({ where: eq(jobs.versionId, id) });
const files = async (id: string) => (await s.ctx.storage.list(`games/mango-drop/${id}`)).map((f) => f.name);
const soon = (id: string) => s.ctx.db.update(jobs).set({ leaseUntil: new Date(0) }).where(eq(jobs.versionId, id));

test("a ZIP that breaks the rules is refused with the reason, and leaves nothing behind", async () => {
  const bad = await s.upload(dev, game, zip({ "readme.txt": "no game here" }));
  expect(bad.outcome).toBe("refused");
  const [version] = (await dev.get(`/v1/studio/games/${game}`)).json.versions;
  expect(version).toMatchObject({ status: "failed", previewOrigin: null, findings: [{ level: "error", message: expect.stringContaining("no index.html") }] });
  expect([await job(bad.id), await files(bad.id), await readdir(s.folder)]).toEqual([undefined, [], []]);

  const sick = await s.sendZip(dev, game, good);
  expect(await s.process({ scanner: { name: "Test", scan: async () => true } })).toBe("refused");
  expect(await status(sick.id)).toBe("failed");
  expect(await s.process()).toBe("nothing");
});

test("a try that breaks off is repeated, and after three a person has to look", async () => {
  const { id } = await s.sendZip(dev, game, good);
  // No clear answer from the scanner is trouble on our side, and never a pass.
  const broken = { scanner: { name: "Test", scan: async () => { throw new Error("The scanner is not running"); } } };
  expect(await s.process(broken)).toBe("retry");
  expect(await status(id)).toBe("waiting_for_checks");
  expect(await job(id)).toMatchObject({ attempts: 1, token: null, lastError: "The scanner is not running" });
  expect(await s.process()).toBe("nothing"); // It waits a moment first.
  await soon(id);
  expect(await s.process()).toBe("ready");
  expect(await status(id)).toBe("ready");
  expect(await files(id)).toEqual(["art/a (1).js", "index.html"]);

  const { id: second } = await s.sendZip(dev, game, good);
  for (let i = 0; i < 3; i++) { await soon(second); expect(await s.process(broken)).toBe("retry"); }
  expect(await status(second)).toBe("failed");
  expect(await job(second)).toBeUndefined();
  await s.settled();
  expect(s.lastEmail("team@example.com")).toContain("The scanner is not running");
});

test("stopping the processor gives the job back without counting the try", async () => {
  const { id } = await s.sendZip(dev, game, good);
  const stop = new AbortController();
  expect(await s.process({ stop: stop.signal, scanner: { name: "Test", scan: async () => { stop.abort(); return false; } } })).toBe("retry");
  expect(await job(id)).toMatchObject({ attempts: 0, token: null });
  expect(await s.process()).toBe("ready");
});

test("a job has one owner, and whoever lost it can change nothing", async () => {
  const { id } = await s.sendZip(dev, game, good);
  const slow = (await s.api.claim())!;
  expect(slow).toMatchObject({ id, slug: "mango-drop", attempt: 1 });
  expect(await s.api.claim()).toBeNull();
  await s.api.call(`/${id}/files/old.js`, { method: "PUT", body: "left behind", job: slow });

  // That computer went to sleep, and another one takes over.
  await soon(id);
  const other = (await s.api.claim())!;
  expect(other).toMatchObject({ id, attempt: 2 });
  expect(await files(id)).toEqual([]);
  for (const [path, more] of [["progress", { json: { stage: "x" } }], ["files/evil.js", { method: "PUT", body: "x" }], ["finish", { json: { findings: [], fileCount: 1, bytes: 1 } }], ["fail", { json: { message: "x", retry: false } }], ["zip", { method: "GET" }]] as const) {
    await expect(s.api.call(`/${id}/${path}`, { ...more, job: slow }), path).rejects.toThrow("somebody else");
  }
  expect(await status(id)).toBe("checking");

  // What is announced has to be what arrived.
  await s.api.call(`/${id}/files/index.html`, { method: "PUT", body: INDEX, job: other });
  await expect(s.api.call(`/${id}/finish`, { json: { findings: [], fileCount: 2, bytes: 99 }, job: other })).rejects.toThrow("1 files");
  // No way out of the folder of this job.
  for (const path of ["..%2F..%2Fother%2Findex.html", "%2e%2e/%2e%2e/x.js", "a%00b.js"]) await expect(s.api.call(`/${id}/files/${path}`, { method: "PUT", body: "x", job: other }), path).rejects.toThrow();
  expect((await s.env.GAMES.list({ prefix: "games/" })).objects.filter((o) => !o.key.startsWith("games/mango-drop/")).map((o) => o.key)).toEqual([]);
  await s.api.call(`/${id}/finish`, { json: { findings: [], fileCount: 1, bytes: INDEX.length }, job: other });
  expect(await status(id)).toBe("ready");
});

test("the queue is only open to the processor", async () => {
  const visitor = s.browser();
  expect((await visitor.post("/v1/jobs/claim", { worker: "me" })).status).toBe(404);
  expect((await visitor.call("POST", "/v1/jobs/claim", { worker: "me" }, { authorization: "Bearer guess" })).status).toBe(404);
  expect((await visitor.call("POST", "/v1/jobs/own-games", { list: [], worker: "me" }, { authorization: "Bearer " })).status).toBe(404);
});

test("uploads have limits", { timeout: 15_000 }, async () => {
  const ask = (bytes: number) => dev.post(`/v1/studio/games/${game}/versions`, { bytes });
  expect((await ask(21 * 1024 ** 2)).json.error.message).toContain("20 MB");
  // Announced and sent have to be the same size.
  const { upload, id } = (await ask(10)).json;
  const address = new URL(upload.url).pathname.replace("/api", "");
  expect((await dev.put(address, good, upload.headers)).status).toBe(400);
  expect((await dev.post(`/v1/studio/games/${game}/versions/${id}/uploaded`)).json.error.code).toBe("not_uploaded");
  // Changing the size in the address breaks its signature.
  expect((await dev.put(address.replace(".10.", `.${good.length}.`), good, upload.headers)).status).toBe(403);

  for (let i = 0; i < 3; i++) expect((await s.sendZip(dev, game, good)).status).toBe(202);
  expect((await ask(10)).json.error.code).toBe("waiting");
  await s.ctx.db.delete(jobs);
  await s.ctx.db.update(versions).set({ status: "failed" }).where(eq(versions.status, "waiting_for_checks"));
  let answer;
  for (let i = 0; i < 20; i++) answer = await ask(10);
  expect(answer!.json.error.code).toBe("slow_down");
});

test("an upload address for R2 is good for one file, one size and one time", async () => {
  const { url, headers } = await uploadAddress({ ...config, quarantineUrl: "https://acc.r2.cloudflarestorage.com/hiii-quarantine", r2KeyId: "key", r2Secret: "secret" }, "the-version", 1234);
  const address = new URL(url);
  expect(address.pathname).toBe("/hiii-quarantine/the-version.zip");
  expect(address.searchParams.get("X-Amz-Expires")).toBe("1800");
  expect(address.searchParams.get("X-Amz-SignedHeaders")).toBe("content-length;content-type;host;if-none-match");
  expect(headers).toEqual({ "Content-Type": "application/zip", "If-None-Match": "*" });
  expect(url).not.toContain("secret");
});

test("our own games go live by themselves, and only what changed is sent again", async () => {
  const entry = (slug: string, hash: string) => ({ slug, hash, details: { ...DETAILS, title: slug } });
  const publish = async (list: object[]) => ((await (await s.api.call("/own-games", { json: { worker: "test", list } })).json()) as { work: { id: string; token: string; slug: string }[] }).work;
  const work = await publish([entry("tea-stop", "?"), entry("kite-fight", "?")]);
  for (const one of work) {
    await s.api.call(`/${one.id}/files/index.html`, { method: "PUT", body: INDEX, job: one });
    await s.api.call(`/${one.id}/finish`, { json: { findings: [], fileCount: 1, bytes: INDEX.length }, job: one });
  }
  expect((await dev.get("/v1/games?studio=hiiigames")).json.games.map((g: any) => g.slug).sort()).toEqual(["kite-fight", "tea-stop"]);
  expect(await s.release("tea-stop")).toMatchObject({ status: "live" });

  const { hash } = (await s.ctx.db.select({ hash: versions.filesHash }).from(versions).innerJoin(games, eq(games.liveVersionId, versions.id)).where(eq(games.slug, "tea-stop")))[0]!;
  // One is the same, and the other is gone from the repository.
  expect(await publish([entry("tea-stop", hash!)])).toEqual([]);
  expect((await dev.get("/v1/games?studio=hiiigames")).json.games.map((g: any) => g.slug)).toEqual(["tea-stop"]);
  expect(await s.release("kite-fight")).toBeNull();
  // A developer's game cannot be taken over by its name.
  await expect(publish([entry("mango-drop", "?")])).rejects.toThrow("another studio");
  expect(await s.release("tea-stop")).toMatchObject({ status: "live" });
});

test("what R2 could not save is repaired later", async () => {
  const [row] = await s.ctx.db.select().from(games).where(eq(games.slug, "tea-stop"));
  await s.ctx.db.update(games).set({ status: "suspended", releasePending: true }).where(eq(games.id, row!.id));
  expect(await s.release("tea-stop")).toMatchObject({ status: "live" });
  await repair(s.ctx);
  expect(await s.release("tea-stop")).toMatchObject({ status: "suspended" });
  expect((await s.ctx.db.query.games.findFirst({ where: eq(games.id, row!.id) }))!.releasePending).toBe(false);
});

test("the night counts plays per day and removes what nobody needs", async () => {
  const DAY = 86_400_000, noon = Math.floor(Date.now() / DAY) * DAY + DAY / 2;
  const at = (days: number) => new Date(noon - days * DAY);
  await s.ctx.db.insert(plays).values([
    { gameId: game, mobile: true, loaded: true, seconds: 10, createdAt: at(1) }, { gameId: game, mobile: false, loaded: true, seconds: 30, createdAt: at(1) }, { gameId: game, mobile: false, createdAt: at(1) },
    { gameId: game, mobile: true, loaded: true, seconds: 5, createdAt: at(40) },
  ]);
  const [version] = await s.ctx.db.insert(versions).values({ gameId: game, number: 900, status: "uploading", previewId: "p-old", createdAt: at(3) }).returning();
  await s.env.QUARANTINE.put(`${version!.id}.zip`, "half");
  const old = (await s.ctx.db.select({ id: versions.id }).from(versions).where(sql`${versions.status} = 'ready' and ${versions.gameId} = ${game}`)).map((v) => v.id);
  expect(old.length).toBeGreaterThan(1);
  await s.ctx.db.update(versions).set({ createdAt: at(31) }).where(eq(versions.id, old[0]!));

  await nightly(s.ctx, new Date(noon));
  await nightly(s.ctx, new Date(noon)); // The same again changes nothing.
  expect(await s.ctx.db.query.playDays.findMany({ where: eq(playDays.gameId, game) })).toEqual([{ gameId: game, day: at(1).toISOString().slice(0, 10), plays: 3, loaded: 2, mobile: 1 }]);
  expect(await s.ctx.db.query.plays.findMany()).toHaveLength(3);
  expect(await status(version!.id)).toBeUndefined();
  expect(await s.env.QUARANTINE.head(`${version!.id}.zip`)).toBeNull();
  expect(await files(old[0]!)).toEqual([]);
  expect((await files(old[1]!)).length).toBeGreaterThan(0);

  const stats = (await dev.get(`/v1/studio/games/${game}?numbers=1`)).json.stats;
  expect(stats.total).toEqual({ plays: 3, loaded: 2, mobile: 1, medianSeconds: 20, loadMs: null });
  expect(stats.days).toHaveLength(28);
  expect(stats.days.at(-2).plays).toBe(3);
  expect(s.mails("team@example.com").filter((m) => m.includes("nightly"))).toEqual([]);
});
