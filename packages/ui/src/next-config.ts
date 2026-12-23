import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/** Settings shared by the player site and the Studio. */
export function siteConfig({ origin, games, connect = [] }: { origin: string; games: string; connect?: string[] }): NextConfig {
  const csp = [
    "default-src 'self'",
    // Next.js puts inline scripts in its pages.
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    `connect-src ${["'self'", ...connect, ...(dev ? ["ws:"] : [])].join(" ")}`,
    // Also stops a game from sending its own frame to some other website.
    `frame-src ${games}`,
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    poweredByHeader: false,
    transpilePackages: ["@hiii/sdk", "@hiii/ui"],
    // Next.js, the games and sign-in all expect the name "localhost". On the bare number, buttons silently do nothing.
    redirects: async () => (dev ? [{ source: "/:path*", has: [{ type: "host", value: "127.0.0.1" }], destination: `${origin}/:path*`, permanent: false }] : []),
    // Each site has its own /api, so sign-in cookies belong to that site alone.
    rewrites: async () => [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://localhost:4100"}/api/:path*` }],
    headers: async () => [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    }],
  };
}
