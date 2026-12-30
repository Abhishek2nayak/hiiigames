import { writeFile } from "node:fs/promises";
import path from "node:path";
import type { Config } from "@react-router/dev/config";
import { allGames, bucketOrigin, securityHeaders } from "./headers.ts";

/**
 * Makes these pages while building. Cloudflare then answers them as plain files, which costs none of the free requests of the day.
 * The settings of the platform have to be there during the build, because they end up inside the pages.
 */
export const staticPages = (paths: string[], root: string): Config => ({
  ssr: true,
  // Every address is known from the start, so moving between pages never asks the server.
  routeDiscovery: { mode: "initial" },
  prerender: paths,
  async buildEnd() {
    const all = Object.entries(securityHeaders({ games: allGames(), connect: bucketOrigin() })).map(([name, value]) => `  ${name}: ${value}`);
    await writeFile(path.join(root, "build/client/_headers"), `/*\n${all.join("\n")}\n/static/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/*\n  Cache-Control: public, max-age=86400\n`);
  },
});
