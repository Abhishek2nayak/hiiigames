import { expect, test, type Page } from "@playwright/test";
import { mails, SITE, STUDIO } from "./env.ts";

/**
 * We run on Cloudflare's free plan, and every request that is not a plain file counts there. This fails when a page starts to ask for more.
 * Plain files are recognised by their ETag: Cloudflare sends one with files, and our own answers have none.
 */
function count(page: Page) {
  let list: string[] = [];
  page.on("response", (response) => {
    const { origin, pathname } = new URL(response.url());
    if ((origin === SITE || origin === STUDIO) && !response.headers().etag && response.status() !== 304) list.push(pathname);
  });
  return async (go: () => Promise<unknown>) => {
    list = [];
    await go();
    await page.waitForTimeout(1500);
    const found = list;
    if (process.env.COUNT) console.log(`COUNT ${new URL(page.url()).pathname}${new URL(page.url()).search}: ${found.length} ${found.join(" ")}`);
    return found;
  };
}

test("the pages of the Studio ask for very little", async ({ page }) => {
  test.setTimeout(90_000);
  const during = count(page);
  for (const path of ["/", "/docs", "/docs/sdk", "/docs/engines", "/docs/requirements", "/docs/testing", "/docs/review", "/agreement", "/signin"]) {
    expect(await during(() => page.goto(STUDIO + path)), path).toEqual([]);
    await expect(page.locator("h1").first()).toBeVisible();
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      expect.soft(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} at ${width}`).toBe(true);
    }
  }
  expect(await during(async () => { await page.goto(STUDIO); await page.getByRole("link", { name: "Docs" }).first().click(); await page.getByRole("link", { name: "SDK", exact: true }).click(); }), "moving between pages").toEqual([]);

  await page.goto(`${STUDIO}/signin?new`);
  await page.getByLabel("Email").fill("few@example.com");
  await page.getByLabel("Name").fill("Few");
  await page.getByLabel("Year of birth").fill("1990");
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect.poll(async () => (await mails("few@example.com")).length).toBe(1);
  await page.getByLabel("Code").fill((await mails("few@example.com"))[0]!.slice(0, 6));
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("Studio name").fill("Few Requests");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create studio" }).click();
  await page.getByRole("link", { name: "New game" }).click();
  await page.getByLabel("Title").fill("Quiet Game");
  await page.getByRole("button", { name: "Create without a ZIP for now" }).click();
  await expect(page.getByRole("heading", { name: "Quiet Game" })).toBeVisible();
  const address = page.url();

  expect(await during(() => page.goto(`${STUDIO}/games`)), "the dashboard").toEqual(["/api/v1/studio"]);
  const id = new URL(address).pathname.split("/").at(-1);
  expect(await during(() => page.goto(address)), "one game").toEqual([`/games/${id}`, `/api/v1/studio/games/${id}`]);
  expect(await during(async () => { for (const tab of ["Versions", "Store page", "Numbers", "Overview"]) await page.getByRole("tab", { name: tab }).click(); }), "its tabs").toEqual([]);
});

test("moving around on the player site asks for one thing per page", async ({ page }) => {
  const during = count(page);
  await page.goto(SITE);
  // The first page has to ask. On a busy computer the answer takes a while.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("hiii:me"))).not.toBeNull();
  const next = await during(() => page.goto(`${SITE}/category/puzzle`));
  expect(next.filter((path) => path.startsWith("/__manifest"))).toEqual([]);
  expect(next.filter((path) => path === "/api/auth/get-session"), "who is signed in is remembered").toEqual([]);
  expect(await during(async () => { for (const card of (await page.locator("main a[href^='/game/']").all()).slice(0, 4)) await card.hover(); }), "looking at games").toEqual([]);
});
