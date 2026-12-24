import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("games/new", "routes/new-game.tsx"),
  route("games/:id", "routes/game.tsx"),
  route("account", "routes/account.tsx"),
  route("review", "routes/review.tsx"),
  route("signin", "routes/signin.tsx"),
  route("reset-password", "routes/reset-password.tsx"),
  route("agreement", "routes/agreement.tsx"),
  route("*", "routes/missing.tsx"),
] satisfies RouteConfig;
