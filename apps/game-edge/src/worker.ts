import { handleRequest, type GameStore, type Release } from "./handler.ts";

type Env = { GAMES: R2Bucket; SITE_ORIGINS: string; ID_SUFFIX?: string };

/** Upper bound on how long a suspended game can still be served by one Worker instance. */
const RELEASE_TTL_MS = 30_000;
const releases = new Map<string, { value: Release | null; expires: number }>();

function r2Store(bucket: R2Bucket): GameStore {
  const read = async (key: string) =>
    ((await bucket.get(key))?.body ?? null) as unknown as BodyInit | null;
  return {
    async getRelease(gameId) {
      const cached = releases.get(gameId);
      if (cached && cached.expires > Date.now()) return cached.value;
      const object = await bucket.get(`live/${gameId}.json`);
      const value = object ? await object.json<Release>() : null;
      // Unknown names are not cached, so random subdomains cannot fill the memory.
      if (value) releases.set(gameId, { value, expires: Date.now() + RELEASE_TTL_MS });
      else releases.delete(gameId);
      return value;
    },
    getFile: (gameId, version, path) => read(`games/${gameId}/${version}/${path}`),
    getSdk: () => read("sdk/v1.js"),
  };
}

export default {
  fetch: (request: Request, env: Env) =>
    handleRequest(request, r2Store(env.GAMES), env.SITE_ORIGINS, env.ID_SUFFIX),
};
