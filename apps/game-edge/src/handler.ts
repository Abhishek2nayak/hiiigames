/**
 * Serves approved game files from <game-id>.<games-domain>.
 * Game code is untrusted: every response carries the headers that keep it contained.
 */

import type { Release } from "./files.ts";
import { CONTENT_TYPES, cleanPath } from "./paths.ts";

export type { Release };

export interface GameStore {
  getRelease(gameId: string): Promise<Release | null>;
  getFile(gameId: string, version: string, path: string): Promise<BodyInit | null>;
  getSdk(): Promise<BodyInit | null>;
}

const GAME_ID = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const SDK_PATH = "/_hiii/sdk/v1.js";

export function gameSecurityHeaders(siteOrigins: string): Record<string, string> {
  return {
    "Content-Security-Policy": [
      "default-src 'self' data: blob:",
      // Game engines need inline scripts, eval and WebAssembly. That is acceptable here
      // because this origin holds nothing except the game itself.
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
      "style-src 'self' 'unsafe-inline'",
      "connect-src 'self' data: blob:",
      "worker-src 'self' blob:",
      "frame-src 'none'",
      "object-src 'none'",
      "form-action 'none'",
      "base-uri 'self'",
      `frame-ancestors ${siteOrigins}`,
      // Repeats the iframe sandbox, so it also holds if the file is opened directly.
      "sandbox allow-scripts allow-same-origin allow-pointer-lock",
    ].join("; "),
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), bluetooth=(), midi=(), clipboard-read=(), display-capture=()",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  };
}

function describeFile(path: string): Record<string, string> {
  const parts = path.toLowerCase().split(".");
  let extension = parts.pop() ?? "";
  const headers: Record<string, string> = {};
  // Unity ships precompressed files such as game.wasm.br.
  if (extension === "br" || extension === "gz") {
    headers["Content-Encoding"] = extension === "br" ? "br" : "gzip";
    extension = parts.pop() ?? "";
  }
  headers["Content-Type"] = CONTENT_TYPES[extension] ?? "application/octet-stream";
  return headers;
}

export async function handleRequest(
  request: Request,
  store: GameStore,
  /** Pages that may show games: the player site and the studio, separated by a space. */
  siteOrigins: string,
  /** What follows the game's name in the first part of the address, when games have no domain of their own. */
  idSuffix = "",
): Promise<Response> {
  const url = new URL(request.url);
  const base = gameSecurityHeaders(siteOrigins);

  const respond = (status: number, body: BodyInit | null, headers: Record<string, string>) =>
    new Response(request.method === "HEAD" ? null : body, {
      status,
      headers: { ...base, ...headers },
      // Workers only: the body is already compressed, do not compress it again.
      ...(headers["Content-Encoding"] ? { encodeBody: "manual" } : {}),
    } as ResponseInit);
  const fail = (status: number, message: string) =>
    respond(status, message, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });

  if (request.method !== "GET" && request.method !== "HEAD") return fail(405, "Method not allowed");
  // A service worker could keep a suspended game alive in the player's browser.
  if (request.headers.has("Service-Worker")) return fail(403, "Service workers are not allowed");

  const label = url.hostname.split(".")[0] ?? "";
  const gameId = label.endsWith(idSuffix) ? label.slice(0, label.length - idSuffix.length) : "";
  if (!GAME_ID.test(gameId)) return fail(404, "Game not found");

  const release = await store.getRelease(gameId);
  if (!release) return fail(404, "Game not found");
  if (release.status !== "live") return fail(451, "This game is not available");

  if (url.pathname === "/") {
    return respond(302, null, {
      Location: `/v/${release.version}/index.html`,
      "Cache-Control": "no-store",
    });
  }

  if (url.pathname === SDK_PATH) {
    const sdk = await store.getSdk();
    if (sdk === null) return fail(404, "SDK not found");
    return respond(200, sdk, {
      "Content-Type": CONTENT_TYPES.js!,
      "Cache-Control": "public, max-age=300",
    });
  }

  // Only the live version is served, so an old or unapproved upload has no working URL.
  const prefix = `/v/${release.version}/`;
  if (!url.pathname.startsWith(prefix)) return fail(404, "File not found");
  const path = cleanPath(url.pathname.slice(prefix.length));
  if (path === null) return fail(400, "Bad path");

  const file = await store.getFile(release.game ?? gameId, release.version, path);
  if (file === null) return fail(404, "File not found");

  const headers = describeFile(path);
  const isHtml = headers["Content-Type"]!.startsWith("text/html");
  return respond(200, file, {
    ...headers,
    // HTML is always rechecked, which is what makes suspending a game take effect.
    "Cache-Control": isHtml ? "no-store" : "public, max-age=31536000, immutable",
  });
}
