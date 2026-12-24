import { serve } from "@hiii/ui/server";

// ZIPs go straight to the API, not through this site.
await serve(import.meta.dirname, { connect: [process.env.API_ORIGIN ?? "http://localhost:4100"] });
