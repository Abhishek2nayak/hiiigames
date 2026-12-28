import { defineConfig } from "drizzle-kit";

// Wrangler runs the files in ./migrations against D1, one by one, and remembers which ones it did.
export default defineConfig({ dialect: "sqlite", schema: "./src/db/schema.ts", out: "./migrations" });
