import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer as createHttp } from "node:http";
import { type AddressInfo, createServer as createTcp } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { render } from "../src/email.ts";
import { Storage } from "../src/storage.ts";
import { scanForViruses } from "../src/virus.ts";

let folder: string;
const close: (() => void)[] = [];
beforeEach(async () => { folder = await mkdtemp(path.join(tmpdir(), "hiii-services-")); });
afterEach(async () => { close.splice(0).forEach((f) => f()); await rm(folder, { recursive: true, force: true }); });

/** The few parts of S3 that we use, two keys per page. */
async function fakeS3() {
  const files = new Map<string, Buffer>();
  const server = createHttp(async (req, res) => {
    const url = new URL(req.url!, "http://x");
    if (!req.headers.authorization?.startsWith("AWS4-HMAC-SHA256 Credential=key/")) return res.writeHead(403).end();
    const key = decodeURIComponent(url.pathname.replace("/bucket", "").slice(1));
    if (req.method === "PUT") { files.set(key, Buffer.concat(await req.toArray())); return res.end(); }
    if (req.method === "DELETE") { files.delete(key); return res.writeHead(204).end(); }
    if (key) return files.has(key) ? res.end(files.get(key)) : res.writeHead(404).end();
    const all = [...files.keys()].filter((k) => k.startsWith(url.searchParams.get("prefix")!)).sort();
    const from = Number(url.searchParams.get("continuation-token") ?? 0);
    res.end(`<ListBucketResult>${all.slice(from, from + 2).map((k) => `<Contents><Key>${k}</Key></Contents>`).join("")}${from + 2 < all.length ? `<NextContinuationToken>${from + 2}</NextContinuationToken>` : ""}</ListBucketResult>`);
  }).listen(0, "127.0.0.1");
  close.push(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  return { files, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/bucket` };
}

test.each(["disk", "bucket"])("files survive the trip to the %s and changes are noticed", async (kind) => {
  const s3 = kind === "bucket" ? await fakeS3() : null;
  const storage = new Storage({ dataDir: folder, storageUrl: s3?.url ?? "", storageKeyId: "key", storageSecret: "secret" });
  const work = storage.work("v1");
  await mkdir(path.join(work, "art"), { recursive: true });
  for (const name of ["index.html", "a (1)+b.js", "art/b.png", "z.css", "B.js"]) await writeFile(path.join(work, name), name);

  const added = await storage.addFolder(work, "games/x/v1");
  expect(added).toMatchObject({ fileCount: 5 });
  expect((await storage.read("games/x/v1/a (1)+b.js"))?.toString()).toBe("a (1)+b.js");
  expect(await storage.hashFolder("games/x/v1")).toBe(added.filesHash);
  expect(await storage.hashLocal(work)).toBe(added.filesHash);
  await storage.write("games/x/v1/z.css", "changed");
  expect(await storage.hashFolder("games/x/v1")).not.toBe(added.filesHash);

  await storage.write("games/x/v10/index.html", "another version");
  await storage.removeFolder("games/x/v1");
  expect(await storage.read("games/x/v1/index.html")).toBeNull();
  expect(await storage.read("games/x/v10/index.html")).not.toBeNull();
  expect(() => storage.work("../outside")).toThrow();
});

test("the antivirus step reads the answer, and silence is not a pass", async () => {
  let reply = "stream: OK\0";
  const server = createTcp((socket) => {
    let seen = Buffer.alloc(0);
    socket.on("data", (data) => {
      seen = Buffer.concat([seen, data]);
      if (seen.subarray(-4).equals(Buffer.alloc(4)) && seen.length > 14) socket.end(reply);
    });
    socket.on("error", () => {});
  }).listen(0, "127.0.0.1");
  close.push(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  const address = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  const file = path.join(folder, "game.zip");
  await writeFile(file, "some bytes");
  expect(await scanForViruses(address, file)).toBe(false);
  reply = "stream: Eicar-Test-Signature FOUND\0";
  expect(await scanForViruses(address, file)).toBe(true);
  reply = "";
  await expect(scanForViruses(address, file)).rejects.toThrow();
  await expect(scanForViruses("127.0.0.1:1", file)).rejects.toThrow();
});

test("typed text cannot add its own HTML to an email", () => {
  const { html, plain } = render({ subject: "Hi", text: ["<img src=x onerror=alert(1)>"], button: { label: "Go", url: "https://a.example/?a=1&b=2" } });
  expect(html).not.toContain("<img");
  expect(html).toContain("a=1&#38;b=2");
  expect(plain).toContain("https://a.example/?a=1&b=2");
});
