import { staticPages } from "../../packages/ui/src/server/static.ts";

export default staticPages(["/", "/games", "/review", "/team", "/account", "/signin"], import.meta.dirname);
