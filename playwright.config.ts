import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 20_000,
  use: { baseURL: "http://localhost:3000", channel: "chrome", trace: "retain-on-failure" },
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
  // Tests always start their own servers: the games server needs the hostile fixture.
  webServer: [
    { command: "pnpm --filter @hiii/web start", url: "http://localhost:3000", timeout: 20_000 },
    {
      command: "node apps/game-edge/src/dev-server.ts",
      // A port, not a URL: Node on Windows cannot resolve names like teen-dot.localhost.
      port: 4000,
      timeout: 15_000,
      env: { HIII_E2E: "1" },
    },
  ],
});
