import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { CONTENT_TYPES, cleanPath } from "@hiii/game-edge/paths";
import yauzl, { type Entry, type ZipFile } from "yauzl";
import type { Finding } from "./db/schema.ts";

export const LIMITS = { zipBytes: 100 * 1024 ** 2, bytes: 250 * 1024 ** 2, files: 1500 };

const ENGINE_FILES = "data bin unityweb br gz pck mem map atlas fnt skel glb gltf obj mtl ktx2 basis webmanifest md csv tmx tsx glsl frag vert wgsl".split(" ");
const ALLOWED = new Set([...Object.keys(CONTENT_TYPES), ...ENGINE_FILES]);
const JUNK = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/;
const MINERS = /coinhive|coin-?imp|cryptonight|cryptoloot|webminerpool|stratum\+tcp/i;
const URLS = /https?:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi;
/** Addresses that appear in almost every engine build without being requested. */
const HARMLESS = /(^|\.)(w3\.org|github\.com|mozilla\.org|unity3d\.com|unity\.com|godotengine\.org|opensource\.org|example\.com|npmjs\.com|apache\.org)$/i;
const SCAN_BYTES = 8 * 1024 ** 2;

/** A problem the developer can fix. The message is shown to them. */
export class UploadError extends Error {}

const open = (file: string) =>
  new Promise<ZipFile>((resolve, reject) =>
    yauzl.open(file, { lazyEntries: true, autoClose: false, validateEntrySizes: true, strictFileNames: true }, (error, zip) =>
      error ? reject(new UploadError("This file is not a valid ZIP.")) : resolve(zip),
    ),
  );

function entries(zip: ZipFile): Promise<Entry[]> {
  return new Promise((resolve, reject) => {
    const list: Entry[] = [];
    zip.on("entry", (entry: Entry) => {
      list.push(entry);
      // Counted while reading, so a ZIP with millions of entries stops early.
      if (list.length > LIMITS.files * 2) reject(new UploadError(`The ZIP has more than ${LIMITS.files} files.`));
      else zip.readEntry();
    });
    zip.on("end", () => resolve(list));
    zip.on("error", () => reject(new UploadError("The ZIP is damaged or contains unsafe file names.")));
    zip.readEntry();
  });
}

export async function unpack(zipFile: string, target: string) {
  const zip = await open(zipFile);
  try {
    const list = (await entries(zip)).filter((e) => !JUNK.test(e.fileName) && !e.fileName.endsWith("/"));
    if (list.length > LIMITS.files) throw new UploadError(`The ZIP has ${list.length} files. The limit is ${LIMITS.files}.`);

    // Many tools put everything inside one folder. Accept that and drop the folder.
    const names = list.map((e) => e.fileName);
    const folder = names[0]?.includes("/") ? names[0].slice(0, names[0].indexOf("/") + 1) : "";
    const prefix = !names.includes("index.html") && folder && names.every((n) => n.startsWith(folder)) ? folder : "";
    if (!names.includes(`${prefix}index.html`)) throw new UploadError("There is no index.html at the top of the ZIP.");

    const seen = new Set<string>();
    const findings: Finding[] = [];
    const hosts = new Set<string>();
    let usesSdk = false;
    let bytes = 0;

    for (const entry of list) {
      const raw = entry.fileName.slice(prefix.length);
      const name = raw.includes("%") ? null : cleanPath(raw);
      if (!name) throw new UploadError(`The file name "${raw}" is not supported. Use letters, numbers, spaces, dots, dashes and underscores.`);
      if (seen.has(name.toLowerCase())) throw new UploadError(`"${name}" appears twice.`);
      seen.add(name.toLowerCase());
      if (((entry.externalFileAttributes >>> 16) & 0o170000) === 0o120000) throw new UploadError(`"${name}" is a link. Links are not allowed.`);
      if (entry.generalPurposeBitFlag & 1) throw new UploadError("The ZIP is password protected.");
      const extension = path.extname(name).slice(1).toLowerCase();
      if (!ALLOWED.has(extension)) throw new UploadError(`"${name}" has a file type that is not allowed.`);

      const output = path.join(target, name);
      await mkdir(path.dirname(output), { recursive: true });
      const scanned: Buffer[] = [];
      let size = 0;
      const readable = ["js", "mjs", "html", "json", "css"].includes(extension);
      const stream = await new Promise<NodeJS.ReadableStream>((resolve, reject) =>
        zip.openReadStream(entry, (error, s) => (error ? reject(new UploadError(`"${name}" could not be read.`)) : resolve(s))),
      );
      const meter = new Transform({
        transform(chunk: Buffer, _encoding, done) {
          // Real bytes, not the size the ZIP claims, so a ZIP bomb stops here.
          bytes += chunk.length;
          if (bytes > LIMITS.bytes) return done(new UploadError("The unpacked game is larger than 250 MB."));
          if (readable && size < SCAN_BYTES) scanned.push(chunk);
          size += chunk.length;
          done(null, chunk);
        },
      });
      try {
        await pipeline(stream, meter, createWriteStream(output, { flags: "wx" }));
      } catch (error) {
        throw error instanceof UploadError ? error : new UploadError(`"${name}" is damaged.`);
      }
      if (readable) {
        const source = Buffer.concat(scanned).toString("utf8");
        if (MINERS.test(source)) throw new UploadError(`"${name}" contains crypto mining code.`);
        if (source.includes("/_hiii/sdk/")) usesSdk = true;
        for (const [, host] of source.matchAll(URLS)) if (host && !HARMLESS.test(host) && hosts.size < 12) hosts.add(host.toLowerCase());
      }
    }
    if (!usesSdk) findings.push({ level: "warning", message: "The hiiigames SDK was not found. Without it, saves stay on one device and we cannot tell when your game has loaded." });
    if (hosts.size) findings.push({ level: "warning", message: `The code mentions other websites, and requests to them are blocked: ${[...hosts].join(", ")}` });
    return { bytes, fileCount: list.length, findings };
  } finally {
    zip.close();
  }
}
