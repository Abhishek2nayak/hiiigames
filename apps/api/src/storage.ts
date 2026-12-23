import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * File storage with the same layout as the production bucket:
 *   quarantine/<version>.zip         uploads nobody has checked
 *   games/<slug>/<version>/<path>    unpacked, never changed afterwards
 *   live/<subdomain>.json            what the games server may serve
 *   covers/<name>.webp
 */
export class Storage {
  readonly root: string;
  constructor(dataDir: string) {
    this.root = path.join(dataDir, "storage");
  }

  path(...parts: string[]): string {
    const full = path.resolve(this.root, ...parts);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Path leaves the storage folder");
    return full;
  }
  async write(key: string, data: Uint8Array | string) {
    const target = this.path(key);
    await mkdir(path.dirname(target), { recursive: true });
    // Written aside first, so a reader never sees half a file.
    const temporary = `${target}.${crypto.randomUUID()}.tmp`;
    await writeFile(temporary, data);
    await rename(temporary, target);
  }
  async read(key: string): Promise<Buffer | null> {
    try {
      return await readFile(this.path(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  remove(key: string) {
    return rm(this.path(key), { recursive: true, force: true });
  }

  /** One hash over all file names and contents of a version. */
  async hashFolder(key: string): Promise<string> {
    const folder = this.path(key);
    const entries = await readdir(folder, { recursive: true, withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile())
      .map((e) => path.relative(folder, path.join(e.parentPath, e.name)).replaceAll(path.sep, "/"))
      .sort();
    const total = createHash("sha256");
    for (const file of files) {
      const hash = createHash("sha256");
      for await (const chunk of createReadStream(path.join(folder, file))) hash.update(chunk);
      total.update(`${file}\0${hash.digest("hex")}\n`);
    }
    return total.digest("hex");
  }

  setRelease(subdomain: string, release: { game: string; version: string; status: "live" | "suspended" }) {
    return this.write(`live/${subdomain}.json`, JSON.stringify(release));
  }
  removeRelease(subdomain: string) {
    return this.remove(`live/${subdomain}.json`);
  }
}
