import { siteConfig } from "../../packages/ui/src/next-config.ts";
import { gamesCspSource } from "./lib/games-origin.ts";

export default siteConfig({ origin: process.env.SITE_ORIGIN ?? "http://localhost:3000", games: gamesCspSource });
