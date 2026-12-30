import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/visitors.tsx"),
  route("games", "routes/all-games.tsx"),
  route("review", "routes/review.tsx"),
  route("team", "routes/team.tsx"),
  route("account", "routes/account.tsx"),
  route("signin", "routes/signin.tsx"),
  route("*", "routes/missing.tsx"),
] satisfies RouteConfig;
