import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/categories";
import { listGames } from "@/lib/games";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.SITE_ORIGIN ?? "http://localhost:3000";
  const paths = ["", "/developers", "/rules", "/privacy", ...CATEGORIES.map((c) => `/category/${c.id}`)];
  for (let offset = 0; offset <= 5000; offset += 60) {
    const games = await listGames({ sort: "new", limit: "60", offset: String(offset) });
    paths.push(...games.map((g) => `/game/${g.slug}`));
    if (games.length < 60) break;
  }
  return paths.map((path) => ({ url: site + path }));
}
