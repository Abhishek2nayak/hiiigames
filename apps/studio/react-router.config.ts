import { staticPages } from "../../packages/ui/src/server/static.ts";
import { DOCS } from "./lib/docs.ts";

/** Everything except the page of one game, which has the game's id in its address. */
export default staticPages(["/", "/games", "/games/new", "/account", "/signin", "/agreement", "/docs", ...DOCS.map(([id]) => `/docs/${id}`)], import.meta.dirname);
