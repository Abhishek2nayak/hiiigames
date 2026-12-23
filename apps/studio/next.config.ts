import { siteConfig } from "../../packages/ui/src/next-config.ts";

export default siteConfig({
  origin: process.env.STUDIO_ORIGIN ?? "http://localhost:3001",
  games: (process.env.GAMES_ORIGIN_TEMPLATE ?? "http://{id}.localhost:4000").replace("{id}", "*"),
  // ZIPs go straight to the API, not through this site.
  connect: [process.env.API_ORIGIN ?? "http://localhost:4100"],
});
