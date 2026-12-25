/** Cloudflare's check on the sign-up form, only while it is on. */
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

export const apiUrl = () => process.env.API_URL ?? "http://localhost:4100";
/** CSP source that matches every game. */
export const allGames = () => (process.env.GAMES_ORIGIN_TEMPLATE ?? "http://{id}.localhost:4000").replace("{id}", "*");
