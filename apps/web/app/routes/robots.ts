import { SITE } from "@/lib/env.server";

const HIDDEN = ["/api/", "/account", "/library", "/signin", "/reset-password", "/search"];
export const loader = () => new Response(["User-agent: *", ...HIDDEN.map((path) => `Disallow: ${path}`), "", `Sitemap: ${SITE}/sitemap.xml`, ""].join("\n"), { headers: { "Content-Type": "text/plain" } });
