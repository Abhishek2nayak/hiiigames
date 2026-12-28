import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/** Finished pictures and gameplay clips by name. `pnpm pictures` makes them from the originals; where one is missing, a drawing stands in. */
const folder = path.join(process.cwd(), "public/assets");
const read = () => {
  const found: Record<string, string> = {};
  if (!existsSync(folder)) return found;
  for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
    const match = /^(.+)\.(webp|png|jpe?g|avif|webm)$/i.exec(file.replaceAll("\\", "/"));
    // The version in the address lets browsers keep a picture until it really changes.
    if (match) found[match[1]!] = `/assets/${match[0]}?v=${Math.round(statSync(path.join(folder, file)).mtimeMs / 1000).toString(36)}`;
  }
  return found;
};
const ready = process.env.NODE_ENV === "production" ? read() : null;
export const pictures = () => ready ?? read();
