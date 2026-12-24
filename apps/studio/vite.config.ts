import { siteVite } from "../../packages/ui/src/server/vite.ts";

// ZIPs go straight to the API, not through this site.
export default siteVite({ root: import.meta.dirname, origin: process.env.STUDIO_ORIGIN ?? "http://localhost:3001", connect: [process.env.API_ORIGIN ?? "http://localhost:4100"] });
