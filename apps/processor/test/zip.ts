import { type Zippable, strToU8, zipSync } from "fflate";

export const zip = (files: Record<string, string | Uint8Array | [Uint8Array, object]>) =>
  Buffer.from(zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === "string" ? strToU8(v) : v])) as Zippable));
export const INDEX = '<script src="/_hiii/sdk/v1.js"></script>';
