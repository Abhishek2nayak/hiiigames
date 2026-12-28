import { cp, mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { hashFiles } from "@hiii/game-edge/files";
import type { Api } from "./api.ts";
import { describe, listFolder, sendFiles } from "./job.ts";

const root = path.resolve(import.meta.dirname, "../../..");
type Entry = { slug: string; ownShell?: boolean } & Record<string, unknown>;

/** Publishes our own games from the repository. Only what changed is sent. */
export async function publishOwnGames(api: Api, { folder, opened, log = console.log }: { folder: string; opened?: (slugs: string[]) => Promise<void>; log?: (line: string) => void }) {
  const catalog = JSON.parse(await readFile(path.join(root, "games/catalog.json"), "utf8")) as Entry[];
  const work = path.join(folder, "own-games");
  await rm(work, { recursive: true, force: true });
  try {
    await api.call("/sdk", { method: "PUT", body: await readFile(path.join(root, "packages/sdk/dist/v1.js")) });
    const list = [];
    for (const { slug, ownShell, ...details } of catalog) {
      const target = path.join(work, slug);
      await mkdir(target, { recursive: true });
      if (!ownShell) await cp(path.join(root, "games/kit"), target, { recursive: true });
      await cp(path.join(root, "games", slug, "public"), target, { recursive: true });
      const files = await describe(await listFolder(target));
      list.push({ slug, details, hash: await hashFiles(files), files });
    }
    const { work: changed } = (await (await api.call("/own-games", { json: { worker: api.worker, list: list.map(({ files: _, ...game }) => game) } })).json()) as { work: { id: string; token: string; slug: string }[] };
    await opened?.(changed.map((job) => job.slug));
    for (const job of changed) {
      const { files } = list.find((game) => game.slug === job.slug)!;
      await sendFiles(api, job, path.join(work, job.slug));
      await api.call(`/${job.id}/finish`, { job, json: { findings: [], fileCount: files.length, bytes: files.reduce((sum, f) => sum + f.size, 0) } });
      log(`${job.slug} is published`);
    }
    log(changed.length ? `${changed.length} of ${list.length} games were new or changed` : `All ${list.length} games are already up to date`);
  } finally {
    await rm(work, { recursive: true, force: true, maxRetries: 5 });
  }
}
