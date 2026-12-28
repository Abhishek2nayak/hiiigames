import { createHmac, timingSafeEqual } from "node:crypto";
import { sha256 } from "@hiii/game-edge/files";
import { AwsClient } from "aws4fetch";
import type { Config } from "./config.ts";
import { zipKey } from "./storage.ts";

/** Compares hashes, so the time it takes says nothing about the secret or its length. */
export async function sameSecret(given: string, secret: string) {
  if (!given) return false;
  const [a, b] = await Promise.all([sha256(given), sha256(secret)]);
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// ---- Upload addresses. Each one is for a single version, one size and a short time.

const MINUTES = 30;
export type UploadAddress = { url: string; headers: Record<string, string> };

const sign = (config: Config, value: string) => createHmac("sha256", config.authSecret).update(`upload:${value}`).digest("base64url");

/** Straight into the quarantine bucket when the keys for that are set. Otherwise through the Studio's own address. */
export async function uploadAddress(config: Config, versionId: string, bytes: number, now = Date.now()): Promise<UploadAddress> {
  const headers = { "Content-Type": "application/zip" };
  if (config.quarantineUrl && config.r2KeyId && config.r2Secret) {
    const url = new URL(`${config.quarantineUrl.replace(/\/$/, "")}/${zipKey(versionId)}`);
    url.searchParams.set("X-Amz-Expires", String(MINUTES * 60));
    // "If-None-Match: *" makes R2 refuse a second upload to the same address.
    const once = { ...headers, "If-None-Match": "*" };
    const client = new AwsClient({ accessKeyId: config.r2KeyId, secretAccessKey: config.r2Secret, service: "s3", region: "auto" });
    const signed = await client.sign(url, { method: "PUT", headers: { ...once, "Content-Length": String(bytes) }, aws: { signQuery: true, allHeaders: true, datetime: new Date(now).toISOString().replace(/[:-]|\.\d{3}/g, "") } });
    return { url: signed.url, headers: once };
  }
  const claim = `${versionId}.${now + MINUTES * 60_000}.${bytes}`;
  return { url: `${config.studioOrigin}/api/v1/uploads/${claim}.${sign(config, claim)}`, headers };
}
/** What a ticket from above allows, or null when it is forged or too old. */
export function readTicket(config: Config, ticket: string) {
  const [id = "", expires = "", bytes = "", signature = ""] = ticket.split(".");
  const expected = Buffer.from(sign(config, `${id}.${expires}.${bytes}`));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected) || Number(expires) < Date.now()) return null;
  return { id, bytes: Number(bytes) };
}
