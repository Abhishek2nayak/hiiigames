/**
 * What the API, the processor and the games Worker agree on. Layout of the games bucket:
 *   games/<slug>/<version>/<path>    checked files, never changed after the check
 *   live/<subdomain>.json            what the games Worker may serve
 *   covers/<hash>.webp
 *   sdk/v1.js
 */

/** `game` names the folder when it differs from the subdomain, as it does for previews. */
export type Release = { version: string; status: "live" | "suspended"; game?: string };

export const folderKey = (slug: string, versionId: string) => `games/${slug}/${versionId}`;

/** For uploads. A request to Cloudflare's Free plan ends at 100 MB, so a ZIP or a single file has to stay below that. */
export const LIMITS = { zipBytes: 95 * 1024 ** 2, fileBytes: 95 * 1024 ** 2, bytes: 250 * 1024 ** 2, files: 1500 };

export type StoredFile = { name: string; /** The checksum R2 gives every file: its MD5. */ etag: string; size: number };

export async function sha256(data: string | ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", typeof data === "string" ? new TextEncoder().encode(data) : data);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
/** One hash over every name, checksum and size. The processor gets the same one from the files on its disk. */
export const hashFiles = (files: StoredFile[]) =>
  sha256([...files].sort((a, b) => (a.name < b.name ? -1 : 1)).map((f) => `${f.name}\0${f.etag}\0${f.size}\n`).join(""));
