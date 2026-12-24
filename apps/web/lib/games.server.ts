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

/** Answers are shared between players for half a minute, which keeps a busy home page off the database. */
const FRESH_MS = 30_000;
const answers = new Map<string, { until: number; value: Promise<unknown> }>();

function get<T>(path: string): Promise<T | null> {
  const now = Date.now();
  const known = answers.get(path);
  if (known && known.until > now) return known.value as Promise<T | null>;
  // Searches can be anything, so old answers have to make room.
  if (answers.size >= 500) for (const [key, answer] of answers) if (answer.until <= now || answers.size >= 500) answers.delete(key);
  const value = load<T>(path);
  answers.set(path, { until: now + FRESH_MS, value });
  value.catch(() => answers.delete(path));
  return value;
}

async function load<T>(path: string): Promise<T | null> {
  const response = await whenUp(() => fetch(`${API}/api/v1${path}`, { headers: { "x-hiii-internal": process.env.INTERNAL_KEY ?? "local-internal-key" }, signal: AbortSignal.timeout(8000) }));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`API answered ${response.status} for ${path}`);
  return (await response.json()) as T;
}

export async function listGames(query: Record<string, string> = {}): Promise<Game[]> {
  return (await get<{ games: Game[] }>(`/games?${new URLSearchParams(query)}`))?.games ?? [];
}
export const getGame = (slug: string) => get<Game>(`/games/${encodeURIComponent(slug)}`);
