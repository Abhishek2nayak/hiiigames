/** Cloudflare's check on the sign-in form, only while it is on. */
const check = () => (process.env.TURNSTILE_SITE_KEY ? " https://challenges.cloudflare.com" : "");

/** Sent with every page and file. `games` and `connect` are the other origins a site may use. */
export function securityHeaders({ games, connect = [], dev = false }: { games: string; connect?: string[]; dev?: boolean }): Record<string, string> {
  const csp = [
    "default-src 'self'",
    // React Router puts the page's data in inline scripts.
    `script-src 'self' 'unsafe-inline'${check()}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${["'self'", ...connect, ...(dev ? ["ws:"] : [])].join(" ")}`,
    // Also stops a game from sending its own frame to some other website.
    `frame-src ${games}${check()}`,
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Strict-Transport-Security": "max-age=31536000",
  };
}

/** CSP source that matches every game. A star only counts there as the whole first part of a name. */
export const allGames = () => (process.env.GAMES_ORIGIN_TEMPLATE ?? "http://{id}.localhost:4000").replace(/[^/.]*\{id\}[^.]*/, "*");

/** Origins besides our own that the Studio sends files to. With direct uploads, ZIPs go to the bucket itself. */
export const bucketOrigin = () => (process.env.QUARANTINE_URL ? [new URL(process.env.QUARANTINE_URL).origin] : []);
