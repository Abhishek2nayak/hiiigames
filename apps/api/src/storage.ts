import { createHash } from "node:crypto";
import { cp, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import type { Config } from "./config.ts";

/** Where finished files live: a folder while developing, an S3-compatible bucket (Cloudflare R2) in production. */
interface Bucket {
  get(key: string): Promise<Buffer | null>;
  put(key: string, data: Uint8Array): Promise<void>;
  remove(key: string): Promise<void>;
  /** Every key below a folder. */
  list(folder: string): Promise<string[]>;
}

function inside(root: string, key: string): string {
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error("Path leaves the storage folder");
  return full;
}
async function filesIn(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  return entries.filter((e) => e.isFile()).map((e) => path.relative(folder, path.join(e.parentPath, e.name)).replaceAll(path.sep, "/"));
}

function diskBucket(root: string): Bucket {
  return {
    async get(key) {
      try {
        return await readFile(inside(root, key));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
    async put(key, data) {
      const target = inside(root, key);
      await mkdir(path.dirname(target), { recursive: true });
      // Written aside first, so a reader never sees half a file.
      const temporary = `${target}.${crypto.randomUUID()}.tmp`;
      await writeFile(temporary, data);
      await rename(temporary, target);
    },
    remove: (key) => rm(inside(root, key), { force: true }),
    list: async (folder) => (await filesIn(inside(root, folder))).map((name) => `${folder}/${name}`),
  };
}

export function s3Bucket(url: string, accessKeyId: string, secretAccessKey: string, region = "auto"): Bucket {
  // Retries busy and failed answers by itself.
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region, retries: 4 });
  const base = url.replace(/\/$/, "");
  const address = (key: string) => `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
  const call = async (target: string, init: RequestInit = {}) => {
    const response = await client.fetch(target, { ...init, signal: AbortSignal.timeout(120_000) });
    if (!response.ok && response.status !== 404) throw new Error(`Storage answered ${response.status} to ${init.method ?? "GET"}: ${(await response.text()).slice(0, 300)}`);
    return response;
  };
  return {
    async get(key) {
      const response = await call(address(key));
      return response.status === 404 ? null : Buffer.from(await response.arrayBuffer());
    },
    async put(key, data) {
      const response = await call(address(key), { method: "PUT", body: data as Uint8Array<ArrayBuffer> });
      if (response.status === 404) throw new Error("The storage bucket does not exist");
    },
    async remove(key) {
      await call(address(key), { method: "DELETE" });
    },
    async list(folder) {
      const keys: string[] = [];
      let next: string | undefined;
      do {
        const query = new URLSearchParams({ "list-type": "2", prefix: `${folder}/`, ...(next ? { "continuation-token": next } : {}) });
        const xml = await (await call(`${base}?${query}`)).text();
        // File names are limited to safe characters on upload, so there are no XML entities to decode.
        keys.push(...[...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((m) => m[1]!));
        next = xml.match(/<NextContinuationToken>([^<]+)</)?.[1];
      } while (next);
      return keys;
    },
  };
}

/** Runs `work` for every item, a few at a time. */
async function each<T, R>(items: T[], work: (item: T) => Promise<R>, atOnce = 8): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(atOnce, items.length) }, async () => {
    for (let i = next++; i < items.length; i = next++) results[i] = await work(items[i]!);
  }));
  return results;
}
const sha = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");
const combine = (files: [name: string, hash: string][]) =>
  sha(Buffer.from(files.sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, hash]) => `${name}\0${hash}\n`).join("")));

/**
 * Layout of the bucket, which the games Worker reads as well:
 *   games/<slug>/<version>/<path>    unpacked, never changed afterwards
 *   live/<subdomain>.json            what the games server may serve
 *   covers/<name>.webp
 *   sdk/v1.js
 * Unchecked uploads stay out of it, in the work folder on this machine.
 */
export class Storage {
  readonly #bucket: Bucket;
  readonly #work: string;
  constructor(config: Pick<Config, "dataDir" | "storageUrl" | "storageKeyId" | "storageSecret"> & { storageRegion?: string }) {
    this.#work = path.join(config.dataDir, "work");
    this.#bucket = config.storageUrl
      ? s3Bucket(config.storageUrl, config.storageKeyId, config.storageSecret, config.storageRegion)
      : diskBucket(path.join(config.dataDir, "storage"));
  }

  /** A path on this machine, for files that are still being checked. */
  work(key: string) {
    return inside(this.#work, key);
  }
  async removeWork(key: string) {
    await rm(this.work(key), { recursive: true, force: true });
  }

  read(key: string) {
    return this.#bucket.get(key);
  }
  write(key: string, data: Uint8Array | string) {
    return this.#bucket.put(key, typeof data === "string" ? Buffer.from(data) : data);
  }
  async removeFolder(key: string) {
    await each(await this.#bucket.list(key), (file) => this.#bucket.remove(file));
  }

  /** Copies a checked folder into the bucket. Returns one hash over all its names and contents, and its size. */
  async addFolder(folder: string, key: string) {
    let bytes = 0;
    const hashes = await each(await filesIn(folder), async (name): Promise<[string, string]> => {
      const data = await readFile(path.join(folder, name));
      await this.#bucket.put(`${key}/${name}`, data);
      bytes += data.length;
      return [name, sha(data)];
    });
    return { filesHash: combine(hashes), bytes, fileCount: hashes.length };
  }
  async hashLocal(folder: string) {
    return combine(await each(await filesIn(folder), async (name) => [name, sha(await readFile(path.join(folder, name)))]));
  }
  /** The same hash, read back from the bucket. */
  async hashFolder(key: string) {
    return combine(await each(await this.#bucket.list(key), async (file) => [file.slice(key.length + 1), sha((await this.#bucket.get(file)) ?? Buffer.alloc(0))]));
  }

  setRelease(subdomain: string, release: { game: string; version: string; status: "live" | "suspended" }) {
    return this.write(`live/${subdomain}.json`, JSON.stringify(release));
  }
  removeRelease(subdomain: string) {
    return this.#bucket.remove(`live/${subdomain}.json`);
  }
}
export const copyInto = (from: string, to: string) => cp(from, to, { recursive: true });
