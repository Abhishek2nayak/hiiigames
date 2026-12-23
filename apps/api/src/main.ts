import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { seed } from "./seed.ts";
import { createContext } from "./start.ts";

const ctx = await createContext(config);
await seed(ctx);
await ctx.queue.resume();
const app = await createApp(ctx);
await app.listen({ port: config.port, host: config.production ? "0.0.0.0" : "127.0.0.1" });
console.log(`API: http://localhost:${config.port}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await app.close();
    await ctx.queue.idle();
    await ctx.close();
    process.exit(0);
  });
}
