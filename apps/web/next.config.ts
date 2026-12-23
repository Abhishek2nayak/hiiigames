import { siteConfig } from "../../packages/ui/src/next-config.ts";
import { gamesCspSource } from "./lib/games-origin.ts";

export default siteConfig({ games: gamesCspSource });
