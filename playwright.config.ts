import { defineConfig, devices } from "@playwright/test";
import { MAILBOX, SITE } from "./e2e/env.ts";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  // On GitHub, a failure is also written next to the run, where everybody can read it.
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  timeout: 30_000,
  // A page often needs several Workers, and all of them run on this one computer.
  expect: { timeout: 10_000 },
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
  // Tests always start their own platform, with an empty database.
  webServer: { command: "node e2e/start.ts", url: MAILBOX, timeout: 120_000, stdout: "pipe" },
});
