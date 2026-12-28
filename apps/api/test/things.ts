import { createHmac } from "node:crypto";
import sharp from "sharp";

export { INDEX, zip } from "../../processor/test/zip.ts";

/** What an authenticator app shows right now. */
export function totp(secret: string) {
  const bits = [...secret.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", key).update(counter).digest();
  const at = hash.at(-1)! & 15;
  return String((hash.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export const cover = () => sharp({ create: { width: 800, height: 600, channels: 3, background: "#ffb800" } }).png().toBuffer();
export const DETAILS = {
  title: "Mango Drop", tagline: "Catch the falling mangoes", description: "Move the basket and catch every mango before it lands.",
  category: "arcade", mobile: true, controls: [{ input: "Drag", action: "Move the basket" }],
};
