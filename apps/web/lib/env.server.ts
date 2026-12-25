export const SITE = process.env.SITE_ORIGIN ?? "http://localhost:3000";
export const STUDIO = process.env.STUDIO_ORIGIN ?? "http://localhost:3001";
export const CONTACT = process.env.CONTACT_EMAIL ?? "";
/** The button shows once the Google settings are filled in. See DEPLOY.md. */
export const GOOGLE = Boolean(process.env.GOOGLE_CLIENT_ID);

/** Cloudflare's check on the sign-up form. Public, unlike its secret. */
export const TURNSTILE = process.env.TURNSTILE_SITE_KEY ?? "";

/** Where games run. Must be a different registered domain from the player site. */
const template = process.env.GAMES_ORIGIN_TEMPLATE ?? "http://{id}.localhost:4000";
export const gameOrigin = (slug: string) => new URL(template.replace("{id}", slug)).origin;
