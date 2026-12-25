import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("game/:slug", "routes/game.tsx"),
  route("category/:category", "routes/category.tsx"),
  route("studio/:slug", "routes/studio.tsx"),
  route("search", "routes/search.tsx"),
  route("library", "routes/library.tsx"),
  route("account", "routes/account.tsx"),
  route("signin", "routes/signin.tsx"),
  route("reset-password", "routes/reset-password.tsx"),
  route("developers", "routes/developers.tsx"),
  route("rules", "routes/rules.tsx"),
  route("copyright", "routes/copyright.tsx"),
  route("privacy", "routes/privacy.tsx"),
  route(".well-known/security.txt", "routes/security.ts"),
  route("sitemap.xml", "routes/sitemap.ts"),
  route("robots.txt", "routes/robots.ts"),
  route("*", "routes/missing.tsx"),
] satisfies RouteConfig;
