import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * Passwords of the team. Mixed with a secret that is not in the database, so a copy of the database alone is no use for
 * guessing them. That also allows a lighter setting of scrypt, which has to fit into the little computing time of a Worker.
 */
const derive = (secret: string, password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(createHmac("sha256", secret).update(password.normalize("NFKC")).digest(), salt, 32, { N: 2 ** 14, r: 8, p: 1 }, (error, key) => (error ? reject(error) : resolve(key))));

export async function hashPassword(secret: string, password: string) {
  const salt = randomBytes(16);
  return `scrypt1:${salt.toString("base64url")}:${(await derive(secret, password, salt)).toString("base64url")}`;
}
export async function samePassword(secret: string, password: string, hash: string) {
  const [kind, salt = "", key = ""] = hash.split(":");
  const wanted = Buffer.from(key, "base64url");
  return kind === "scrypt1" && wanted.length === 32 && timingSafeEqual(await derive(secret, password, Buffer.from(salt, "base64url")), wanted);
}
