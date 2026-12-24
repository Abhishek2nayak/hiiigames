import "server-only";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

/** Finished pictures. Saving `trophy.png` in public/assets replaces the drawn stand-in, with no code to change. */
const folder = path.join(process.cwd(), "public/assets");
const read = () => {
  const found = new Map<string, string>();
  if (!existsSync(folder)) return found;
  for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
    const match = /^(.+)\.(png|webp|jpe?g|avif)$/i.exec(file.replaceAll("\\", "/"));
    if (match) found.set(match[1]!, `/assets/${match[0]}`);
  }
  return found;
};
const ready = process.env.NODE_ENV === "production" ? read() : null;

export const asset = (name: string) => (ready ?? read()).get(name) ?? null;
/** Finished covers of our own games, by the game's address. */
export const coverPictures = () => Object.fromEntries([...(ready ?? read())].flatMap(([name, url]) => (name.startsWith("covers/") ? [[name.slice(7), url]] : [])));
