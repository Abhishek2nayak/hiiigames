/** The five Workers of the platform, with the settings of one place where they run. */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { parseEnv } from "node:util";
import ts from "typescript";
import { adminOrigin, siteOrigins } from "../../apps/processor/src/addresses.ts";

export const root = path.resolve(import.meta.dirname, "../..");
export const wrangler = path.join(path.dirname(createRequire(path.join(root, "apps/api/package.json")).resolve("wrangler/package.json")), "bin/wrangler.js");
/** The settings of the live platform. Not `.env`, which the sites read while you develop. */
export const LIVE = path.join(root, ".env.live");
export const DATABASE = "hiii";
export const BUCKETS = { quarantine: "hiii-quarantine", delivery: "hiii-delivery", backups: "hiii-backups" };
export type Settings = Record<string, string>;
export type Part = "api" | "play" | "web" | "studio" | "admin";
const FOLDERS: Record<Part, string> = { api: "apps/api", play: "apps/game-edge", web: "apps/web", studio: "apps/studio", admin: "apps/admin" };
export const PARTS = Object.keys(FOLDERS) as Part[];

/** Shown to anyone who looks at the pages anyway. */
const PUBLIC = ["SITE_ORIGIN", "STUDIO_ORIGIN", "ADMIN_ORIGIN", "GAMES_ORIGIN_TEMPLATE", "GOOGLE_CLIENT_ID", "TURNSTILE_SITE_KEY"];
const USES: Record<Part, string[]> = {
  api: [...PUBLIC, "AUTH_SECRET", "INTERNAL_KEY", "PROCESSOR_KEY", "RESEND_API_KEY", "EMAIL_FROM", "GMAIL_USER", "GMAIL_APP_PASSWORD", "GOOGLE_CLIENT_SECRET", "TURNSTILE_SECRET", "ALERT_EMAIL", "CONTACT_EMAIL", "STUDIO_EMAILS", "OWNER_EMAIL", "QUARANTINE_URL", "R2_KEY_ID", "R2_SECRET", "LOCAL", "MAILBOX_URL"],
  play: ["SITE_ORIGINS", "ID_SUFFIX"],
  web: [...PUBLIC, "CONTACT_EMAIL", "INTERNAL_KEY"],
  studio: [...PUBLIC, "INTERNAL_KEY", "QUARANTINE_URL"],
  admin: [...PUBLIC, "INTERNAL_KEY"],
};
/** Everything else goes to Cloudflare as a secret. */
export const isPublic = (name: string) => [...PUBLIC, "SITE_ORIGINS", "ID_SUFFIX"].includes(name);
/** The settings one Worker needs, without empty ones. */
export const settingsFor = (part: Part, settings: Settings) =>
  Object.fromEntries(USES[part].filter((name) => settings[name]).map((name) => [name, settings[name]!]));

/** What follows from the addresses. */
export function complete(settings: Settings): Settings {
  const suffix = /^https?:\/\/\{id\}(-[a-z0-9-]+)\./.exec(settings.GAMES_ORIGIN_TEMPLATE ?? "")?.[1] ?? "";
  const all = { ...settings, ADMIN_ORIGIN: adminOrigin(settings) };
  return { ...all, SITE_ORIGINS: siteOrigins(all), ID_SUFFIX: suffix };
}

/** Reads wrangler.jsonc of one part and writes a finished one into `folder`. The paths in it are absolute, so it works from there. */
export async function writeConfig(part: Part, folder: string, more: Record<string, unknown>) {
  const home = path.join(root, FOLDERS[part]);
  const { config, error } = ts.readConfigFile(path.join(home, "wrangler.jsonc"), ts.sys.readFile);
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, "\n"));
  const full = { ...config, ...more, $schema: undefined, main: path.join(home, config.main) };
  if (full.assets) full.assets = { ...full.assets, directory: path.join(home, full.assets.directory) };
  if (full.d1_databases) full.d1_databases = full.d1_databases.map((d: Record<string, unknown>) => ({ ...d, ...(more.database_id ? { database_id: more.database_id } : {}), migrations_dir: path.join(home, String(d.migrations_dir)) }));
  delete full.database_id;
  await mkdir(folder, { recursive: true });
  const file = path.join(folder, `${part}.json`);
  await writeFile(file, JSON.stringify(full, null, 2));
  return file;
}

/** The free addresses of an account that has no domain yet. Games get theirs from "preview aliases", see apps/processor/src/wrangler.ts. */
export const workersAddresses = (account: string) => ({
  SITE_ORIGIN: `https://hiii-web.${account}.workers.dev`, STUDIO_ORIGIN: `https://hiii-studio.${account}.workers.dev`, GAMES_ORIGIN_TEMPLATE: `https://{id}-hiii-play.${account}.workers.dev`,
});

/** What is missing before this can go live, in words. */
export function problems(settings: Settings) {
  const has = (name: string) => Boolean(settings[name]);
  const list = ["SITE_ORIGIN", "STUDIO_ORIGIN", "ADMIN_ORIGIN", "GAMES_ORIGIN_TEMPLATE", "AUTH_SECRET", "INTERNAL_KEY", "PROCESSOR_KEY", "D1_ID"].filter((name) => !has(name)).map((name) => `${name} is missing. pnpm setup:cloudflare fills it in`);
  if (!(has("RESEND_API_KEY") && has("EMAIL_FROM")) && !(has("GMAIL_USER") && has("GMAIL_APP_PASSWORD"))) list.push("Nobody can sign in without email. Set GMAIL_USER and GMAIL_APP_PASSWORD, or RESEND_API_KEY and EMAIL_FROM");
  for (const group of [["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"], ["TURNSTILE_SITE_KEY", "TURNSTILE_SECRET"], ["QUARANTINE_URL", "R2_KEY_ID", "R2_SECRET"]]) {
    if (group.some(has) && !group.every(has)) list.push(`${group.filter((name) => !has(name)).join(" and ")} missing. Set all of ${group.join(", ")}, or none`);
  }
  if (!has("OWNER_EMAIL")) list.push("OWNER_EMAIL is empty. It is the account that is always an admin and gives the others their roles");
  // There, a game and the Studio count as the same site for a browser. Strangers may not upload until games have a domain of their own.
  if (settings.STUDIO_ORIGIN?.endsWith(".workers.dev") && !has("STUDIO_EMAILS")) list.push("STUDIO_EMAILS is empty. On workers.dev only your own team may open a studio");
  return list;
}

/** Runs Wrangler and gives back what it printed. Only in the account of .env.live, also when somebody signed in to another one. */
export function run(args: string[]) {
  const account = existsSync(LIVE) ? parseEnv(readFileSync(LIVE, "utf8")).CLOUDFLARE_ACCOUNT_ID : "";
  return new Promise<string>((resolve, reject) => {
    const child = spawn(process.execPath, [wrangler, ...args], { cwd: root, env: { ...process.env, ...(account ? { CLOUDFLARE_ACCOUNT_ID: account } : {}), CI: "1", WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "pipe"] });
    let output = "", errors = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (errors += d));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(output) : reject(new Error(`wrangler ${args.slice(0, 3).join(" ")} failed:\n${(output + errors).trim().slice(-1500)}`))));
  });
}
