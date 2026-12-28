/** Runs the platform on this computer, in the same runtime Cloudflare uses, with a database and buckets in a folder. */
import { spawn, spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { connect } from "../../apps/processor/src/api.ts";
import { publishOwnGames } from "../../apps/processor/src/own-games.ts";
import { type Settings, DATABASE, complete, root, settingsFor, wrangler, writeConfig } from "./configs.ts";

const quiet = { ...process.env, WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false" };

export async function startLocal({ folder, port, settings, sites = false, ready }: {
  folder: string; port: number; settings: Settings;
  /** Also the built sites. Without them, `react-router dev` shows the pages. */
  sites?: boolean;
  /** The database is there and still closed. */
  ready?: (folder: string) => Promise<void>;
}) {
  const state = path.join(folder, "state"), configs = path.join(folder, "configs");
  const all = complete({ LOCAL: "1", INTERNAL_KEY: "local-internal-key", ...settings });
  const parts = sites ? (["api", "play", "web", "studio"] as const) : (["api", "play"] as const);
  const files = await Promise.all(parts.map((part) => writeConfig(part, configs, { vars: settingsFor(part, all) })));
  const router = path.join(configs, "router.json");
  await writeFile(router, JSON.stringify({
    name: "hiii-local", main: path.join(import.meta.dirname, "router.ts"), compatibility_date: "2026-12-26",
    services: parts.map((part) => ({ binding: part.toUpperCase(), service: `hiii-${part}` })),
  }));

  const migrate = spawnSync(process.execPath, [wrangler, "d1", "migrations", "apply", DATABASE, "--local", "--persist-to", state, "--config", files[0]!], { cwd: root, env: { ...quiet, CI: "1" }, encoding: "utf8" });
  if (migrate.status !== 0) throw new Error(`The database could not be prepared:\n${migrate.stdout}${migrate.stderr}`);
  await ready?.(path.join(state, "v3"));

  const server = spawn(process.execPath, [wrangler, "dev", ...[router, ...files].flatMap((file) => ["--config", file]), "--port", String(port), "--persist-to", state, "--show-interactive-dev-session=false", "--log-level", "warn"], { cwd: root, env: quiet, stdio: ["ignore", "inherit", "inherit"] });
  const ended = new Promise<never>((_, reject) => server.on("exit", (code) => reject(new Error(`wrangler dev ended with ${code}`))));
  ended.catch(() => {});
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => { server.kill(); process.exit(0); });
  process.on("exit", () => server.kill());

  // 127.0.0.1 and not localhost, which Windows first looks up in IPv6.
  const origin = `http://127.0.0.1:${port}`;
  const up = async () => {
    for (let tries = 0; tries < 240; tries++) {
      if (await fetch(`${origin}/api/v1/games?limit=1`).then((r) => r.ok, () => false)) return;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error("The API did not start");
  };
  await Promise.race([up(), ended]);
  await publishOwnGames(connect({ origin, key: "local-processor-key", worker: "local" }), { folder });
  return { origin, server };
}
