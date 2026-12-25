import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, getOAuthState } from "better-auth/api";
import { captcha } from "better-auth/plugins/captcha";
import { twoFactor } from "better-auth/plugins/two-factor";
import { eq } from "drizzle-orm";
import type { Config } from "./config.ts";
import type { Db } from "./db/index.ts";
import * as schema from "./db/schema.ts";
import type { SendEmail } from "./email.ts";

/** `origin` is the site the visitor is on. Google has to send them back to that same one, where their cookies are. */
export function createAuth(db: Db, config: Config, sendEmail: SendEmail, origin = config.siteOrigin) {
  return betterAuth({
    appName: "hiiigames",
    baseURL: origin,
    basePath: "/api/auth",
    secret: config.authSecret,
    trustedOrigins: [config.siteOrigin, config.studioOrigin],
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) => sendEmail(user.email, {
        subject: "Reset your hiiigames password",
        text: ["Use this link to choose a new password. It works for one hour."],
        button: { label: "Choose a new password", url },
        note: "If you did not ask for this, ignore this email. Your password stays the same.",
      }),
      onPasswordReset: ({ user }) => sendEmail(user.email, {
        subject: "Your password was changed",
        text: ["The password of your hiiigames account was just changed, and every device was signed out."],
        button: { label: "Sign in", url: `${config.siteOrigin}/signin` },
        note: "If this was not you, choose a new password right away with the forgot password link.",
      }),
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
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: ({ user, url }) => sendEmail(user.email, {
        subject: "Confirm your email for hiiigames",
        text: [`Hi ${user.name}, one tap and your account is ready.`],
        button: { label: "Confirm my email", url },
        note: "If you did not create this account, ignore this email.",
      }),
    },
    user: {
      additionalFields: {
        role: { type: "string", input: false, defaultValue: "player" },
        adult: { type: "boolean", required: true, input: true },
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
            // Not a 403: Better Auth hides those behind a fake success at sign-up.
            if (user.adult !== true) throw new APIError("BAD_REQUEST", { code: "ADULTS_ONLY", message: "Accounts are for people aged 18 and over." });
          },
        },
      },
      session: {
        create: {
          async before(session, context) {
            // Google does not ask for our second step, so these accounts sign in with password and code.
            if (!context?.path?.startsWith("/callback") && context?.path !== "/sign-in/social") return;
            const owner = await db.query.user.findFirst({ where: eq(schema.user.id, session.userId) });
            if (owner?.twoFactorEnabled) throw new APIError("FORBIDDEN", { code: "TWO_STEP_ACCOUNT", message: "Sign in with your password and code." });
          },
        },
      },
    },
    advanced: {
      useSecureCookies: config.production,
      // Fastify works out the address (see trustedProxies) and passes it on in this header.
      ipAddress: { ipAddressHeaders: ["x-hiii-client-ip"] },
    },
    plugins: [
      twoFactor({ issuer: "hiiigames" }),
      // Google checks its own visitors, so only the email form needs this.
      ...(config.turnstileSiteKey && config.turnstileSecret ? [captcha({
        provider: "cloudflare-turnstile", secretKey: config.turnstileSecret, endpoints: ["/sign-up/email"],
        expectedAction: "signup", allowedHostnames: [config.siteOrigin, config.studioOrigin].map((o) => new URL(o).hostname),
      })] : []),
    ],
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
