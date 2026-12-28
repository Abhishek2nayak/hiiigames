// @ts-ignore Written by build.ts, so a fresh checkout does not have it yet.
import catalog from "./dist/catalog.json";
import type { Game } from "../../apps/web/lib/types.ts";

export const launchGames = catalog as Game[];

export async function listGames(query: Record<string, string> = {}): Promise<Game[]> {
  let games = [...launchGames];
  if (query.category) games = games.filter((game) => game.category === query.category);
  if (query.studio) games = games.filter((game) => game.studio.slug === query.studio);
  if (query.q) {
    const words = query.q.toLowerCase().split(/\s+/).filter(Boolean);
    games = games.filter((game) => words.every((word) => `${game.title} ${game.category} ${game.tagline} ${game.description}`.toLowerCase().includes(word)));
  }
  const offset = Math.max(0, Number(query.offset) || 0);
  const limit = Math.min(60, Math.max(1, Number(query.limit) || 30));
  return games.slice(offset, offset + limit);
}
export const getGame = async (slug: string) => launchGames.find((game) => game.slug === slug) ?? null;
