/**
 * Turns new PNG and JPG pictures in public/assets into small WebP files.
 * The originals move to design/originals, which is not in git, so keep a copy of that folder.
 */
import { copyFile, mkdir, readdir, rename, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "../../..");
const assets = path.join(root, "apps/web/public/assets");
const originals = path.join(root, "design/originals");
/** Twice the largest size each picture has on the page, for sharp screens. */
const WIDTHS: [RegExp, number][] = [[/^pin-/, 760], [/^ball/, 360], [/^(cat-|trophy|promise-|empty)/, 400], [/^(developers|lost|welcome)/, 760], [/^share/, 1200], [/^covers\//, 1200]];

for (const file of await readdir(assets, { recursive: true })) {
  const name = file.replaceAll("\\", "/");
  if (!/\.(png|jpe?g)$/i.test(name) || name === "share.jpg") continue;
  const from = path.join(assets, name);
  const base = name.replace(/\.\w+$/, "");
  // Some chat apps still cannot show WebP in a link preview.
  const to = path.join(assets, `${base}.${base === "share" ? "jpg" : "webp"}`);
  const width = WIDTHS.find(([pattern]) => pattern.test(name))?.[1] ?? 1200;
  const before = (await stat(from)).size;
  const picture = sharp(from).resize({ width, withoutEnlargement: true });
  await (base === "share" ? picture.jpeg({ quality: 84, mozjpeg: true }) : picture.webp({ quality: 84, alphaQuality: 90, effort: 6 })).toFile(to);
  await mkdir(path.dirname(path.join(originals, name)), { recursive: true });
  await rename(from, path.join(originals, name));
  if (base === "welcome") await copyFile(to, path.join(root, "apps/studio/public/assets/welcome.webp"));
  console.log(`${name}: ${Math.round(before / 1024)} KB -> ${Math.round((await stat(to)).size / 1024)} KB`);
}
