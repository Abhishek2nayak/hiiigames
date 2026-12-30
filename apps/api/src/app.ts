import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { routePath } from "hono/route";
import { z } from "zod";
import { type Context, HttpError, body, later, limited, notFound, readBody, visitor } from "./context.ts";
import { sameSecret } from "./secrets.ts";
import { adminRoutes } from "./routes/admin.ts";
import { jobRoutes } from "./routes/jobs.ts";
import { playerRoutes } from "./routes/player.ts";
import { publicRoutes } from "./routes/public.ts";
import { studioRoutes } from "./routes/studio.ts";
import { teamRoutes } from "./routes/team.ts";

export function createApp(ctx: Context) {
  const { config, env, auth } = ctx;
  const ownOrigins = [config.siteOrigin, config.studioOrigin, config.adminOrigin];
  const studioHost = new URL(config.studioOrigin).host, adminHost = new URL(config.adminOrigin).host;
  const app = new Hono();

  app.onError((error, c) => {
    if (error instanceof HttpError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "no-store" } });
    // The pattern and not the address, which can hold a ticket or a link's secret.
    later(c, ctx.alert(`${c.req.method} ${routePath(c)}`, error));
    return c.json({ error: { code: "server", message: "Something went wrong on our side. Try again" } }, 500);
  });
  app.notFound((c) => c.json({ error: { code: "not_found", message: "Not found" } }, 404));

  app.use(async (c, next) => {
    const processor = c.req.path.startsWith("/api/v1/jobs/") && (await sameSecret(c.req.header("authorization") ?? "", `Bearer ${config.processorKey}`));
    // Generous, because whole mobile networks can share one address.
    if (!processor && !(await sameSecret(c.req.header("x-hiii-internal") ?? "", config.internalKey))) await limited(env.LIMIT_ALL, visitor(c));
    // Stops other websites from sending changes with a player's cookies. The processor has no cookies, only its key.
    if (!processor && !["GET", "HEAD", "OPTIONS"].includes(c.req.method) && !ownOrigins.includes(c.req.header("origin") ?? "")) {
      throw new HttpError(403, "bad_origin", "This request came from another website");
    }
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
  });

  app.get("/healthz", async (c) => {
    await ctx.db.run(sql`select 1`);
    return c.json({ ok: true });
  });

  // The sites tell us here when a page could not be made. All of them drop this header from what visitors send.
  app.post("/api/internal/problem", async (c) => {
    if (!(await sameSecret(c.req.header("x-hiii-internal") ?? "", config.internalKey))) throw notFound("Page");
    const { site, path } = await body(c, z.object({ site: z.string().max(40), path: z.string().max(300) }));
    later(c, ctx.alert(site, new Error("A page could not be shown"), path));
    return c.json({ ok: true }, 202);
  });

  app.on(["GET", "POST"], "/api/auth/*", async (c) => {
    const { url: address, method, headers: sent } = c.req.raw;
    const url = new URL(address);
    // Tight for codes and passwords. Every page asks who is signed in, so that only has the normal limit.
    if (!url.pathname.startsWith("/api/auth/get-session")) await limited(env.LIMIT_AUTH, visitor(c));
    const headers = new Headers(sent);
    headers.delete("content-length");
    headers.set("x-hiii-client-ip", visitor(c));
    // Only the address of the Studio itself changes anything here.
    const inStudio = url.host === studioHost && /^\/api\/auth\/(sign-in\/social|callback\/)/.test(url.pathname);
    const text = method === "POST" ? new TextDecoder().decode(await readBody(c.req.raw, 64 * 1024)) || "{}" : null;
    const response = await (inStudio ? ctx.studioAuth : auth).handler(
      new Request(new URL(url.pathname + url.search, inStudio ? config.studioOrigin : config.siteOrigin), { method, headers, body: text }),
    );
    if (response.status >= 500) later(c, ctx.alert("Accounts and sign-in", new Error(`Answered ${response.status}`), `${method} ${url.pathname}`));
    return response;
  });

  const v1 = new Hono();
  // On every other address it looks as if the team's part does not exist, whoever is signed in there.
  v1.use("/admin/*", async (c, next) => {
    if (new URL(c.req.url).host !== adminHost) throw notFound("Page");
    await next();
  });
  publicRoutes(v1, ctx);
  playerRoutes(v1, ctx);
  studioRoutes(v1, ctx);
  adminRoutes(v1, ctx);
  teamRoutes(v1, ctx);
  jobRoutes(v1, ctx);
  app.route("/api/v1", v1);
  return app;
}
