import { expect, test, type Page } from "@playwright/test";
import { cover, totp, zip } from "../apps/api/test/things.ts";
import { ADMIN, gameUrl, mails, SITE, STUDIO } from "./env.ts";

/** Set SHOTS to a folder to get pictures of the Studio. */
const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};
/** Asks for a code, waits for the email and types it in. */
async function useCode(page: Page, origin: string, email: string, button: string) {
  const before = (await mails(email)).length;
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect.poll(async () => (await mails(email)).length).toBe(before + 1);
  await page.getByLabel("Code").fill((await mails(email)).at(-1)!.slice(0, 6));
  await page.getByRole("button", { name: button }).click();
  await page.waitForURL(`${origin}/`);
}
async function signUp(page: Page, origin: string, email: string) {
  await page.goto(`${origin}/signin?new`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Name").fill("Ravi");
  await page.getByLabel("Year of birth").fill("1995");
  await useCode(page, origin, email, "Create account");
}
async function signIn(page: Page, origin: string, email: string) {
  await page.goto(`${origin}/signin`);
  if (origin === STUDIO) await page.getByRole("button", { name: "No password? Get a code by email" }).click();
  await page.getByLabel("Email").fill(email);
  await useCode(page, origin, email, "Sign in");
}
async function turnOnTwoStep(page: Page) {
  await page.goto(`${STUDIO}/account`);
  await page.getByRole("button", { name: "Set up" }).click();
  const secret = (await page.getByText(/^[A-Z2-7]{16,}=*$/).textContent())!;
  await page.getByLabel("Code from the app").fill(totp(secret));
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("You enter a code from your authenticator app")).toBeVisible();
}

