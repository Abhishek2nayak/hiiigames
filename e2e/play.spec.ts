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
  await page.locator("iframe").click();
  await expect(game.locator("#score")).toHaveText("0");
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
      await game.getByRole("button", { name: "Play" }).click();
      await expect(game.locator("#panel")).toBeHidden();
    }
    await page.waitForTimeout(1000);
    expect(problems).toEqual([]);
    expect(await fits(page)).toBe(true);
  });
}

test("every page fits the screen", async ({ page }) => {
  const problems = watch(page);
  for (const path of ["/", "/category/puzzle", "/category/racing", "/search?q=tea", "/studio/hiiigames", "/library", "/signin", "/developers", "/rules", "/privacy"]) {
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

test("unknown games show the not found page", async ({ page }) => {
  const response = await page.goto("/game/nope");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page isn't here" })).toBeVisible();
});
