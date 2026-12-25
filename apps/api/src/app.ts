import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyError } from "fastify";
import { z } from "zod";
import { type Context, HttpError, notFound, parse } from "./context.ts";
import { adminRoutes } from "./routes/admin.ts";
import { playerRoutes } from "./routes/player.ts";
import { publicRoutes } from "./routes/public.ts";
import { studioRoutes } from "./routes/studio.ts";

export async function createApp(ctx: Context) {
  const { config, auth } = ctx;
  const ownOrigins = [config.siteOrigin, config.studioOrigin];
  const app = Fastify({ logger: config.production, trustProxy: config.trustedProxies.split(","), bodyLimit: 64 * 1024, requestTimeout: 15 * 60_000 });

  // Only the direct upload crosses origins. Everything else goes through each site's own /api.
  await app.register(cors, { origin: [config.studioOrigin], methods: ["PUT"], credentials: false });
  // Generous, because whole mobile networks can share one address.
  await app.register(rateLimit, {
    max: 1200, timeWindow: "1 minute",
    allowList: (request) => request.headers["x-hiii-internal"] === config.internalKey,
  });

  app.addContentTypeParser("application/zip", (_request, payload, done) => done(null, payload));
  app.addContentTypeParser(["image/png", "image/jpeg", "image/webp"], { parseAs: "buffer" }, (_request, body, done) => done(null, body));

  app.addHook("onRequest", async (request, reply) => {
    reply.header("X-Content-Type-Options", "nosniff").header("Cache-Control", "no-store");
    // Stops other websites from sending changes with a player's cookies.
    if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
    if (!request.headers.origin || !ownOrigins.includes(request.headers.origin)) throw new HttpError(403, "bad_origin", "This request came from another website");
  });

  app.setErrorHandler((error: FastifyError | HttpError, request, reply) => {
    if (error instanceof HttpError) return reply.status(error.status).send({ error: { code: error.code, message: error.message } });
    const status = error.statusCode ?? 500;
    if (status < 500) return reply.status(status).send({ error: { code: status === 429 ? "slow_down" : "invalid", message: status === 429 ? "Too many requests. Wait a minute, then try again" : error.message } });
    // The pattern and not the address, which can hold a ticket or a link's secret.
    void ctx.alert(`${request.method} ${request.routeOptions.url ?? "unknown page"}`, error);
    return reply.status(500).send({ error: { code: "server", message: "Something went wrong on our side. Try again" } });
  });
  app.setNotFoundHandler((_request, reply) => reply.status(404).send({ error: { code: "not_found", message: "Not found" } }));

  app.get("/healthz", async () => {
    await ctx.db.execute("select 1");
    return { ok: true };
  });

  // The two sites tell us here when a page could not be made. Both drop this header from what visitors send.
  app.post("/api/internal/problem", async (request, reply) => {
    if (request.headers["x-hiii-internal"] !== config.internalKey) throw notFound("Page");
    const { site, path } = parse(z.object({ site: z.string().max(40), path: z.string().max(300) }), request.body);
    void ctx.alert(site, new Error("A page could not be shown"), path);
    return reply.status(202).send({ ok: true });
  });

  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    // Tight for passwords and codes. Every page asks who is signed in, so that has the normal limit.
    config: { rateLimit: { max: (request) => (request.url.startsWith("/api/auth/get-session") ? 1200 : 40), timeWindow: "1 minute", keyGenerator: (request) => `${request.url.startsWith("/api/auth/get-session")}:${request.ip}` } },
    async handler(request, reply) {
      const headers = new Headers();
      for (const [key, value] of Object.entries(request.headers)) if (typeof value === "string") headers.set(key, value);
      headers.delete("content-length");
      headers.set("x-hiii-client-ip", request.ip);
      // Both sites forward the address they were opened on. Only a known one changes anything.
      const inStudio = request.host === new URL(config.studioOrigin).host && /^\/api\/auth\/(sign-in\/social|callback\/)/.test(request.url);
      const response = await (inStudio ? ctx.studioAuth : auth).handler(
        new Request(new URL(request.url, inStudio ? config.studioOrigin : config.siteOrigin), {
          method: request.method,
          headers,
          ...(request.method === "POST" ? { body: JSON.stringify(request.body ?? {}) } : {}),
        }),
      );
      if (response.status >= 500) void ctx.alert("Accounts and sign-in", new Error(`Answered ${response.status}`), `${request.method} ${request.url.split("?")[0]}`);
      reply.status(response.status);
      response.headers.forEach((value, key) => key !== "set-cookie" && reply.header(key, value));
      const cookies = response.headers.getSetCookie();
      if (cookies.length) reply.header("set-cookie", cookies);
      return reply.send(response.body ? await response.text() : null);
    },
  });

  await app.register(
    async (v1) => {
      publicRoutes(v1, ctx);
      playerRoutes(v1, ctx);
      studioRoutes(v1, ctx);
      adminRoutes(v1, ctx);
    },
    { prefix: "/api/v1" },
  );
  return app;
}