test("a developer uploads a game, a reviewer approves it, and players can play it", async ({ browser }) => {
  test.setTimeout(180_000);
  /** The other computer has to notice the upload, and this page the result. */
  const checked = { timeout: 25_000 };
  const developer = await (await browser.newContext()).newPage();
  await signUp(developer, STUDIO, "ravi@example.com");
  await developer.getByLabel("Studio name").fill("Ravi Games");
  await developer.getByRole("checkbox").check();
  await developer.getByRole("button", { name: "Create studio" }).click();
  await turnOnTwoStep(developer);

  await developer.getByRole("link", { name: "New game" }).click();
  await developer.getByLabel("Title").fill("Mango Drop");
  const send = async (files: Record<string, string>, button: string) => {
    await developer.getByLabel("Game ZIP").setInputFiles({ name: "game.zip", mimeType: "application/zip", buffer: zip(files) });
    await shot(developer, `studio-${button.toLowerCase().replaceAll(" ", "-")}`);
    await developer.getByRole("button", { name: button, exact: true }).click();
  };
  // A ZIP that breaks the rules is refused, with a reason.
  await send({ "readme.txt": "no game here" }, "Create and upload");
  await expect(developer.getByText("Check failed")).toBeVisible(checked);

  await send({ "index.html": '<!doctype html><script src="/_hiii/sdk/v1.js"></script><h1>Mangoes</h1><script src="game.js"></script>', "game.js": "Hiii.init();" }, "Upload");
  await expect(developer.getByText("Ready to submit")).toBeVisible(checked);
  await developer.getByRole("button", { name: "Play preview" }).click();
  await developer.getByRole("button", { name: "Play Mango Drop" }).click();
  await expect(developer.frameLocator("iframe").getByRole("heading", { name: "Mangoes" })).toBeVisible();
  await developer.getByRole("button", { name: "Close" }).click();
  await expect(developer.locator("iframe")).toHaveCount(0);

  await expect(developer.getByRole("button", { name: "Send for review" })).toBeDisabled();
  await developer.getByRole("tab", { name: "Store page" }).click();
  await developer.getByLabel("One line about it").fill("Catch the falling mangoes");
  await developer.getByLabel("Description").fill("Move the basket and catch every mango before it lands.");
  await developer.getByLabel("Input 1", { exact: true }).fill("Drag");
  await developer.getByLabel("What input 1 does").fill("Move the basket");
  await developer.getByRole("button", { name: "Save" }).click();
  await expect(developer.getByText("Saved")).toBeVisible();
  await developer.locator('input[type="file"]').setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: await cover() });
  await expect(developer.getByText("Replace cover")).toBeVisible();
  await shot(developer, "studio-details");
  await developer.getByRole("tab", { name: "Versions" }).click();
  await shot(developer, "studio-versions");
  await developer.getByRole("button", { name: "Send for review" }).click();
  await expect(developer.getByText("In review")).toBeVisible();

  // Not public yet, and a developer cannot open the review page.
  expect((await developer.request.get(`${SITE}/game/mango-drop`)).status()).toBe(404);
  await developer.goto(`${STUDIO}/review`);
  await expect(developer.getByText("Your account has no access to this page.")).toBeVisible();

  const reviewer = await (await browser.newContext()).newPage();
  await signIn(reviewer, STUDIO, ADMIN);
  await turnOnTwoStep(reviewer);
  await reviewer.getByRole("link", { name: "Review" }).click();
  await expect(reviewer.getByText("Waiting for review: 1")).toBeVisible();
  await shot(reviewer, "studio-review");
  await reviewer.getByRole("button", { name: "Approve" }).click();
  await expect(reviewer.getByText("Waiting for review: 0")).toBeVisible();
  // The developer hears about it by email.
  await expect.poll(async () => (await mails("ravi@example.com")).filter((text) => text.includes("Mango Drop")).length).toBe(2);

  const player = await (await browser.newContext()).newPage();
  await signUp(player, SITE, "player@example.com");
  // The catalogue is shared between players for up to 30 seconds.
  await expect.poll(async () => (await player.goto(`${SITE}/game/mango-drop`))?.status(), { timeout: 40_000 }).toBe(200);
  await player.getByRole("button", { name: "Favourite" }).click();
  await expect(player.getByRole("button", { name: "Favourite" })).toHaveAttribute("aria-pressed", "true");
  await player.getByRole("button", { name: "Play Mango Drop" }).click();
  await expect(player.frameLocator("iframe").getByRole("heading", { name: "Mangoes" })).toBeVisible();
  await player.getByRole("button", { name: "Report a problem" }).click();
  await player.getByRole("button", { name: "Send report" }).click();
  await expect(player.getByRole("heading", { name: "Report sent" })).toBeVisible();
  await player.goto(`${SITE}/library`);
  await expect(player.getByRole("link", { name: /Mango Drop/ })).toHaveCount(2);

  // The play is in the developer's numbers.
  await developer.goto(STUDIO);
  await shot(developer, "studio-games");
  await developer.getByRole("link", { name: /Mango Drop/ }).click();
  await developer.getByRole("tab", { name: "Numbers" }).click();
  await expect(developer.getByText("Plays per day, last 28 days")).toBeVisible();
  await shot(developer, "studio-numbers");
  await developer.setViewportSize({ width: 390, height: 800 });
  await developer.getByRole("tab", { name: "Versions" }).click();
  await shot(developer, "studio-mobile");
  expect(await developer.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await player.goto(`${SITE}/copyright?game=mango-drop`);
  await player.getByLabel("What was copied").fill("The mango drawings are mine.\nSee https://asha.example/mangoes");
  await player.getByLabel("Your name").fill("Asha Rao");
  await player.getByLabel("Email").fill("claims@example.com");
  await player.getByRole("checkbox").check();
  await player.getByRole("button", { name: "Send the claim" }).click();
  await expect(player.getByText("Your claim is in.")).toBeVisible();

  // Taken down after a copyright claim: gone from the player site, and from the games domain too.
  await reviewer.reload();
  await expect(reviewer.getByText("Open reports: 1")).toBeVisible();
  reviewer.on("dialog", (dialog) => dialog.accept());
  const claim = reviewer.getByRole("listitem").filter({ hasText: "The mango drawings are mine." });
  await shot(reviewer, "studio-claims");
  await claim.getByRole("button", { name: "Take the game down" }).click();
  await expect(claim).toHaveCount(0);
  await reviewer.getByRole("link", { name: "All games" }).click();
  await expect(reviewer.getByText("Suspended")).toBeVisible();
  await reviewer.getByRole("button", { name: /^Switched off/ }).click();
  await expect(reviewer.locator("main li")).toHaveCount(1);
  await reviewer.getByRole("button", { name: /^Being checked/ }).click();
  await expect(reviewer.getByText("No game is here right now.")).toBeVisible();
  await reviewer.getByRole("button", { name: /^All \d/ }).click();
  await shot(reviewer, "team-games");

  // The visits of this test, and somebody new on the team.
  await reviewer.getByRole("link", { name: "Visitors" }).click();
  await expect(reviewer.getByText("Visitors per day, last 28 days")).toBeVisible();
  // Asked by the page itself: outside of a browser, not every computer knows studio.localhost.
  await expect.poll(() => reviewer.evaluate(async () => (await (await fetch("/api/v1/admin/numbers")).json()).days.at(-1).visitors)).toBeGreaterThan(0);
  await reviewer.reload();
  await expect(reviewer.getByText("Visitors per day, last 28 days")).toBeVisible();
  await shot(reviewer, "team-visitors");
  await reviewer.setViewportSize({ width: 390, height: 800 });
  for (const path of ["/admin", "/admin/games", "/admin/team"]) {
    await reviewer.goto(`${STUDIO}${path}`);
    await expect(reviewer.locator("main h1")).toBeVisible();
    await shot(reviewer, `team-phone${path.replaceAll("/", "-")}`);
    expect(await reviewer.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
  await reviewer.setViewportSize({ width: 1280, height: 800 });
  await reviewer.getByLabel("Email").fill("ravi@example.com");
  await reviewer.getByRole("combobox", { name: "Role", exact: true }).selectOption("viewer");
  await reviewer.getByRole("button", { name: "Add" }).click();
  await expect(reviewer.getByText("ravi@example.com")).toBeVisible();
  await shot(reviewer, "team-people");
  await developer.setViewportSize({ width: 1280, height: 800 });
  await developer.goto(`${STUDIO}/admin`);
  await expect(developer.getByRole("heading", { name: "Visitors", exact: true })).toBeVisible();
  await expect(developer.getByRole("link", { name: "Review" })).toHaveCount(0);

  const page = await player.context().newPage();
  // The games Worker remembers what is live for up to 30 seconds.
  await expect.poll(async () => (await page.goto(`${gameUrl("mango-drop")}/`))?.status(), { timeout: 40_000 }).not.toBe(200);
});

test("signing in without an account leads to making one", async ({ page }) => {
  await page.goto(`${STUDIO}/signin`);
  // The email stays when somebody changes the way to sign in.
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByRole("button", { name: "No password? Get a code by email" }).click();
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect.poll(async () => (await mails("nobody@example.com")).length).toBe(1);
  await page.getByLabel("Code").fill((await mails("nobody@example.com"))[0]!.slice(0, 6));
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("There is no account for nobody@example.com yet.")).toBeVisible();
  await expect(page.getByLabel("Year of birth")).toBeVisible();
});

