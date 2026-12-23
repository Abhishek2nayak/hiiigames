/** Local stand-in for the Worker: same handler, files read from this repository. */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { handleRequest, type GameStore, type Release } from "./handler.ts";

const root = path.resolve(import.meta.dirname, "../../..");
const port = Number(process.env.GAMES_PORT ?? 4000);
const siteOrigin = process.env.SITE_ORIGIN ?? "http://localhost:3000";

const folders: Record<string, string> = { "teen-dot": "games/teen-dot/public" };
// The attack fixture is only ever available to the end-to-end tests.
if (process.env.HIII_E2E) folders["hostile-game"] = "e2e/fixtures/hostile-game";

async function read(file: string) {
  try {
    return new Uint8Array(await readFile(file));
  } catch {
    return null;
  }
}

const store: GameStore = {
  async getRelease(gameId): Promise<Release | null> {
    return Object.hasOwn(folders, gameId) ? { version: "dev", status: "live" } : null;
  },
  getFile: (gameId, _version, file) => read(path.join(root, folders[gameId]!, file)),
  getSdk: () => read(path.join(root, "packages/sdk/dist/v1.js")),
};

createServer(async (req, res) => {
  try {
    const request = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method ?? "GET",
      headers: Object.entries(req.headers).flatMap(([k, v]) =>
        typeof v === "string" ? [[k, v] as [string, string]] : [],
      ),
    });
    const response = await handleRequest(request, store, siteOrigin);
    const headers = Object.fromEntries(response.headers);
    // Local files change while developing.
    headers["cache-control"] = "no-store";
    res.writeHead(response.status, headers);
    res.end(new Uint8Array(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end();
  }
}).listen(port, () => console.log(`Games: http://teen-dot.localhost:${port}`));
