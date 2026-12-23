/** Usage: node src/make-admin.ts person@example.com (stop the API first when using the local database) */
import { eq } from "drizzle-orm";
import { config } from "./config.ts";
import { user } from "./db/schema.ts";
import { createContext } from "./start.ts";

const email = process.argv[2];
if (!email) throw new Error("Give the email address of an existing account");
const ctx = await createContext(config);
const changed = await ctx.db.update(user).set({ role: "admin" }).where(eq(user.email, email.toLowerCase())).returning({ id: user.id });
console.log(changed.length ? `${email} is now an admin` : `No account uses ${email}`);
await ctx.close();
