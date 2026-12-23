/** Local stand-in for the Worker: same handler, files read from the local storage folder. */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { handleRequest, type GameStore } from "./handler.ts";

const root = path.resolve(import.meta.dirname, "../../..");
const storage = path.resolve(root, process.env.DATA_DIR ?? ".data", "storage");
const port = Number(process.env.GAMES_PORT ?? 4000);
const siteOrigins = process.env.SITE_ORIGINS ?? "http://localhost:3000 http://localhost:3001";
// The attack fixture is only ever available to the end-to-end tests.
const hostile = process.env.HIII_E2E ? path.join(root, "e2e/fixtures") : null;

const read = async (file: string) => {
  try {
    return new Uint8Array(await readFile(file));
  } catch {
    return null;
  }
};

const store: GameStore = {
  async getRelease(gameId) {
    if (hostile && gameId === "hostile-game") return { version: "test", status: "live" };
    const file = await read(path.join(storage, "live", `${gameId}.json`));
    return file ? JSON.parse(new TextDecoder().decode(file)) : null;
  },
  getFile: (gameId, version, file) =>
    hostile && gameId === "hostile-game"
      ? read(path.join(hostile, gameId, file))
      : read(path.join(storage, "games", gameId, version, file)),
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
    const response = await handleRequest(request, store, siteOrigins);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(new Uint8Array(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end();
  }
}).listen(port, () => console.log(`Games: http://<game>.localhost:${port}`));
