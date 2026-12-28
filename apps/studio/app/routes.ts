import { index, layout, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("games/new", "routes/new-game.tsx"),
  route("games/:id", "routes/game.tsx"),
  route("account", "routes/account.tsx"),
  layout("routes/team-area.tsx", [
    route("admin", "routes/visitors.tsx"),
    route("admin/games", "routes/all-games.tsx"),
    route("admin/team", "routes/team.tsx"),
    route("review", "routes/review.tsx"),
  ]),
  route("signin", "routes/signin.tsx"),
  route("agreement", "routes/agreement.tsx"),
  route("*", "routes/missing.tsx"),
] satisfies RouteConfig;
