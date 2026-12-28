import { createHash } from "node:crypto";
import { createWriteStream, openAsBlob } from "node:fs";
import { mkdir, readFile, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import { LIMITS, type StoredFile } from "@hiii/game-edge/files";
import { type Api, type Job, LostJob } from "./api.ts";
import { UploadError, unpack } from "./unpack.ts";
import type { Scan } from "./virus.ts";

/** The API keeps a job for ten minutes after each sign of life. */
const SIGN_OF_LIFE_MS = 2 * 60_000;

export type Outcome = "nothing" | "ready" | "refused" | "retry" | "lost";

/**
 * Takes one ZIP from the queue, checks it and sends the checked files back. Nothing from the ZIP is ever run here.
 * `opened` hears about the finished job before it is announced, to prepare the addresses of the game.
 */
export async function processNext(api: Api, { folder, scanner, stop, opened, log = console.log }: {
  folder: string; scanner: Scan; stop?: AbortSignal; opened?: (job: Job) => Promise<void>; log?: (line: string) => void;
}): Promise<Outcome> {
  const job = await api.claim();
  if (!job) return "nothing";
  log(`${job.slug}, version ${job.number}, try ${job.attempt}`);

  const lost = new AbortController();
  const signal = AbortSignal.any([lost.signal, ...(stop ? [stop] : [])]);
  let stage = "starting";
  const alive = () => api.call(`/${job.id}/progress`, { json: { stage }, job, signal });
  const step = async (name: string) => { stage = name; log(`  ${name}`); await alive(); };
  const timer = setInterval(() => void alive().catch((error) => { if (error instanceof LostJob) lost.abort(error); }), SIGN_OF_LIFE_MS);

  const work = path.join(folder, job.id);
  const zip = path.join(work, "upload.zip"), files = path.join(work, "files");
  try {
    // Left behind if this program was killed the last time.
    await rm(work, { recursive: true, force: true });
    await mkdir(files, { recursive: true });
    await step("downloading");
    await download(api, job, zip, signal);
    // Before anything is unpacked. When the scanner does not answer, the job fails instead of slipping through.
    await step("looking for viruses");
    if (await scanner.scan(zip)) throw new UploadError("The antivirus scan found something harmful in this ZIP.");
    await step("unpacking");
    const { findings, fileCount, bytes } = await unpack(zip, files);
    findings.push({ level: "pass", message: `The antivirus scan (${scanner.name}) found nothing` });
    await step("saving the files");
    await sendFiles(api, job, files, signal);
    await opened?.(job);
    signal.throwIfAborted();
    await api.call(`/${job.id}/finish`, { json: { findings, fileCount, bytes }, job });
    log("  ready");
    return "ready";
  } catch (error) {
    const reason = lost.signal.aborted ? lost.signal.reason : error;
    if (reason instanceof LostJob) {
      log("  somebody else has this job now");
      return "lost";
    }
    const refused = reason instanceof UploadError;
    const message = stop?.aborted ? "The processor was stopped" : reason instanceof Error ? reason.message : String(reason);
    log(`  ${refused ? "refused" : "will be tried again"}: ${message}`);
    // If this does not arrive either, the job becomes free again by itself.
    await api.call(`/${job.id}/fail`, { json: { message: message.slice(0, 1000), retry: !refused, stopped: Boolean(stop?.aborted) }, job }).catch((e) => log(`  could not report it: ${e.message}`));
    return refused ? "refused" : "retry";
  } finally {
    clearInterval(timer);
    await rm(work, { recursive: true, force: true, maxRetries: 5 }).catch((error) => log(`  could not remove ${work}: ${error.message}`));
  }
}

async function download(api: Api, job: Job, target: string, signal: AbortSignal) {
  const response = await api.call(`/${job.id}/zip`, { method: "GET", job, signal });
  let size = 0;
  const meter = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      size += chunk.length;
      done(size > LIMITS.zipBytes ? new UploadError("The ZIP is larger than 95 MB.") : null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(response.body as unknown as ReadableStream), meter, createWriteStream(target), { signal });
}

/** Every file below a folder, with the name it gets in the bucket. */
export async function listFolder(folder: string): Promise<{ name: string; file: string }[]> {
  const found = await readdir(folder, { recursive: true, withFileTypes: true });
  return found.filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name)).map((file) => ({ name: path.relative(folder, file).replaceAll("\\", "/"), file }));
}
/** The same facts R2 will have about the files, so both sides can compare. */
export const describe = (files: { name: string; file: string }[]): Promise<StoredFile[]> =>
  Promise.all(files.map(async ({ name, file }) => ({ name, etag: createHash("md5").update(await readFile(file)).digest("hex"), size: (await stat(file)).size })));

/** A few at a time. */
export async function sendFiles(api: Api, job: Pick<Job, "id" | "token">, folder: string, signal?: AbortSignal) {
  const waiting = await listFolder(folder);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let next; (next = waiting.shift());) {
      const address = next.name.split("/").map(encodeURIComponent).join("/");
      await api.call(`/${job.id}/files/${address}`, { method: "PUT", body: await openAsBlob(next.file), job, signal });
    }
  }));
}
