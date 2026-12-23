import { createServer } from "node:http";
import { expect, test, type Page } from "@playwright/test";
import { gameUrl, SITE } from "./env.ts";

/** Runs the hostile fixture inside the real player, with the real sandbox attributes. */
async function openHostileGame(page: Page) {
  await page.goto("/game/three-dots");
  await page.evaluate(() => {
    document.cookie = "player_session=secret";
    localStorage.setItem("private", "secret");
  });
  await page.getByRole("button", { name: "Play Three Dots" }).click();
  await expect(page.frameLocator("iframe").getByText("Tap to start")).toBeVisible();
  await page.locator("iframe").evaluate((iframe: HTMLIFrameElement, url) => {
    iframe.src = url;
  }, `${gameUrl("hostile-game")}/`);
  await expect
    .poll(() => page.frames().find((f) => f.url().includes("hostile-game"))?.url())
    .toContain("/index.html");
  return page.frames().find((f) => f.url().includes("hostile-game"))!;
}

test("a hostile game cannot reach the player site or the outside world", async ({ page, context, request }) => {
  const canaryHits: string[] = [];
  const canary = createServer((req, res) => {
    canaryHits.push(req.url!);
    res.writeHead(200, { "Access-Control-Allow-Origin": "*" }).end();
  }).listen(4999, "127.0.0.1");

  try {
    // Proves the canary answers, so zero hits later really means "blocked".
    await request.get("http://127.0.0.1:4999/check");
    expect(canaryHits).toEqual(["/check"]);

    const game = await openHostileGame(page);
    await game.waitForFunction(() => "report" in window);
    const report = await game.evaluate(() => (window as any).report);

    expect(report.origin).toBe(gameUrl("hostile-game"));
    expect(Object.keys(report.results)).toHaveLength(11);
    for (const [attack, result] of Object.entries(report.results)) {
      expect.soft(result, attack).not.toBe(true);
    }
    expect(report.violations).toEqual(
      expect.arrayContaining(["connect-src", "script-src-elem", "img-src"]),
    );

    // Last attempt: move its own frame to another website, carrying data in the address.
    await game.evaluate(() => { location.href = "http://127.0.0.1:4999/leak?data=1"; });
    await page.waitForTimeout(1000);

    expect(canaryHits).toEqual(["/check"]);
    expect(page.url()).toBe(`${SITE}/game/three-dots`);
    expect(context.pages()).toHaveLength(1);
  } finally {
    canary.close();
  }
});

test("other websites cannot embed our games", async ({ page }) => {
  // A real local server: Chrome blocks faked public sites earlier, for an unrelated reason.
  const thief = createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(`<iframe src="${gameUrl("three-dots")}/"></iframe>`);
  }).listen(4998, "127.0.0.1");
  try {
    const blocked = page.waitForEvent("console", (m) => m.text().includes("frame-ancestors"));
    await page.goto("http://127.0.0.1:4998/");
    await blocked;
    await expect(page.frameLocator("iframe").getByText("Tap to start")).toHaveCount(0);
  } finally {
    thief.close();
  }
});
