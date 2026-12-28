import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";

const origin = process.argv[2] ?? "https://hiii-games.abhi18nayak.workers.dev";
const catalog = JSON.parse(await readFile(new URL("./dist/catalog.json", import.meta.url), "utf8")) as { slug: string; title: string }[];
const browser = await chromium.launch({ channel: "chrome", headless: true });
const errors: string[] = [];
try {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Tap a game and you're in" }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Sign in", exact: true }).count(), 0);
  await mkdir(new URL("../../test-results/", import.meta.url), { recursive: true });
  await page.screenshot({ path: new URL("../../test-results/cloudflare-home.png", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"), fullPage: true });
  await page.getByRole("searchbox", { name: "Search games" }).fill("tea");
  await page.getByRole("searchbox", { name: "Search games" }).press("Enter");
  await page.waitForURL("**/search?q=tea");
  await page.getByRole("heading", { name: 'Results for "tea"' }).waitFor();
  for (const game of catalog) {
    const response = await page.goto(`${origin}/game/${game.slug}`);
    assert.equal(response?.status(), 200);
    await page.getByRole("button", { name: `Play ${game.title}`, exact: true }).click();
    const iframe = page.locator("iframe");
    await iframe.waitFor();
    assert.equal(await iframe.getAttribute("sandbox"), "allow-scripts allow-same-origin allow-pointer-lock");
    const frame = await (await iframe.elementHandle())!.contentFrame();
    assert.ok(frame);
    await frame.waitForFunction(() => Boolean((window as unknown as { Hiii?: unknown }).Hiii), { timeout: 20_000 });
    await page.getByText(`Loading ${game.title}`, { exact: true }).waitFor({ state: "hidden", timeout: 20_000 });
    assert.notEqual(new URL(frame.url()).origin, origin);
    const canReadParent = await frame.evaluate(() => { try { return !!window.parent.document.body; } catch { return false; } });
    assert.equal(canReadParent, false);
    console.log(`Playable + isolated: ${game.title}`);
  }
  assert.deepEqual(errors, [], "Browser JavaScript errors");
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await mobile.goto(`${origin}/game/three-dots`);
  await mobile.getByRole("button", { name: "Play Three Dots", exact: true }).click();
  await mobile.getByText("Loading Three Dots", { exact: true }).waitFor({ state: "hidden", timeout: 20_000 });
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await mobile.screenshot({ path: new URL("../../test-results/cloudflare-mobile.png", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"), fullPage: true });
  console.log("Desktop games, search, origin isolation and mobile layout passed.");
} finally { await browser.close(); }
