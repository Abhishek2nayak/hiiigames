import { site } from "@hiii/ui/server/worker";
// @ts-ignore Made by the build, which runs before this is bundled.
import * as build from "./build/server/index.js";
import { cacheRule } from "./lib/shared-pages.ts";

export default site(build, "Player site", cacheRule);
