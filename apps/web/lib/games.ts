import "server-only";
import { connection } from "next/server";
import type { Game } from "./types.ts";

const API = process.env.API_URL ?? "http://localhost:4100";

/** `pnpm dev` starts everything at once, and the API needs a few seconds longer than this site. */
async function whenUp<T>(request: () => Promise<T>): Promise<T> {
  for (let tries = process.env.NODE_ENV === "development" ? 40 : 0; ; tries--) {
    try {
      return await request();
    } catch (error) {
      if (tries <= 0) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}

async function get<T>(path: string): Promise<T | null> {
  // Rendered per request, while the data itself is shared between players for half a minute.
  await connection();
  const response = await whenUp(() => fetch(`${API}/api/v1${path}`, { headers: { "x-hiii-internal": process.env.INTERNAL_KEY ?? "local-internal-key" }, next: { revalidate: 30 }, signal: AbortSignal.timeout(8000) }));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API answered ${response.status} for ${path}`);
  return (await response.json()) as T;
}

export async function listGames(query: Record<string, string> = {}): Promise<Game[]> {
  return (await get<{ games: Game[] }>(`/games?${new URLSearchParams(query)}`))?.games ?? [];
}
export const getGame = (slug: string) => get<Game>(`/games/${encodeURIComponent(slug)}`);
