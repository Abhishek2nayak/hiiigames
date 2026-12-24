import { existsSync } from "node:fs";
import path from "node:path";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import type { UserConfig } from "vite";
import { allGames, apiUrl, securityHeaders } from "./headers.ts";

/** Build and development settings shared by both sites. `origin` is the address people open while developing. */
export function siteVite({ root, origin, connect = [] }: { root: string; origin: string; connect?: string[] }): UserConfig {
  const settings = path.join(root, "../../.env");
  if (existsSync(settings)) process.loadEnvFile(settings);
  return {
    root,
    plugins: [
      {
        name: "site-server",
        configureServer(server) {
          const headers = Object.entries(securityHeaders({ games: allGames(), connect, dev: true }));
          server.middlewares.use((req, res, next) => {
            // The games and sign-in expect the name "localhost". On the bare number, buttons silently do nothing.
            if (req.headers.host?.startsWith("127.0.0.1")) return void res.writeHead(307, { Location: origin + (req.url ?? "/") }).end();
            for (const [name, value] of headers) res.setHeader(name, value);
            next();
          });
        },
      },
      tailwindcss(),
      reactRouter(),
    ],
    resolve: { alias: { "@": root }, dedupe: ["react", "react-dom", "react-router"] },
    optimizeDeps: { include: ["react", "react-dom/client", "react-router", "react-router/dom", "@hiii/ui > lucide-react", "@hiii/ui > qrcode"] },
    // Our own pictures live in /assets.
    build: { assetsDir: "static", assetsInlineLimit: 0 },
    server: { strictPort: true, proxy: { "/api": { target: apiUrl(), xfwd: true, changeOrigin: true } } },
  };
}
