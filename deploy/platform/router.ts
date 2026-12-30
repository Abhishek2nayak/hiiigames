/** Only on your own computer: one address for everything, told apart by name, the way the domains do it online. */
type Part = { fetch: (request: Request) => Promise<Response> };
type Env = { API: Part; PLAY: Part; WEB?: Part; STUDIO?: Part; ADMIN?: Part };

export default {
  fetch(request: Request, env: Env) {
    const { hostname } = new URL(request.url);
    if (hostname === "localhost" || hostname === "127.0.0.1") return (env.WEB ?? env.API).fetch(request);
    if (hostname === "studio.localhost" && env.STUDIO) return env.STUDIO.fetch(request);
    if (hostname === "admin.localhost" && env.ADMIN) return env.ADMIN.fetch(request);
    return env.PLAY.fetch(request);
  },
};
