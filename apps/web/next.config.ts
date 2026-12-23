import type { NextConfig } from "next";
import { gamesCspSource } from "./lib/games-origin.ts";

const dev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  // Next.js puts inline scripts in static pages. Move to nonces before login ships.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  // Also stops a game from sending its own frame to some other website.
  `frame-src ${gamesCspSource}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default {
  poweredByHeader: false,
  transpilePackages: ["@hiii/sdk"],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(), payment=()",
        },
        { key: "Strict-Transport-Security", value: "max-age=31536000" },
      ],
    },
  ],
} satisfies NextConfig;
