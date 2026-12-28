import { createApp } from "./app.ts";
import type { Env } from "./config.ts";
import { type Context, createContext } from "./context.ts";
import { nightly, repair } from "./tidy.ts";

/** Has to match the second entry of "crons" in wrangler.jsonc. */
const NIGHT = "17 2 * * *";

/** Made once per copy of this Worker. Building the sign-in part takes longer than most requests. */
const started = new WeakMap<Env, { ctx: Context; app: ReturnType<typeof createApp> }>();
function start(env: Env) {
  let own = started.get(env);
  if (!own) {
    const ctx = createContext(env);
    started.set(env, (own = { ctx, app: createApp(ctx) }));
  }
  return own;
}

export default {
  fetch: (request, env, execution) => start(env).app.fetch(request, env, execution),
  async scheduled({ cron }, env) {
    const { ctx } = start(env);
    try {
      await (cron === NIGHT ? nightly(ctx) : repair(ctx));
    } catch (error) {
      await ctx.alert(cron === NIGHT ? "The nightly clean-up" : "The ten-minute check", error);
    }
  },
} satisfies ExportedHandler<Env>;
