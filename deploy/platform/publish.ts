/** `pnpm deploy:platform`: puts the API, the games and the three sites live. With --dry-run it only tries everything out. */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseEnv } from "node:util";
import { DATABASE, LIVE, PARTS, type Part, complete, isPublic, problems, root, run, settingsFor, writeConfig } from "./configs.ts";

const dry = process.argv.includes("--dry-run");
const live = existsSync(LIVE) ? parseEnv(readFileSync(LIVE, "utf8")) : {};
const settings = complete(Object.fromEntries(Object.entries({ ...live, ...process.env }).filter((e): e is [string, string] => Boolean(e[1]?.trim()))));

const missing = problems(settings);
if (missing.length) {
  console.error(`Not ready yet:\n${missing.map((line) => `  ${line}`).join("\n")}`);
  if (!dry) process.exit(1);
}

// The pages of the Studio and the admin site are made now, so the addresses they show have to be the live ones.
const forPages = Object.fromEntries(["studio", "admin"].flatMap((part) => Object.entries(settingsFor(part as Part, settings))).filter(([name]) => name !== "INTERNAL_KEY"));
const build = spawnSync("pnpm build", { cwd: root, shell: true, env: { ...process.env, ...forPages, BUILD_FOR: "live" }, stdio: ["ignore", "ignore", "inherit"] });
if (build.status !== 0) throw new Error("The sites could not be built");

const folder = path.join(root, ".data/deploy");
try {
  const configs = {} as Record<Part, string>;
  // The API first: the sites are connected to it. The games Worker stands alone.
  const order = PARTS;
  for (const part of order) {
    const all = Object.entries(settingsFor(part, settings));
    configs[part] = await writeConfig(part, folder, { vars: Object.fromEntries(all.filter(([name]) => isPublic(name))), ...(settings.D1_ID ? { database_id: settings.D1_ID } : {}) });
    // As secrets, so they show up neither in the dashboard nor in the log of a public repository.
    await writeFile(path.join(folder, `${part}.secrets.json`), JSON.stringify(Object.fromEntries(all.filter(([name]) => !isPublic(name)))), { mode: 0o600 });
  }
  if (!dry) {
    await run(["d1", "migrations", "apply", DATABASE, "--remote", "--config", configs.api]);
    console.log("The database is up to date");
  }
  for (const part of order) {
    const output = await run(["deploy", "--config", configs[part], "--secrets-file", path.join(folder, `${part}.secrets.json`), "--minify", ...(dry ? ["--dry-run"] : [])]);
    console.log(`${dry ? "Would put live" : "Live"}: hiii-${part}, ${/Total Upload:.*/.exec(output)?.[0] ?? ""}`);
  }
} finally {
  await rm(folder, { recursive: true, force: true });
}

if (!dry) {
  for (const url of [`${settings.SITE_ORIGIN}/api/v1/games?limit=1`, `${settings.SITE_ORIGIN}/`, `${settings.STUDIO_ORIGIN}/signin`, `${settings.ADMIN_ORIGIN}/signin`]) {
    // A new address can take a moment to work everywhere.
    let status = 0;
    for (let tries = 0; tries < 20 && status !== 200; tries++) {
      status = await fetch(url).then((r) => r.status, () => 0);
      if (status !== 200) await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    if (status !== 200) throw new Error(`${url} answers ${status}`);
  }
  // Games load the SDK from the bucket. Without it, every game with our script tag would break.
  const sdk = await fetch(`${settings.SITE_ORIGIN}/api/v1/jobs/sdk`, { method: "PUT", headers: { authorization: `Bearer ${settings.PROCESSOR_KEY}` }, body: readFileSync(path.join(root, "packages/sdk/dist/v1.js")) });
  if (!sdk.ok) throw new Error(`The SDK was not saved: ${sdk.status}`);
  console.log(`\nPlayer site  ${settings.SITE_ORIGIN}\nStudio       ${settings.STUDIO_ORIGIN}\nTeam         ${settings.ADMIN_ORIGIN}\n\nNext, for the games: pnpm processor own-games`);
}
