import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/** Finished pictures and gameplay clips of a site by name. Where one is missing, a drawing stands in. */
export function findPictures(site: string) {
  const folder = path.join(site, "public/assets");
  const found: Record<string, string> = {};
  if (!existsSync(folder)) return found;
  for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
    const match = /^(.+)\.(webp|png|jpe?g|avif|webm)$/i.exec(file.replaceAll("\\", "/"));
    // The version in the address lets browsers keep a picture until it really changes.
    if (match) found[match[1]!] = `/assets/${match[0]}?v=${Math.round(statSync(path.join(folder, file)).mtimeMs / 1000).toString(36)}`;
  }
  return found;
}
declare const __PICTURES__: Record<string, string>;
/** The list is made while building, because a Worker has no folder to look into. While developing, it is always the current one. */
export const pictures = () => (import.meta.env.DEV ? findPictures(process.cwd()) : __PICTURES__);
