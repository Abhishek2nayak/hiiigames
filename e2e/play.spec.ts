import { expect, test } from "@playwright/test";

test("a player goes from the home page into a running game", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  await page.goto("/");
  await page.getByRole("link", { name: /Teen Dot/ }).click();
  await page.getByRole("button", { name: "Play Teen Dot" }).click();

  const game = page.frameLocator("iframe");
  await expect(game.getByText("Tap to start")).toBeVisible();
  // The loading cover only goes away after the SDK has connected.
  await expect(page.getByText("Loading Teen Dot")).toBeHidden();

  await page.locator("iframe").click();
  await expect(game.locator("#score")).toHaveText("0");
  // Nobody bounces the dot, so the round ends on its own.
  await expect(game.getByText("Tap to play again")).toBeVisible();

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(problems).toEqual([]);
});

test("unknown games show the not found page", async ({ page }) => {
  const response = await page.goto("/game/nope");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page isn't here" })).toBeVisible();
});
