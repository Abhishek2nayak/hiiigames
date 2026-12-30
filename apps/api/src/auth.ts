import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getOAuthState } from "better-auth/api";
import { captcha } from "better-auth/plugins/captcha";
import { emailOTP } from "better-auth/plugins/email-otp";
import { twoFactor } from "better-auth/plugins/two-factor";
import { and, eq, ne } from "drizzle-orm";
import type { Config } from "./config.ts";
import type { Db } from "./db/index.ts";
import * as schema from "./db/schema.ts";
import type { SendEmail } from "./email.ts";
import { countUp } from "./limits.ts";
import { hashPassword, samePassword } from "./passwords.ts";

const HOUR = 3600;
/** Gmail sends about 500 emails a day. This leaves some for everything else. */
const CODES_PER_DAY = 350;

/** Asks for the authenticator app after a code by email too. The plugin itself only knows sign-ins with a password. */
function secondStep() {
  const plugin = twoFactor({ issuer: "hiiigames", allowPasswordless: true });
  for (const hook of plugin.hooks.after) {
    const known = hook.matcher;
    hook.matcher = (context) => known(context) || context.path === "/sign-in/email-otp";
  }
  return plugin;
}

const hasPassword = async (db: Db, email: string) =>
  (await db.select({ id: schema.account.id }).from(schema.account).innerJoin(schema.user, eq(schema.user.id, schema.account.userId))
    .where(and(eq(schema.user.email, email), eq(schema.account.providerId, "credential"))).limit(1)).length > 0;

const SEND_CODE = "/email-otp/send-verification-otp";
/** Better Auth says "sent" no matter what. So a problem is kept with its request, and told to the visitor afterwards. */
const notSent = new WeakSet<Request>();

/** Looks for a role that was given to this address before there was an account. */
async function givenRole(db: Db, config: Config, email: string): Promise<schema.Role> {
  if (email === config.ownerEmail) return "admin";
  const [invite] = await db.delete(schema.invites).where(eq(schema.invites.email, email)).returning();
  return invite?.role ?? (config.studioEmails.includes(email) ? "reviewer" : "player");
}

