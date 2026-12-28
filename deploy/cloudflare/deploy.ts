import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const requireEdge = createRequire(path.join(root, "apps/game-edge/package.json"));
const wrangler = path.join(path.dirname(requireEdge.resolve("wrangler/package.json")), "bin/wrangler.js");
const dist = async (name: string) => JSON.parse(await readFile(path.join(import.meta.dirname, "dist", name), "utf8"));
const games = await dist("catalog.json") as { slug: string }[];
const site = await dist("site.json") as { vars: Record<string, string> };

/** The forms need all of these together. Better to stop here than to show visitors a form that cannot send. */
const needed = ["GMAIL_USER", "GMAIL_APP_PASSWORD", "TURNSTILE_SECRET"];
const secrets = Object.fromEntries([...needed, "MAIL_TO"].map((name) => [name, process.env[name]?.trim() ?? ""]).filter(([, value]) => value));
const missing = [...(site.vars.TURNSTILE_SITE_KEY ? [] : ["TURNSTILE_SITE_KEY (while building)"]), ...needed.filter((name) => !secrets[name])];
if (missing.length && missing.length <= needed.length) {
  console.error(`The contact forms need all their settings, or none. Missing: ${missing.join(", ")}`);
  process.exit(1);
}

function publish(name: string, more: string[] = []) {
  console.log(`\nPublishing ${name}...`);
  const result = spawnSync(process.execPath, [wrangler, "deploy", "--config", path.join(import.meta.dirname, "dist", `${name}.json`), "--minify", ...more], {
    cwd: root, stdio: "inherit", env: { ...process.env, WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false" },
  });
  if (result.status !== 0) throw new Error(`Could not publish ${name}`);
}

for (const game of games) publish(game.slug);
const folder = await mkdtemp(path.join(tmpdir(), "hiii-deploy-"));
try {
  // Wrangler takes secrets from a file, in the same step as the code that needs them.
  const file = path.join(folder, "secrets.json");
  await writeFile(file, JSON.stringify(secrets), { mode: 0o600 });
  publish("site", Object.keys(secrets).length ? ["--secrets-file", file] : []);
} finally {
  await rm(folder, { recursive: true, force: true });
}