test("somebody of the team sets a password, and uses it instead of a code", async ({ page }) => {
  const email = "team@example.com", password = "a-long-new-password";
  await signUp(page, STUDIO, email);
  await page.goto(`${STUDIO}/account`);
  await page.getByRole("button", { name: "Set a password" }).click();
  await expect(page.getByText("The link is on its way")).toBeVisible();
  await expect.poll(async () => (await mails(email)).at(-1)).toContain("Set a new password");
  await page.goto(/https?:\S+#reset=[\w-]+/.exec((await mails(email)).at(-1)!)![0]);
  await page.getByLabel("New password").fill(password);
  await shot(page, "password-new");
  await page.getByRole("button", { name: "Save the password" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("The email or the password is not right")).toBeVisible();
  await shot(page, "password-signin");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(`${STUDIO}/`);
  await page.goto(`${STUDIO}/admin`);
  await expect(page.getByText("One step left")).toBeVisible();
  // On the player site, the same account is asked for its password as well.
  await page.goto(`${SITE}/signin`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByText("This account signs in with a password.")).toBeVisible();
});

test("saves follow a signed-in player to another device", async ({ browser }) => {
  test.setTimeout(60_000);
  const laptop = await (await browser.newContext()).newPage();
  await signUp(laptop, SITE, "saver@example.com");
  const open = async (page: Page) => {
    await page.goto(`${SITE}/game/three-dots`);
    await page.getByRole("button", { name: "Play Three Dots" }).click();
    await expect(page.frameLocator("iframe").getByText("Tap to start")).toBeVisible();
    await expect(page.getByText("Loading Three Dots")).toBeHidden();
    return page.frames().find((f) => f.url().includes("three-dots."))!;
  };
  const stored = laptop.waitForResponse((r) => r.url().endsWith("/save") && r.ok());
  await (await open(laptop)).evaluate(() => (window as any).Hiii.storage.set("level", 7));
  await stored;

  const phone = await (await browser.newContext()).newPage();
  await signIn(phone, SITE, "saver@example.com");
  expect(await (await open(phone)).evaluate(() => (window as any).Hiii.storage.get("level"))).toBe(7);
});
