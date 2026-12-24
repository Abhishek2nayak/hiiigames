import { siteVite } from "../../packages/ui/src/server/vite.ts";

export default siteVite({ root: import.meta.dirname, origin: process.env.SITE_ORIGIN ?? "http://localhost:3000" });
