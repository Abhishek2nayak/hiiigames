/** Messages between a game (untrusted) and the hiiigames page (host). */

export type AdKind = "interstitial" | "rewarded";
export type AdResult = { shown: boolean; rewarded: boolean };

export type GameMessage =
  | { type: "loaded" }
  | { type: "gameplayStart" }
  | { type: "gameplayStop" }
  | { type: "ad"; id: number; kind: AdKind }
  | { type: "save"; data: SaveData };

/** Everything a game has stored, by key. Values are plain JSON. */
export type SaveData = Record<string, unknown>;

export type HostMessage = { type: "adResult"; id: number } & AdResult;

export const HELLO = "hiii:hello:v1";
export const WELCOME = "hiii:welcome:v1";
/** `cloud` is true when saves are kept with the player's account. `data` is null when none exist yet. */
export type Welcome = { type: typeof WELCOME; cloud: boolean; data: SaveData | null };

export const MAX_SAVE_BYTES = 200 * 1024;

/** Rebuilds the message field by field, so nothing unexpected from a game gets through. */
export function parseGameMessage(data: unknown): GameMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, id, kind, data: save } = data as Record<string, unknown>;
  switch (type) {
    case "loaded":
    case "gameplayStart":
    case "gameplayStop":
      return { type };
    case "ad":
      if (!Number.isSafeInteger(id)) return null;
      if (kind !== "interstitial" && kind !== "rewarded") return null;
      return { type, id: id as number, kind };
    case "save": {
      if (typeof save !== "object" || save === null || Array.isArray(save)) return null;
      const json = JSON.stringify(save);
      return json.length <= MAX_SAVE_BYTES ? { type, data: JSON.parse(json) as SaveData } : null;
    }
    default:
      return null;
  }
}
