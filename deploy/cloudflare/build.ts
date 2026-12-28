import { cp, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { gameSecurityHeaders } from "../../apps/game-edge/src/handler.ts";
import { securityHeaders } from "../../packages/ui/src/server/headers.ts";

const root = path.resolve(import.meta.dirname, "../..");
const output = path.join(import.meta.dirname, "dist");
const requireSdk = createRequire(path.join(root, "packages/sdk/package.json"));
const { build } = requireSdk("esbuild");
const account = "5cbf72fc036138c44655fd002782e914";
const domain = process.env.CLOUDFLARE_WORKERS_SUBDOMAIN ?? "abhi18nayak";
const origin = `https://hiii-games.${domain}.workers.dev`;
const contact = process.env.CONTACT_EMAIL ?? "";
/** Public. Its presence switches the forms on, and deploy.ts then wants the secrets behind them. */
const turnstile = process.env.TURNSTILE_SITE_KEY?.trim() ?? "";
const template = `https://hiii-game-{id}.${domain}.workers.dev`;
const catalog = JSON.parse(await readFile(path.join(root, "games/catalog.json"), "utf8"));
await mkdir(output, { recursive: true });
await build({ entryPoints: [path.join(root, "packages/sdk/src/browser.ts")], bundle: true, minify: true, format: "iife", target: "es2020", outfile: path.join(root, "packages/sdk/dist/v1.js") });

async function files(folder: string): Promise<string[]> {
  return (await readdir(folder, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
}
function headerFile(values: Record<string, string>) {
  return `/*\n${Object.entries(values).map(([key, value]) => `  ${key}: ${value}`).join("\n")}\n`;
}
const games = [];
for (const { ownShell, ...game } of catalog) {
  const assets = path.join(output, "games", game.slug);
  await mkdir(assets, { recursive: true });
  if (!ownShell) await cp(path.join(root, "games/kit"), assets, { recursive: true });
  await cp(path.join(root, "games", game.slug, "public"), assets, { recursive: true });
  await mkdir(path.join(assets, "_hiii/sdk"), { recursive: true });
  await cp(path.join(root, "packages/sdk/dist/v1.js"), path.join(assets, "_hiii/sdk/v1.js"));
  let bytes = 0;
  for (const file of await files(assets)) {
    if (path.basename(file) === "_headers") continue;
    const size = (await stat(file)).size;
    if (size > 25 * 1024 ** 2) throw new Error(`Cloudflare asset exceeds 25 MiB: ${file}`);
    bytes += size;
  }
  await writeFile(path.join(assets, "_headers"), headerFile({ ...gameSecurityHeaders(origin), "Cache-Control": "public, max-age=300" }));
  games.push({ ...game, id: game.slug, cover: null, featured: games.length < 5, plays: 0, votes: 0, rating: null, bytes, loadMs: { phone: null, computer: null }, studio: { slug: "hiiigames", name: "hiiigames" } });
  await writeFile(path.join(output, `${game.slug}.json`), JSON.stringify({ name: `hiii-game-${game.slug}`, account_id: account, compatibility_date: "2026-12-26", workers_dev: true, assets: { directory: `./games/${game.slug}`, html_handling: "auto-trailing-slash" } }, null, 2));
}
await writeFile(path.join(output, "catalog.json"), JSON.stringify(games));
const pictures: Record<string, string> = {};
const publicFolder = path.join(root, "apps/web/public");
for (const file of await files(path.join(publicFolder, "assets"))) {
  const name = path.relative(path.join(publicFolder, "assets"), file).replaceAll("\\", "/");
  const match = /^(.+)\.(webp|png|jpe?g|avif|webm)$/i.exec(name);
  if (match) pictures[match[1]!] = `/assets/${name}`;
}
await writeFile(path.join(output, "pictures.json"), JSON.stringify(pictures));
const env = { ...process.env, VITE_GUEST_MODE: "true", NODE_ENV: "production", SITE_ORIGIN: origin, STUDIO_ORIGIN: `${origin}/developers`, GAMES_ORIGIN_TEMPLATE: template, CONTACT_EMAIL: contact, GOOGLE_CLIENT_ID: "", TURNSTILE_SITE_KEY: turnstile };
const router = path.join(root, "apps/web/node_modules/@react-router/dev/bin.cjs");
const result = spawnSync(process.execPath, [router, "build"], { cwd: path.join(root, "apps/web"), env, stdio: "inherit" });
if (result.status !== 0) process.exit(result.status ?? 1);
await writeFile(path.join(root, "apps/web/build/client/_headers"), headerFile(securityHeaders({ games: games.map((game) => template.replace("{id}", game.slug)).join(" ") })));
await writeFile(path.join(output, "site.json"), JSON.stringify({ name: "hiii-games", account_id: account, main: "../../../apps/web/cloudflare.ts", compatibility_date: "2026-12-26", compatibility_flags: ["nodejs_compat"], workers_dev: true, assets: { directory: "../../../apps/web/build/client" }, vars: { SITE_ORIGIN: origin, STUDIO_ORIGIN: `${origin}/developers`, GAMES_ORIGIN_TEMPLATE: template, CONTACT_EMAIL: contact, TURNSTILE_SITE_KEY: turnstile } }, null, 2));
console.log(`Prepared ${games.length} games and player site: ${origin}, ${turnstile ? "with" : "without"} contact forms`);
