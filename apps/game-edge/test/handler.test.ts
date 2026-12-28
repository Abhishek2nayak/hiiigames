import { expect, test } from "vitest";
import { handleRequest, type GameStore, type Release } from "../src/handler.ts";
import { cleanPath } from "../src/paths.ts";

const SITE = "https://hiiigames.com";

function setup(status: Release["status"] = "live") {
  const files = new Set(["index.html", "main.js", "Build/game.wasm.br"]);
  const store: GameStore = {
    getRelease: async (id) => (id === "three-dots" ? { version: "v2", status } : null),
    getFile: async (_id, version, path) => (version === "v2" && files.has(path) ? "data" : null),
    getSdk: async () => "sdk",
  };
  return (path: string, init?: RequestInit, host = "three-dots.games.test") =>
    handleRequest(new Request(`https://${host}${path}`, init), store, SITE);
}

test("sends the player to the live version", async () => {
  const response = await setup()("/");
  expect(response.status).toBe(302);
  expect(response.headers.get("Location")).toBe("/v/v2/index.html");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});

test("every response is contained, errors included", async () => {
  const get = setup();
  for (const path of ["/", "/v/v2/index.html", "/missing", "/_hiii/sdk/v1.js"]) {
    const csp = (await get(path)).headers.get("Content-Security-Policy");
    expect(csp).toContain(`frame-ancestors ${SITE}`);
    expect(csp).toContain("connect-src 'self' data: blob:;");
    expect(csp).toContain("sandbox allow-scripts allow-same-origin");
  }
});

test("HTML is never cached, other files are", async () => {
  const get = setup();
  expect((await get("/v/v2/index.html")).headers.get("Cache-Control")).toBe("no-store");
  expect((await get("/v/v2/main.js")).headers.get("Cache-Control")).toContain("immutable");
});

test("precompressed files keep their real type", async () => {
  const { headers } = await setup()("/v/v2/Build/game.wasm.br");
  expect(headers.get("Content-Encoding")).toBe("br");
  expect(headers.get("Content-Type")).toBe("application/wasm");
});

test("a suspended game serves nothing", async () => {
  const get = setup("suspended");
  for (const path of ["/", "/v/v2/index.html", "/v/v2/main.js"]) {
    expect((await get(path)).status).toBe(451);
  }
});

test("versions that are not live have no URL", async () => {
  expect((await setup()("/v/v1/index.html")).status).toBe(404);
});

test("refuses service workers, writes and unknown games", async () => {
  const get = setup();
  expect((await get("/v/v2/main.js", { headers: { "Service-Worker": "script" } })).status).toBe(403);
  expect((await get("/", { method: "POST" })).status).toBe(405);
  expect((await get("/", {}, "other.games.test")).status).toBe(404);
});

test.each(["..%2Fsecret", "a/../b", "a%5Cb", ".env", "a//b", "", "%E0%A4%A", "a%00b"])(
  "rejects the path %j",
  (path) => expect(cleanPath(path)).toBeNull(),
);

test("without a domain of its own, the name of the Worker follows the game's", async () => {
  const store: GameStore = { getRelease: async (id) => (id === "three-dots" ? { version: "v2", status: "live" } : null), getFile: async () => "data", getSdk: async () => null };
  const get = (host: string) => handleRequest(new Request(`https://${host}/v/v2/index.html`), store, SITE, "-hiii-play");
  expect((await get("three-dots-hiii-play.someone.workers.dev")).status).toBe(200);
  for (const host of ["three-dots.someone.workers.dev", "hiii-play.someone.workers.dev", "-hiii-play.someone.workers.dev", "other-hiii-play.someone.workers.dev"]) expect((await get(host)).status, host).toBe(404);
});
