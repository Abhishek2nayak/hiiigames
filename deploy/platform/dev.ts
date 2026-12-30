/** `pnpm dev`: the API, the games and the check of uploads. The three sites run next to it. */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { startLocal } from "./local.ts";
import { root } from "./configs.ts";

const port = 4000;
/** Only what is safe to try out here. The sites read the same file. */
const file = path.join(root, ".env");
const own = Object.entries(existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {}).filter(([name]) => /^(GOOGLE|TURNSTILE|GMAIL)_/.test(name)) as [string, string][];
await startLocal({
  folder: path.join(root, ".data/platform"), port,
  settings: { ...Object.fromEntries(own), SITE_ORIGIN: "http://localhost:3000", STUDIO_ORIGIN: "http://localhost:3001", ADMIN_ORIGIN: "http://localhost:3002", GAMES_ORIGIN_TEMPLATE: `http://{id}.localhost:${port}` },
});
console.log("\nPlayer site  http://localhost:3000\nStudio       http://localhost:3001\nTeam         http://localhost:3002\nSign-in codes appear here in the log.\n");
const processor = spawn(process.execPath, [path.join(root, "apps/processor/src/main.ts"), "run"], { stdio: "inherit", env: { ...process.env, SITE_ORIGIN: `http://127.0.0.1:${port}`, PROCESSOR_KEY: "" } });
process.on("exit", () => processor.kill());
