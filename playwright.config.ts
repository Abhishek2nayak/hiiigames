import { defineConfig, devices } from "@playwright/test";
import { API, env, GAMES_PORT, SITE } from "./e2e/env.ts";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  use: { baseURL: SITE, channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    {
      name: "mobile",
      testMatch: /play\.spec/,
      // Chrome's emulation shrinks cross-site iframes when the pixel ratio is not 1.
      // Real high-density screens are fine.
      use: { ...devices["Pixel 7"], deviceScaleFactor: 1, channel: "chrome" },
    },
  ],
  // Tests always start their own servers, with an empty database of their own.
  webServer: [
    { command: "node e2e/start-api.ts", url: `${API}/healthz`, timeout: 60_000, env: { ...env, PORT: "4300" } },
    // A port, not a URL: Node on Windows cannot resolve names like three-dots.localhost.
    { command: "node apps/game-edge/src/dev-server.ts", port: GAMES_PORT, timeout: 15_000, env },
    { command: "node server.ts", cwd: "apps/web", port: 3200, timeout: 20_000, env: { ...env, PORT: "3200" } },
    { command: "node server.ts", cwd: "apps/studio", port: 3201, timeout: 20_000, env: { ...env, PORT: "3201" } },
  ],
});
