import path from "node:path";
import { createAlerts } from "./alerts.ts";
import { createAuth } from "./auth.ts";
import type { Config } from "./config.ts";
import type { Context } from "./context.ts";
import { openDatabase } from "./db/index.ts";
import { createEmail } from "./email.ts";
import { Storage } from "./storage.ts";
import { createQueue } from "./versions.ts";

export async function createContext(config: Config, inMemory = false): Promise<Context & { close: () => Promise<void> }> {
  const { db, close } = await openDatabase(config.databaseUrl, inMemory ? null : path.join(config.dataDir, "db"));
  const storage = new Storage(config);
  const sendEmail = createEmail(config);
  const alert = createAlerts(config, sendEmail);
  return { config, db, storage, sendEmail, alert, auth: createAuth(db, config, sendEmail), studioAuth: createAuth(db, config, sendEmail, config.studioOrigin), queue: createQueue(db, storage, config, alert), close };
}
