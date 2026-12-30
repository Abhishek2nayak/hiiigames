import { existsSync } from "node:fs";
import path from "node:path";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import type { UserConfig } from "vite";
import { allGames, securityHeaders } from "./headers.ts";
import { findPictures } from "./pictures.ts";

/** Build and development settings shared by our sites. `origin` is the address people open while developing. */
export function siteVite({ root, origin }: { root: string; origin: string }): UserConfig {
  const settings = path.join(root, "../../.env");
  // A build for another place brings all of its own settings along.
  if (existsSync(settings) && !process.env.BUILD_FOR) process.loadEnvFile(settings);
  return {
    root,
    plugins: [
      {
        name: "site-server",
        configureServer(server) {
          const headers = Object.entries(securityHeaders({ games: allGames(), dev: true }));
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
    define: { __PICTURES__: JSON.stringify(findPictures(root)) },
    // Our own pictures live in /assets. What starts with "cloudflare:" exists only there.
    build: { assetsDir: "static", assetsInlineLimit: 0, rollupOptions: { external: [/^cloudflare:/] } },
    // The API sees the address of this site, which is how it knows the Studio from the player site.
    server: { strictPort: true, proxy: { "/api": { target: "http://127.0.0.1:4000" } } },
  };
}
