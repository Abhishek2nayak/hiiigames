import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { migrate as migrateLite } from "drizzle-orm/pglite/migrator";
import pg from "pg";
import * as schema from "./schema.ts";

export type Db = NodePgDatabase<typeof schema>;

const migrationsFolder = path.resolve(import.meta.dirname, "../../migrations");

/** Real PostgreSQL when a URL is given, otherwise an embedded one. `folder` null keeps it in memory. */
export async function openDatabase(url: string, folder: string | null) {
  if (url) {
    const pool = new pg.Pool({ connectionString: url });
    // A restarting database drops idle connections. Without this, that would stop the whole API.
    pool.on("error", (error) => console.error("Database connection lost:", error.message));
    const db = drizzlePg(pool, { schema });
    await migratePg(db, { migrationsFolder });
    return { db: db as Db, close: () => pool.end() };
  }
  if (folder) await mkdir(folder, { recursive: true });
  const client = folder ? new PGlite(folder) : new PGlite();
  const db = drizzleLite(client, { schema });
  await migrateLite(db, { migrationsFolder });
  // Both drivers offer the same query API. Only the raw result type differs, and it is not used.
  return { db: db as unknown as Db, close: () => client.close() };
}
