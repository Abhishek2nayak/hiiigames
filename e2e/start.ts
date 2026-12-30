/** The whole platform in Cloudflare's own runtime, with an empty database that already has one admin. */
import { readFile, readdir, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { connect } from "../apps/processor/src/api.ts";
import { processNext } from "../apps/processor/src/job.ts";
import { root } from "../deploy/platform/configs.ts";
import { startLocal } from "../deploy/platform/local.ts";
import { ADMIN, MAILBOX, PORT, SITE, STUDIO, gameUrl } from "./env.ts";

const folder = path.join(root, ".data-e2e");
await rm(folder, { recursive: true, force: true, maxRetries: 5 });

/** An admin, and a game that tries everything a game may not do. No upload would get it this far. */
async function prepare(state: string) {
  const { getPlatformProxy } = (await import(pathToFileURL(createRequire(path.join(root, "apps/api/package.json")).resolve("wrangler")).href)) as typeof import("wrangler");
  const configPath = path.join(root, "apps/api/wrangler.jsonc");
  const { env, dispose } = await getPlatformProxy<{ DB: D1Database; GAMES: R2Bucket }>({ configPath, persist: { path: state }, envFiles: [] });
  await env.DB.prepare("insert into user (id, name, email, email_verified, adult, role) values ('admin', 'Asha', ?, 1, 1, 'admin')").bind(ADMIN).run();
  await env.DB.prepare("insert into invites (email, role) values ('team@example.com', 'reviewer')").run();
  const fixture = path.join(import.meta.dirname, "fixtures/hostile-game");
  for (const name of await readdir(fixture)) await env.GAMES.put(`games/hostile-game/test/${name}`, await readFile(path.join(fixture, name), "utf8"));
  await env.GAMES.put("live/hostile-game.json", JSON.stringify({ game: "hostile-game", version: "test", status: "live" }));
  await dispose();
}

const { origin } = await startLocal({
  folder, port: PORT, sites: true, ready: prepare,
  settings: { SITE_ORIGIN: SITE, STUDIO_ORIGIN: STUDIO, GAMES_ORIGIN_TEMPLATE: gameUrl("{id}"), MAILBOX_URL: MAILBOX },
});

const inbox: { to: string; subject: string; text: string }[] = [];
createServer(async (request, response) => {
  if (request.method === "POST") {
    let body = "";
    for await (const part of request) body += part;
    inbox.push(JSON.parse(body));
    return response.end();
  }
  const to = new URL(request.url!, MAILBOX).searchParams.get("to");
  response.setHeader("Content-Type", "application/json").end(JSON.stringify(inbox.filter((m) => m.to === to).map((m) => `${m.subject}\n\n${m.text}`)));
}).listen(Number(new URL(MAILBOX).port), "127.0.0.1");

// The computer that checks the uploads. The antivirus has tests of its own.
const api = connect({ origin, key: "local-processor-key", worker: "e2e" });
for (;;) {
  const outcome = await processNext(api, { folder: path.join(folder, "processor"), scanner: { name: "Test", scan: async () => false } }).catch((error) => (console.error(error), "offline" as const));
  if (outcome === "nothing" || outcome === "offline") await new Promise((resolve) => setTimeout(resolve, 500));
}
