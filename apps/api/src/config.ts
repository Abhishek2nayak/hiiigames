/** What Wrangler connects to this Worker. See wrangler.jsonc. Settings and secrets come in the same object, as text. */
export type Env = {
  DB: D1Database;
  /** ZIPs as they were sent in. Only this Worker can open it. */
  QUARANTINE: R2Bucket;
  /** Checked files, covers and the release records. The games Worker reads the same bucket. */
  GAMES: R2Bucket;
  IMAGES: ImagesBinding;
  /** Per visitor and minute, counted inside Cloudflare without a write to the database. */
  LIMIT_ALL: RateLimit;
  LIMIT_AUTH: RateLimit;
  LIMIT_PLAYS: RateLimit;
} & { readonly [setting: string]: unknown };

/** `LOCAL=1` is only set on your own computer. Everywhere else a missing setting is an error, never a known default. */
export function readConfig(env: { readonly [setting: string]: unknown }) {
  const local = env.LOCAL === "1";
  const optional = (name: string) => (typeof env[name] === "string" ? (env[name] as string).trim() : "");
  const setting = (name: string, onThisComputer: string) => {
    const value = optional(name);
    if (value) return value;
    if (!local) throw new Error(`Missing setting ${name}`);
    return onThisComputer;
  };
  return {
    local,
    siteOrigin: setting("SITE_ORIGIN", "http://localhost:3000"),
    studioOrigin: setting("STUDIO_ORIGIN", "http://localhost:3001"),
    /** The team's own site. The only address where the team's part of the API answers. */
    adminOrigin: setting("ADMIN_ORIGIN", "http://localhost:3002"),
    gamesOriginTemplate: setting("GAMES_ORIGIN_TEMPLATE", "http://{id}.localhost:4000"),
    authSecret: setting("AUTH_SECRET", "local-development-secret-do-not-use-anywhere-else"),
    /** Shared with the two sites, whose own page rendering is not limited per visitor. */
    internalKey: setting("INTERNAL_KEY", "local-internal-key"),
    /** Shared with the program that checks uploads on the team's computer. */
    processorKey: setting("PROCESSOR_KEY", "local-processor-key"),
    /** Either Resend, which needs a domain, or a Gmail account, which does not. */
    resendApiKey: optional("RESEND_API_KEY"),
    emailFrom: optional("EMAIL_FROM"),
    gmailUser: optional("GMAIL_USER"),
    // Google shows the password in four groups. The spaces are not part of it.
    gmailPassword: optional("GMAIL_APP_PASSWORD").replace(/\s/g, ""),
    /** Tests only: every email is sent to this address on the same computer. */
    mailboxUrl: local ? optional("MAILBOX_URL") : "",
    googleClientId: optional("GOOGLE_CLIENT_ID"),
    googleClientSecret: optional("GOOGLE_CLIENT_SECRET"),
    /** Cloudflare Turnstile keeps bots away from the forms that send email. Without both values there is no check. */
    turnstileSiteKey: optional("TURNSTILE_SITE_KEY"),
    turnstileSecret: optional("TURNSTILE_SECRET"),
    /** Who hears about it when something breaks. Empty means only the log does. */
    alertEmail: optional("ALERT_EMAIL"),
    /** Where answers to our emails go. Empty means the sender's address. */
    contactEmail: optional("CONTACT_EMAIL"),
    /** The team: email addresses that may open a studio and that become reviewers when they sign up, separated by commas. Empty lets everyone open a studio. */
    studioEmails: optional("STUDIO_EMAILS").toLowerCase().split(",").map((e) => e.trim()).filter(Boolean),
    /** This account is always an admin, so the team can never lock itself out. */
    ownerEmail: optional("OWNER_EMAIL").toLowerCase(),
    /** With all three, browsers send ZIPs straight to R2. Without them the ZIP passes through this Worker. */
    quarantineUrl: optional("QUARANTINE_URL"),
    r2KeyId: optional("R2_KEY_ID"),
    r2Secret: optional("R2_SECRET"),
  };
}
export type Config = ReturnType<typeof readConfig>;
