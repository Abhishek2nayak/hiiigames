import { type ServerBuild, createRequestHandler } from "react-router";
import { allGames, securityHeaders } from "./headers.ts";

type Env = { API: { fetch: (request: Request | string, init?: RequestInit) => Promise<Response> } };
type Execution = { waitUntil(work: Promise<unknown>): void };

const offline = () => Response.json({ error: { code: "offline", message: "Could not reach hiiigames. Try again in a moment" } }, { status: 502, headers: { "Cache-Control": "no-store" } });

/** One of our two sites: its pages, and the way to the API. Cloudflare serves the files in build/client before this is asked. */
export function site(build: ServerBuild, name: string, /** How long Cloudflare may share a page between visitors. null means never. */ cacheRule: (status: number, path: string) => string | null = () => null) {
  const pages = createRequestHandler(build, "production");
  // With direct uploads, the Studio sends ZIPs to the bucket itself.
  const bucket = process.env.QUARANTINE_URL ? [new URL(process.env.QUARANTINE_URL).origin] : [];
  const headers = Object.entries(securityHeaders({ games: allGames(), connect: bucket }));

  /** The API emails the team about it. The reason itself is in this Worker's log. */
  const tellApi = (env: Env, path: string) =>
    env.API.fetch("http://localhost/api/internal/problem", {
      method: "POST", body: JSON.stringify({ site: name, path: path.slice(0, 300) }),
      headers: { "Content-Type": "application/json", Origin: process.env.SITE_ORIGIN ?? "", "x-hiii-internal": process.env.INTERNAL_KEY ?? "" },
    }).catch((error) => console.error("Problem report not sent", error));

  return {
    async fetch(request: Request, env: Env, execution: Execution): Promise<Response> {
      const { pathname } = new URL(request.url);
      // Each site has its own /api, so sign-in cookies belong to that site alone.
      if (pathname.startsWith("/api/")) {
        const headers = new Headers(request.headers);
        // Only our own code may say this.
        headers.delete("x-hiii-internal");
        const answer = await env.API.fetch(new Request(request, { headers })).catch((error) => { console.error(error); return offline(); });
        if (answer.headers.has("Cache-Control")) return answer;
        // Without a rule, a cache may make up its own. These answers can be about one person.
        const response = new Response(answer.body, answer);
        response.headers.set("Cache-Control", "no-store");
        return response;
      }
      const page = await pages(request);
      if (page.status >= 500) execution.waitUntil(tellApi(env, pathname));
      const response = new Response(page.body, page);
      for (const [name, value] of headers) response.headers.set(name, value);
      if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", cacheRule(response.status, pathname) ?? "private, no-cache");
      return response;
    },
  };
}
