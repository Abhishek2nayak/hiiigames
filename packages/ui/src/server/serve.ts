import { createServer, type IncomingMessage, request, type ServerResponse } from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequestListener } from "@react-router/node";
import sirv from "sirv";
import { allGames, apiUrl, securityHeaders } from "./headers.ts";

/** Each site has its own /api, so sign-in cookies belong to that site alone. */
function toApi(req: IncomingMessage, res: ServerResponse) {
  const { connection: _c, upgrade: _u, "x-hiii-internal": _key, ...headers } = req.headers;
  const target = new URL(apiUrl());
  const upstream = request({
    hostname: target.hostname, port: target.port || 80, path: req.url, method: req.method, timeout: 60_000,
    headers: {
      ...headers,
      host: target.host,
      // The API counts from the right, up to the first address it does not trust.
      "x-forwarded-for": [headers["x-forwarded-for"], req.socket.remoteAddress].filter(Boolean).join(", "),
      "x-forwarded-host": req.headers.host ?? "",
    },
  }, (answer) => {
    const { connection: _connection, "keep-alive": _keepAlive, ...rest } = answer.headers;
    res.writeHead(answer.statusCode ?? 502, rest);
    answer.pipe(res);
    answer.on("error", () => res.destroy());
  });
  upstream.on("timeout", () => upstream.destroy(new Error("The API took too long")));
  upstream.on("error", () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(502, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end('{"error":{"code":"offline","message":"Could not reach hiiigames. Try again in a moment"}}');
  });
  res.on("close", () => upstream.destroy());
  req.pipe(upstream);
}

/** The API emails the team about it. The reason itself is in this server's log. */
function tellApi(site: string, path: string) {
  fetch(`${apiUrl()}/api/internal/problem`, {
    method: "POST", signal: AbortSignal.timeout(5000), body: JSON.stringify({ site, path: path.slice(0, 300) }),
    headers: { "Content-Type": "application/json", Origin: process.env.SITE_ORIGIN ?? "http://localhost:3000", "x-hiii-internal": process.env.INTERNAL_KEY ?? "local-internal-key" },
  }).then((answer) => { if (!answer.ok) console.error(`The API did not take a problem report: ${answer.status}`); }, (error) => console.error("Problem report not sent", error));
}

/** The production server of one site: its files, its pages, and the way to the API. */
export async function serve(root: string, { name, connect = [] }: { name: string; connect?: string[] }) {
  const build = await import(pathToFileURL(path.join(root, "build/server/index.js")).href);
  const pages = createRequestListener({ build, mode: "production" });
  const files = sirv(path.join(root, "build/client"), {
    etag: true,
    // Names in /static change with their content. Pictures carry their version in the address.
    setHeaders: (res, name) => res.setHeader("Cache-Control", name.startsWith("/static/") ? "public, max-age=31536000, immutable" : "public, max-age=86400"),
  });
  const headers = Object.entries(securityHeaders({ games: allGames(), connect }));
  const server = createServer((req, res) => {
    for (const [name, value] of headers) res.setHeader(name, value);
    if (req.url?.startsWith("/api/")) return toApi(req, res);
    files(req, res, () => {
      res.setHeader("Cache-Control", "private, no-cache");
      const path = (req.url ?? "/").split("?")[0]!;
      res.on("finish", () => { if (res.statusCode >= 500) tellApi(name, path); });
      void pages(req, res);
    });
  });
  const port = Number(process.env.PORT ?? 3000);
  server.listen(port, () => console.log(`Listening on ${port}`));
  for (const signal of ["SIGTERM", "SIGINT"] as const) process.once(signal, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
}
