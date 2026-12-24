import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { config } from "../src/config.ts";
import { account, user } from "../src/db/schema.ts";
import { PASSWORD, startServer } from "./helpers.ts";

let s: Awaited<ReturnType<typeof startServer>>;
/** Who Google says is signing in. */
let person = { sub: "", email: "", name: "" };
beforeAll(async () => {
  s = await startServer({ googleClientId: "test-client", googleClientSecret: "test-secret" });
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  vi.stubGlobal("fetch", async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith("https://oauth2.googleapis.com/token")) throw new Error(`Unexpected request to ${url}`);
    const now = Math.floor(Date.now() / 1000);
    const claims = { iss: "https://accounts.google.com", aud: "test-client", iat: now, exp: now + 3600, email_verified: true, ...person };
    return Response.json({ access_token: "access", token_type: "Bearer", expires_in: 3600, scope: "openid email profile", id_token: `${part({ alg: "RS256", kid: "1" })}.${part(claims)}.x` });
  });
}, 30_000);
afterAll(async () => { vi.unstubAllGlobals(); await s.stop(); });

/** Presses the button, "signs in" at Google and comes back. */
async function withGoogle(who: typeof person, { adult = false, origin = config.siteOrigin } = {}) {
  person = who;
  const b = s.browser(origin);
  const host = { host: new URL(origin).host };
  const start = await b.call("POST", "/auth/sign-in/social", { provider: "google", callbackURL: `${origin}/library`, errorCallbackURL: `${origin}/signin`, ...(adult ? { additionalData: { adult } } : {}) }, host);
  const google = new URL(start.json.url);
  const back = await b.call("GET", `/auth/callback/google?code=abc&state=${google.searchParams.get("state")}`, undefined, host);
  return { b, redirect: google.searchParams.get("redirect_uri"), to: String(back.headers.location), me: (await b.get("/auth/get-session")).json?.user ?? null };
}
const find = (email: string) => s.ctx.db.query.user.findFirst({ where: eq(user.email, email) });

test("a new account needs the age question, also with Google", async () => {
  const mina = { sub: "1", email: "mina@example.com", name: "Mina" };
  const refused = await withGoogle(mina);
  expect(refused.to).toContain("/signin?error=ADULTS_ONLY");
  expect(refused.me).toBeNull();
  expect(await find(mina.email)).toBeUndefined();

  const created = await withGoogle(mina, { adult: true });
  expect(created.to).toBe(`${config.siteOrigin}/library`);
  expect(created.me).toMatchObject({ email: mina.email, name: "Mina", role: "player" });
  expect(await find(mina.email)).toMatchObject({ adult: true, emailVerified: true });
  // From now on the button alone is enough.
  expect((await withGoogle(mina)).me).toMatchObject({ email: mina.email });
  const [saved] = await s.ctx.db.select().from(account).where(eq(account.providerId, "google"));
  expect(saved!.accessToken).not.toBe("access");
});

test("Google opens an existing confirmed account, but never one that nobody confirmed", async () => {
  await s.signUp("ravi@example.com");
  expect((await withGoogle({ sub: "2", email: "ravi@example.com", name: "Ravi" })).me).toMatchObject({ email: "ravi@example.com" });

  // Someone else could have made this account and be waiting for its owner.
  await s.browser().post("/auth/sign-up/email", { email: "zoe@example.com", password: PASSWORD, name: "Not Zoe", adult: true });
  const zoe = await withGoogle({ sub: "3", email: "zoe@example.com", name: "Zoe" }, { adult: true });
  expect(zoe.to).toContain("error=account_not_linked");
  expect(zoe.me).toBeNull();
});

test("Google is no way around two-step sign-in", async () => {
  await s.enableTwoFactor(await s.signUp("dev@example.com"));
  const dev = await withGoogle({ sub: "4", email: "dev@example.com", name: "Dev" });
  expect(dev.to).toContain("error=TWO_STEP_ACCOUNT");
  expect(dev.me).toBeNull();
});

test("Google sends people back to the site they came from", async () => {
  const lena = { sub: "5", email: "lena@example.com", name: "Lena" };
  const studio = await withGoogle(lena, { adult: true, origin: config.studioOrigin });
  expect(studio.redirect).toBe(`${config.studioOrigin}/api/auth/callback/google`);
  expect(studio.to).toBe(`${config.studioOrigin}/library`);
  expect(studio.me).toMatchObject({ email: lena.email });
  expect((await withGoogle(lena)).redirect).toBe(`${config.siteOrigin}/api/auth/callback/google`);
});
