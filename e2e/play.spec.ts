import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const catalog = JSON.parse(readFileSync("games/catalog.json", "utf8")) as { slug: string; title: string; ownShell?: boolean }[];

function watch(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  return problems;
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test("a player goes from the home page into a running game and finds it again later", async ({ page }) => {
  const problems = watch(page);
  await page.goto("/");
  await page.getByRole("link", { name: /Three Dots/ }).last().click();
  await page.getByRole("button", { name: "Play Three Dots" }).click();

  const game = page.frameLocator("iframe");
  await expect(game.getByText("Tap to start")).toBeVisible();
  // The loading cover only goes away after the SDK has connected.
  await expect(page.getByText("Loading Three Dots")).toBeHidden();
  // On a busy computer the loading picture can still be on the screen for a moment, and takes the first tap.
  await expect(async () => {
    await page.locator("iframe").click({ timeout: 1000 });
    await expect(game.locator("#score")).toHaveText("0", { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  // Nobody bounces the dot, so the round ends on its own.
  await expect(game.getByText("Tap to play again")).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Continue playing" })).toBeVisible();
  await page.goto("/library");
  await expect(page.getByRole("link", { name: /Three Dots/ })).toBeVisible();
  expect(problems).toEqual([]);
});

for (const { slug, title, ownShell } of catalog) {
  test(`${title} starts without errors`, async ({ page }) => {
    const problems = watch(page);
    await page.goto(`/game/${slug}`);
    await page.getByRole("button", { name: `Play ${title}` }).click();
    await expect(page.getByText(`Loading ${title}`)).toBeHidden();
    const game = page.frameLocator("iframe");
    if (!ownShell) {
      const play = game.getByRole("button", { name: "Play" });
      await expect(play).toBeVisible();
      // Again after a moment, for the same reason as above. On a busy computer the first press may only show late.
      await expect(async () => {
        if (await play.isVisible()) await play.click({ timeout: 1000 });
        await expect(game.locator("#panel")).toBeHidden({ timeout: 1000 });
      }).toPass({ timeout: 10_000 });
    }
    await page.waitForTimeout(1000);
    expect(problems).toEqual([]);
    expect(await fits(page)).toBe(true);
  });
}

test("a press before the page's script has loaded still counts", async ({ page }) => {
  // Holds the scripts back, like a slow phone does.
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/static/*.js", async (route) => { await held; await route.continue(); });
  await page.goto("/game/three-dots", { waitUntil: "commit" });
  await page.getByRole("button", { name: "Play Three Dots" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  release();
  await expect(page.locator("iframe")).toHaveCount(1);
  await expect(page.frameLocator("iframe").getByText("Tap to start")).toBeVisible();
});

test("a sign-in form sent too early never puts the email into the address", async ({ page }) => {
  await page.route("**/static/*.js", (route) => route.abort());
  await page.goto("/signin", { waitUntil: "commit" });
  await page.getByLabel("Email").fill("someone@example.com");
  await page.getByRole("button", { name: "Email me a code" }).click();
  await page.waitForTimeout(500);
  expect(new URL(page.url()).search).toBe("");
});

test("every page fits the screen", async ({ page }) => {
  const problems = watch(page);
  for (const path of ["/", "/category/puzzle", "/category/racing", "/search?q=tea", "/studio/hiiigames", "/library", "/signin", "/developers", "/rules", "/copyright?game=tea-stop", "/privacy"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect.soft(await fits(page), path).toBe(true);
  }
  expect(problems).toEqual([]);
});

test("search finds a game by name", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("kite");
  await page.getByRole("searchbox").press("Enter");
  await expect(page.getByRole("heading", { name: 'Results for "kite"' })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: /Kite Fight/ })).toBeVisible();
});

test("someone whose work was copied can send a claim", async ({ page }, { project }) => {
  test.skip(project.name === "mobile", "The other run already sent it");
  const problems = watch(page);
  await page.goto("/game/carrom");
  await page.getByRole("button", { name: "Report a problem" }).click();
  await page.getByRole("link", { name: "copyright claim" }).click();
  await expect(page.getByLabel("Address of the game")).toHaveValue(/\/game\/carrom$/);
  await page.getByLabel("What was copied").fill("The board is my drawing, first shown on my own site.");
  await page.getByLabel("Your name").fill("Asha Rao");
  await page.getByLabel("Email").fill("asha@example.com");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send the claim" }).click();
  await expect(page.getByText("Your claim is in.")).toBeVisible();
  expect(problems).toEqual([]);
});

test("nothing about a visitor is ever shared between visitors", async ({ request }) => {
  for (const path of ["/", "/game/three-dots"]) expect((await request.get(path)).headers()["cache-control"], path).toContain("s-maxage");
  for (const path of ["/account", "/library", "/signin", "/game/nope", "/api/auth/get-session", "/api/v1/me/library"]) expect((await request.get(path)).headers()["cache-control"], path).toMatch(/no-store|private/);
});

test("unknown games show the not found page", async ({ page }) => {
  const response = await page.goto("/game/nope");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page isn't here" })).toBeVisible();
});
