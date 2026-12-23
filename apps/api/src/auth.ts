import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { twoFactor } from "better-auth/plugins/two-factor";
import { eq } from "drizzle-orm";
import type { Config } from "./config.ts";
import type { Db } from "./db/index.ts";
import * as schema from "./db/schema.ts";
import type { SendEmail } from "./email.ts";

export function createAuth(db: Db, config: Config, sendEmail: SendEmail) {
  return betterAuth({
    appName: "hiiigames",
    baseURL: config.siteOrigin,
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
            if (user.adult !== true) throw new APIError("BAD_REQUEST", { message: "Accounts are for people aged 18 and over." });
          },
        },
      },
    },
    advanced: {
      useSecureCookies: config.production,
      // Fastify works out the address (see trustedProxies) and passes it on in this header.
      ipAddress: { ipAddressHeaders: ["x-hiii-client-ip"] },
    },
    plugins: [twoFactor({ issuer: "hiiigames" })],
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
