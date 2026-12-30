/** Builds everything with the addresses of the tests, because the static pages have them inside. */
import { spawnSync } from "node:child_process";
import { SETTINGS } from "./env.ts";

const { status } = spawnSync("pnpm build", { shell: true, stdio: "inherit", env: { ...process.env, ...SETTINGS, BUILD_FOR: "tests" } });
process.exit(status ?? 1);
