import { spawn } from "node:child_process";
import { mkdir, readdir, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { siteOrigins } from "./addresses.ts";

const root = path.resolve(import.meta.dirname, "../../..");
const edge = path.join(root, "apps/game-edge");
const wrangler = path.join(path.dirname(createRequire(path.join(edge, "package.json")).resolve("wrangler/package.json")), "bin/wrangler.js");

function run(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [wrangler, ...args], { cwd: root, env: { ...process.env, WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`wrangler ${args[0]} ${args[1]} failed:\n${output.trim().slice(-1500)}`))));
  });
}

/**
 * Without a domain of our own there is no address for "every game". Cloudflare does give a Worker extra addresses,
 * one per "preview alias": <alias>-<worker>.<account>.workers.dev. So each game and each preview gets its alias here.
 * With a domain, a route covers all of them, and this does nothing.
 */
export async function openAddresses(ids: string[]) {
  const template = process.env.GAMES_ORIGIN_TEMPLATE ?? "";
  const suffix = /^https:\/\/\{id\}(-[a-z0-9-]+)\.[a-z0-9-]+\.workers\.dev$/.exec(template)?.[1];
  if (!suffix) return;
  for (const id of ids) {
    await run(["versions", "upload", "--config", path.join(edge, "wrangler.jsonc"), "--preview-alias", id,
      "--var", `SITE_ORIGINS:${siteOrigins(process.env)}`, "--var", `ID_SUFFIX:${suffix}`]);
  }
}

/** The whole database as SQL: one copy on this computer, one in a bucket of its own. Holds people's email addresses, so keep it private. */
export async function backUp(folder: string) {
  const target = path.join(folder, "backups");
  await mkdir(target, { recursive: true });
  const name = `hiii-${new Date().toISOString().slice(0, 16).replaceAll(":", "")}.sql`;
  const config = path.join(root, "apps/api/wrangler.jsonc");
  await run(["d1", "export", "hiii", "--remote", "--config", config, "--output", path.join(target, name)]);
  if ((await stat(path.join(target, name))).size < 1000) throw new Error(`The backup ${name} is nearly empty`);
  await run(["r2", "object", "put", `hiii-backups/${name}`, "--file", path.join(target, name), "--remote"]);
  return path.join(target, name);
}
/** True once a day. */
export async function backupIsDue(folder: string) {
  const names = await readdir(path.join(folder, "backups")).catch(() => []);
  const last = names.filter((n) => /^hiii-.*\.sql$/.test(n)).sort().at(-1);
  return !last || Date.now() - (await stat(path.join(folder, "backups", last))).mtimeMs > 24 * 3_600_000;
}
