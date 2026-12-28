import { expect, test } from "vitest";
import { cacheRule } from "../lib/shared-pages.ts";

test("only finished pages that are the same for everyone are shared", () => {
  for (const path of ["/", "/_root.data", "/game/three-dots", "/game/three-dots.data", "/category/puzzle", "/studio/hiiigames", "/search", "/developers", "/privacy"]) expect(cacheRule(200, path), path).toContain("s-maxage=60");
  for (const path of ["/account", "/account.data", "/library", "/library.data", "/signin", "/signin.data", "/api/auth/get-session", "/api/v1/me/library", "/game/x/y", "/nope"]) expect(cacheRule(200, path), path).toBeNull();
  // A game that is not live yet must show up as soon as it is.
  for (const status of [302, 404, 500]) expect(cacheRule(status, "/game/three-dots")).toBeNull();
});
