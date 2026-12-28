import { callApi } from "@hiii/ui/server/api";
import type { Game } from "./types.ts";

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

/**
 * Answers are shared between players for half a minute, which keeps a busy home page off the database.
 * Only finished ones: in a Worker, one visitor's request cannot wait for something another one started.
 */
const FRESH_MS = 30_000;
const answers = new Map<string, { until: number; value: unknown }>();

async function get<T>(path: string): Promise<T | null> {
  const known = answers.get(path);
  if (known && known.until > Date.now()) return known.value as T | null;
  const value = await load<T>(path);
  const now = Date.now();
  // Searches can be anything, so old answers have to make room.
  if (answers.size >= 500) for (const [key, answer] of answers) if (answer.until <= now || answers.size >= 500) answers.delete(key);
  answers.set(path, { until: now + FRESH_MS, value });
  return value;
}

async function load<T>(path: string): Promise<T | null> {
  const response = await whenUp(() => callApi(`/v1${path}`));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API answered ${response.status} for ${path}`);
  return (await response.json()) as T;
}

export async function listGames(query: Record<string, string> = {}): Promise<Game[]> {
  return (await get<{ games: Game[] }>(`/games?${new URLSearchParams(query)}`))?.games ?? [];
}
export const getGame = (slug: string) => get<Game>(`/games/${encodeURIComponent(slug)}`);