/** `origin` is the site the visitor is on. Google has to send them back to that same one, where their cookies are. */
export function createAuth(db: Db, config: Config, sendEmail: SendEmail, origin = config.siteOrigin) {
  return betterAuth({
    appName: "hiiigames",
    baseURL: origin,
    basePath: "/api/auth",
    secret: config.authSecret,
    trustedOrigins: [config.siteOrigin, config.studioOrigin, config.adminOrigin],
    database: drizzleAdapter(db, { provider: "sqlite", schema }),
    // A sign-in costs an email, so it lasts a while.
    session: { expiresIn: 30 * 24 * HOUR, updateAge: 24 * HOUR },
    // Only for the team. Players use a code, because checking a password takes much of a Worker's computing time.
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 10,
      revokeSessionsOnPasswordReset: true,
      password: { hash: (password) => hashPassword(config.authSecret, password), verify: ({ hash, password }) => samePassword(config.authSecret, password, hash) },
      async sendResetPassword({ user, token }, request) {
        // Everyone else has no password, and gets no email that somebody asked for in their name.
        if ((user as { role?: string }).role === "player" && !(await hasPassword(db, user.email))) return;
        // Back to the site where they asked. The player site has no form for it.
        const site = request?.headers.get("origin") === config.adminOrigin ? config.adminOrigin : config.studioOrigin;
        await sendEmail(user.email, {
          subject: "Set a new password",
          text: ["Use this button to set a new password for your hiiigames account. It works once, for one hour."],
          // Behind the #, so the secret never reaches a server's log.
          button: { label: "Set a new password", url: `${site}/signin#reset=${token}` },
          note: "If you did not ask for this, ignore this email. Your old password keeps working.",
        }).catch((error) => console.error("Password link not sent", error));
      },
    },
    ...(config.googleClientId && config.googleClientSecret ? {
      socialProviders: {
        google: {
          clientId: config.googleClientId,
          clientSecret: config.googleClientSecret,
          prompt: "select_account" as const,
          // Set by our sign-up form. Without it, Google only signs in people who already have an account.
          mapProfileToUser: async () => ({ adult: (await getOAuthState())?.adult === true }),
        },
      },
    } : {}),
    account: { encryptOAuthTokens: true },
    user: {
      additionalFields: {
        role: { type: "string", input: false, defaultValue: "player" },
        // Checked by the hook below, whose answer the sign-in form understands. The library would only say "adult is required".
        adult: { type: "boolean", required: false, input: true },
      },
      deleteUser: {
        enabled: true,
        async beforeDelete(user) {
          const studio = await db.query.studios.findFirst({ where: eq(schema.studios.ownerId, user.id) });
          if (studio) throw new APIError("CONFLICT", { message: "This account owns a studio. Contact us to close the studio first." });
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          async before(user) {
            // Accounts store personal data, which needs a parent's consent under 18 in India.
            if (user.adult !== true) throw new APIError("BAD_REQUEST", { code: "ADULTS_ONLY", message: "Accounts are for people aged 18 and over." });
            // Only for an address that belongs to them for sure.
            return { data: { ...user, role: user.emailVerified ? await givenRole(db, config, user.email.toLowerCase()) : "player" } };
          },
        },
      },
      session: {
        create: {
          async before(session, context) {
            // Also for an account from before this setting.
            if (config.ownerEmail) await db.update(schema.user).set({ role: "admin" }).where(and(eq(schema.user.id, session.userId), eq(schema.user.email, config.ownerEmail), eq(schema.user.emailVerified, true), ne(schema.user.role, "admin")));
            // Google does not ask for our second step, so these accounts sign in the other way.
            if (!context?.path?.startsWith("/callback") && context?.path !== "/sign-in/social") return;
            const owner = await db.query.user.findFirst({ where: eq(schema.user.id, session.userId) });
            if (owner?.twoFactorEnabled) throw new APIError("FORBIDDEN", { code: "TWO_STEP_ACCOUNT", message: "Sign in with your email, then the code from your app." });
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        const email = String(context.body?.email ?? "").toLowerCase();
        const visitor = context.headers?.get("x-hiii-client-ip") ?? "unknown";
        if (context.path === "/sign-in/email") {
          // Per visitor first, so a stranger who guesses does not lock the owner out right away.
          const calm = (await countUp(db, "password-visitor", `${visitor} ${email}`, 10, HOUR / 4)) && (await countUp(db, "password-email", email, 100, HOUR));
          if (!calm) throw new APIError("TOO_MANY_REQUESTS", { code: "TOO_MANY_PASSWORDS", message: "Too many tries. Wait 15 minutes, or set a new password" });
        }
        if (context.path === "/request-password-reset") {
          const calm = (await countUp(db, "reset-email", email, 5, HOUR)) && (await countUp(db, "reset-visitor", visitor, 20, HOUR));
          if (!calm) throw new APIError("TOO_MANY_REQUESTS", { code: "TOO_MANY_LINKS", message: "Too many links were sent. Try again in an hour" });
        }
        if (context.path !== SEND_CODE) return;
        if (await hasPassword(db, email)) throw new APIError("BAD_REQUEST", { code: "USE_PASSWORD", message: "This account signs in with a password" });
        // Nobody can fill a stranger's inbox, or use up the emails of the day.
        const fine = (await countUp(db, "code-email", email, 5, HOUR)) && (await countUp(db, "code-visitor", visitor, 20, HOUR)) && (await countUp(db, "code-all", "", CODES_PER_DAY, 24 * HOUR));
        if (!fine) throw new APIError("TOO_MANY_REQUESTS", { code: "TOO_MANY_CODES", message: "Too many codes were sent. Try again in an hour" });
      }),
      after: createAuthMiddleware(async (context) => {
        if (context.request && notSent.has(context.request)) throw new APIError("BAD_GATEWAY", { code: "NOT_SENT", message: "The email could not be sent. Try again in a few minutes" });
      }),
    },
    // Parts that we do not use. Some of them could set a password.
    disabledPaths: ["/sign-up/email", "/change-password", "/email-otp/check-verification-otp", "/email-otp/verify-email", "/email-otp/request-password-reset", "/forget-password/email-otp", "/email-otp/reset-password", "/email-otp/request-email-change", "/email-otp/change-email"],
    advanced: {
      useSecureCookies: !config.local,
      // app.ts sets this from Cloudflare's own header.
      ipAddress: { ipAddressHeaders: ["x-hiii-client-ip"] },
    },
    plugins: [
      secondStep(),
      emailOTP({
        expiresIn: 600,
        storeOTP: "hashed",
        async sendVerificationOTP({ email, otp, type }, context) {
          if (type !== "sign-in") throw new APIError("BAD_REQUEST", { message: "This is not available" });
          await sendEmail(email, {
            subject: `${otp} is your hiiigames code`,
            text: [`Type this code on the page you came from: ${otp}`, "It works once, for 10 minutes."],
            note: "If you did not ask for it, ignore this email. Never give the code to anyone, also not to us.",
          }).catch((error) => {
            console.error("Code not sent", error);
            if (context?.request) notSent.add(context.request);
          });
        },
      }),
      // Google checks its own visitors, so only our own forms need this.
      ...(config.turnstileSiteKey && config.turnstileSecret ? [captcha({
        provider: "cloudflare-turnstile", secretKey: config.turnstileSecret, endpoints: [SEND_CODE, "/sign-in/email", "/request-password-reset"],
        expectedAction: "account", allowedHostnames: [config.siteOrigin, config.studioOrigin, config.adminOrigin].map((o) => new URL(o).hostname),
      })] : []),
    ],
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
