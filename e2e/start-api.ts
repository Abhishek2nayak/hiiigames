/** Starts the API on a new, empty data folder that already has one admin. */
import { rm } from "node:fs/promises";
import { config } from "../apps/api/src/config.ts";
import { user } from "../apps/api/src/db/schema.ts";
import { createContext } from "../apps/api/src/start.ts";
import { ADMIN, PASSWORD } from "./env.ts";

if (!config.dataDir.endsWith(".data-e2e")) throw new Error("Only for the test data folder");
await rm(config.dataDir, { recursive: true, force: true });
// The site's cache outlives a restart and would still hold games from the previous database.
await rm("apps/web/.next/cache/fetch-cache", { recursive: true, force: true });
const ctx = await createContext(config);
await ctx.auth.api.signUpEmail({ body: { email: ADMIN, password: PASSWORD, name: "Asha", adult: true } });
await ctx.db.update(user).set({ role: "admin", emailVerified: true });
await ctx.close();
await import("../apps/api/src/main.ts");
