/// <reference types="vite/client" />
type Api = { fetch: (address: string, init?: RequestInit) => Promise<Response> };

/** Online, Cloudflare hands requests straight to the API's Worker. While developing, they go over the network. */
const api: Api = import.meta.env.DEV ? { fetch: (address, init) => fetch(address, init) }
  // @ts-ignore Exists only in the Workers runtime.
  : ((await import("cloudflare:workers")).env.API as Api);

/** For the pages of our own sites. `path` starts after /api. Not limited per visitor, so never pass on what a visitor wants to change. */
export const callApi = (path: string, init: RequestInit = {}) =>
  api.fetch(`http://localhost:4000/api${path}`, {
    ...init, signal: AbortSignal.timeout(8000),
    headers: { ...(init.headers as Record<string, string>), "x-hiii-internal": process.env.INTERNAL_KEY ?? "local-internal-key" },
  });
