import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/landing.tsx"),
  route("docs", "routes/docs.tsx", [
    index("routes/docs-start.tsx", { id: "docs-index" }),
    route("start", "routes/docs-start.tsx"),
    route("sdk", "routes/docs-sdk.tsx"),
    route("engines", "routes/docs-engines.tsx"),
    route("requirements", "routes/docs-requirements.tsx"),
    route("testing", "routes/docs-testing.tsx"),
    route("review", "routes/docs-review.tsx"),
  ]),
  route("agreement", "routes/agreement.tsx"),
  route("signin", "routes/signin.tsx"),
  route("games", "routes/dashboard.tsx"),
  route("games/new", "routes/new-game.tsx"),
  route("games/:id", "routes/game.tsx"),
  route("account", "routes/account.tsx"),
  route("*", "routes/missing.tsx"),
] satisfies RouteConfig;
