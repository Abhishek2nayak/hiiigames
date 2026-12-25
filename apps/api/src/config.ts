import path from "node:path";

const production = process.env.NODE_ENV === "production";

/** Local values are only for development. In production a missing setting stops the server. */
function setting(name: string, local: string): string {
  const value = process.env[name];
  if (value) return value;
  if (production) throw new Error(`Missing environment variable ${name}`);
  return local;
}

export const config = {
  production,
  port: Number(process.env.PORT ?? 4100),
  siteOrigin: setting("SITE_ORIGIN", "http://localhost:3000"),
  studioOrigin: setting("STUDIO_ORIGIN", "http://localhost:3001"),
  /** Public address of this API. Developers upload straight to it. */
  apiOrigin: setting("API_ORIGIN", "http://localhost:4100"),
  gamesOriginTemplate: setting("GAMES_ORIGIN_TEMPLATE", "http://{id}.localhost:4000"),
  authSecret: setting("AUTH_SECRET", "local-development-secret-do-not-use-anywhere-else"),
  /** Shared with the player site, whose own page rendering is not limited per address. */
  internalKey: setting("INTERNAL_KEY", "local-internal-key"),
  /** Empty means an embedded local database, for development only. */
  databaseUrl: setting("DATABASE_URL", ""),
  resendApiKey: setting("RESEND_API_KEY", ""),
  emailFrom: setting("EMAIL_FROM", "hiiigames <hello@localhost>"),
  /** From the Google Cloud console. Empty means no Google button. */
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  /** Cloudflare Turnstile keeps bots out of the sign-up form. Without both values there is no check. */
  turnstileSiteKey: process.env.TURNSTILE_SITE_KEY ?? "",
  turnstileSecret: process.env.TURNSTILE_SECRET ?? "",
  /** Who hears about it when something breaks. Empty means only the log does. */
  alertEmail: process.env.ALERT_EMAIL ?? "",
  /** Where answers to our emails go. Empty means the sender's address. */
  contactEmail: process.env.CONTACT_EMAIL ?? "",
  /** S3 address of the bucket, such as https://<account>.r2.cloudflarestorage.com/<bucket>. Empty means a local folder. */
  storageUrl: setting("STORAGE_URL", ""),
  storageKeyId: setting("STORAGE_KEY_ID", ""),
  storageSecret: setting("STORAGE_SECRET", ""),
  /** Cloudflare R2 calls it "auto". Other S3 services want their own, such as us-east-1. */
  storageRegion: process.env.STORAGE_REGION || "auto",
  /** host:port of a ClamAV server. Without one, uploads skip the antivirus step. */
  clamav: process.env.CLAMAV ?? "",
  quiet: false,
  /** Proxies whose X-Forwarded-For is believed, as addresses or ranges. */
  trustedProxies: process.env.TRUSTED_PROXIES ?? "loopback",
  dataDir: path.resolve(import.meta.dirname, "../../..", process.env.DATA_DIR ?? ".data"),
};

export type Config = typeof config;
