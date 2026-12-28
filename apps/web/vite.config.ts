import { siteVite } from "../../packages/ui/src/server/vite.ts";
import path from "node:path";

const config = siteVite({ root: import.meta.dirname, origin: process.env.SITE_ORIGIN ?? "http://localhost:3000" });
if (process.env.VITE_GUEST_MODE === "true") {
  const launch = path.resolve(import.meta.dirname, "../../deploy/cloudflare");
  config.resolve!.alias = {
    "@/lib/games.server": path.join(launch, "catalog.server.ts"),
    "@/lib/pictures.server": path.join(launch, "pictures.server.ts"),
    ...(config.resolve!.alias as Record<string, string>),
  };
  const informationPages = new Set(["signin", "account", "library", "developers", "privacy", "copyright"]);
  config.plugins!.unshift({
    name: "standalone-launch-pages",
    enforce: "pre",
    transform(_source, id) {
      const match = /\/app\/routes\/([^/]+)\.tsx$/.exec(id.replaceAll("\\", "/"));
      if (match && informationPages.has(match[1]!)) {
        return `export { default } from ${JSON.stringify(path.join(rootPath(), "components/launch-info.tsx"))};`;
      }
    },
  });
}
function rootPath() { return import.meta.dirname.replaceAll("\\", "/"); }
export default config;
