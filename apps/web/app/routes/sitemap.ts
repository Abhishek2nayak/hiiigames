import { CATEGORIES } from "@/lib/categories";
import { SITE } from "@/lib/env.server";
import { listGames } from "@/lib/games.server";

/** Every public address, for search engines. */
export async function loader() {
  const paths = ["", "/developers", "/rules", "/copyright", "/privacy", ...CATEGORIES.map((c) => `/category/${c.id}`)];
  for (let offset = 0; offset <= 5000; offset += 60) {
    const games = await listGames({ sort: "new", limit: "60", offset: String(offset) });
    paths.push(...games.map((g) => `/game/${g.slug}`));
    if (games.length < 60) break;
  }
  const urls = paths.map((path) => `<url><loc>${SITE}${path}</loc></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "Content-Type": "application/xml" } });
}
