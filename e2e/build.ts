/** Builds both sites with the test settings, which Next.js reads at build time. */
import { spawn } from "node:child_process";
import { env } from "./env.ts";

const build = (name: string) => new Promise<void>((resolve, reject) => {
  const child = spawn(`pnpm --filter ${name} build`, { shell: true, stdio: "inherit", env: { ...process.env, ...env } });
  child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${name} did not build`))));
});
await Promise.all([build("@hiii/web"), build("@hiii/studio")]);
