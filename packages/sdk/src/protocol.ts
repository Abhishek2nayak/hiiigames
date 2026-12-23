/** Messages between a game (untrusted) and the hiiigames page (host). */

export type AdKind = "interstitial" | "rewarded";
export type AdResult = { shown: boolean; rewarded: boolean };

export type GameMessage =
  | { type: "loaded" }
  | { type: "gameplayStart" }
  | { type: "gameplayStop" }
  | { type: "ad"; id: number; kind: AdKind };

export type HostMessage = { type: "adResult"; id: number } & AdResult;

export const HELLO = "hiii:hello:v1";
export const WELCOME = "hiii:welcome:v1";

/** Rebuilds the message field by field, so nothing unexpected from a game gets through. */
export function parseGameMessage(data: unknown): GameMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, id, kind } = data as Record<string, unknown>;
  switch (type) {
    case "loaded":
    case "gameplayStart":
    case "gameplayStop":
      return { type };
    case "ad":
      if (!Number.isSafeInteger(id)) return null;
      if (kind !== "interstitial" && kind !== "rewarded") return null;
      return { type, id: id as number, kind };
    default:
      return null;
  }
}
