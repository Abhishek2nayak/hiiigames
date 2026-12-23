import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { strToU8 } from "fflate";
import { afterAll, beforeAll, expect, test } from "vitest";
import { LIMITS, unpack } from "../src/unpack.ts";
import { INDEX, zip } from "./helpers.ts";

let folder: string;
let n = 0;
beforeAll(async () => { folder = await mkdtemp(path.join(tmpdir(), "hiii-zip-")); });
afterAll(() => rm(folder, { recursive: true, force: true }));

async function run(data: Buffer) {
  const file = path.join(folder, `${++n}.zip`);
  await writeFile(file, data);
  return unpack(file, path.join(folder, String(n), "out"));
}

test("refuses paths that leave the folder", async () => {
  await expect(run(zip({ "index.html": INDEX, "../escaped.js": "x" }))).rejects.toThrow(/unsafe/);
  expect(existsSync(path.join(folder, String(n), "escaped.js"))).toBe(false);
});
test("refuses links", () =>
  expect(run(zip({ "index.html": INDEX, "link.js": [strToU8("/etc/passwd"), { os: 3, attrs: (0o120777 << 16) >>> 0 }] }))).rejects.toThrow(/link/));
test.each([
  ["no index.html", { "game.html": INDEX }, /no index\.html/],
  ["programs", { "index.html": INDEX, "run.exe": "MZ" }, /not allowed/],
  ["hidden files", { "index.html": INDEX, ".env": "x" }, /not supported/],
  ["names that clash on some systems", { "index.html": INDEX, "a.js": "1", "A.js": "2" }, /twice/],
  ["miners", { "index.html": INDEX, "x.js": "new CoinHive.Anonymous()" }, /mining/],
])("refuses %s", (_name, files, message) => expect(run(zip(files as Record<string, string>))).rejects.toThrow(message));
test("refuses files that are not a ZIP", () => expect(run(Buffer.from("hello"))).rejects.toThrow(/valid ZIP/));
test("stops a ZIP bomb by its real size", async () => {
  const limit = LIMITS.bytes;
  LIMITS.bytes = 1024 ** 2;
  try {
    const bomb = zip({ "index.html": INDEX, "big.bin": new Uint8Array(4 * 1024 ** 2) });
    expect(bomb.length).toBeLessThan(20_000);
    await expect(run(bomb)).rejects.toThrow(/larger than/);
  } finally {
    LIMITS.bytes = limit;
  }
});
